// Depth-buffered native mesh renderer, shared by CAD and Blender showcases.
export function createCADRenderer(canvas) {
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,powerPreference:'low-power'});
  if(!gl)return null;
  const vertex=`
    attribute vec3 position; attribute vec3 normal; attribute vec3 color;
    uniform vec4 rotation; uniform vec3 scale; uniform vec2 offset;
    varying vec3 vNormal; varying vec3 vColor;
    void main(){
      float cy=rotation.x,sy=rotation.y,cp=rotation.z,sp=rotation.w;
      vec3 p=vec3(cy*position.x-sy*position.y,sy*position.x+cy*position.y,position.z);
      vec3 q=vec3(p.x,-sp*p.y+cp*p.z,cp*p.y+sp*p.z);
      gl_Position=vec4(-q.x*scale.x+offset.x,q.y*scale.y+offset.y,-q.z*scale.z,1.);
      vec3 n=vec3(cy*normal.x-sy*normal.y,sy*normal.x+cy*normal.y,normal.z);
      vNormal=vec3(-n.x,-sp*n.y+cp*n.z,cp*n.y+sp*n.z);vColor=color;
    }`;
  const fragment=`
    precision highp float; varying vec3 vNormal; varying vec3 vColor;
    void main(){
      vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
      float diffuse=max(dot(n,normalize(vec3(-.45,.65,.65))),0.);
      float rim=pow(1.-abs(n.z),3.)*.08;
      vec3 c=pow(vColor*(.62+.38*diffuse)+vec3(rim),vec3(.86));
      gl_FragColor=vec4(c,1.);
    }`;
  let program,buffers=[],mesh=null,count=0,radius=1,centeredVertices=[],fitReference=null,fitSpans=null;
  try{
    const compile=(kind,source)=>{const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Shader compilation failed');return shader;};
    const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
    program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Shader link failed');
  }catch{return null;}
  const uniforms=Object.fromEntries(['rotation','scale','offset'].map(name=>[name,gl.getUniformLocation(program,name)]));
  function prepare(data){
    buffers.forEach(buffer=>gl.deleteBuffer(buffer));buffers=[];mesh=data;fitReference=null;fitSpans=null;
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(const point of data.vertices)for(let i=0;i<3;i++){low[i]=Math.min(low[i],point[i]);high[i]=Math.max(high[i],point[i]);}
    const center=low.map((v,i)=>(v+high[i])/2);radius=0;
    for(const point of data.vertices)radius=Math.max(radius,Math.hypot(...point.map((v,i)=>v-center[i])));
    radius=Math.max(radius,.0001);centeredVertices=data.vertices.map(point=>point.map((value,i)=>value-center[i]));
    const positions=[],normals=[],colors=[];
    data.faces.forEach((face,index)=>{
      if(face.length<3)return;
      const triangle=[face[0],face[1],face[2]],p=triangle.map(i=>data.vertices[i]);
      if(p.some(point=>!point))return;
      const u=p[1].map((v,i)=>v-p[0][i]),v=p[2].map((v,i)=>v-p[0][i]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(!len)return;
      let base=data.faceColors?.[index]??data.colors?.[index]??[.78,.79,.75];
      if(typeof base==='number')base=data.materials?.[base]?.color||[.78,.79,.75];
      base=base.slice(0,3).map(value=>Math.max(.025,Math.min(1,value>1?value/255:value)));
      p.forEach((point,local)=>{positions.push(...point.map((v,i)=>v-center[i]));const normal=data.normals?.[triangle[local]];normals.push(...(normal||n.map(v=>v/len)));colors.push(...base);});
    });
    count=positions.length/3;
    for(const [name,values] of [['position',positions],['normal',normals],['color',colors]]){
      const buffer=gl.createBuffer();buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);
    }
  }
  return {
    render(data,camera={}){
      if(gl.isContextLost())return;
      // Compatibility with the previous single-axis CAD preview.
      if(typeof camera==='number')camera={yaw:camera,pitch:.45,zoom:1};
      const {yaw=-.65,pitch=.45,zoom=1,panX=0,panY=0}=camera;
      const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
      const dpr=Math.min(devicePixelRatio||1,2),width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      gl.useProgram(program);if(mesh!==data)prepare(data);
      gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
      if(!fitReference)fitReference={yaw,pitch};
      if(!fitSpans){
        const fy=camera.fitYaw??fitReference.yaw,fp=camera.fitPitch??fitReference.pitch,cy=Math.cos(fy),sy=Math.sin(fy),cp=Math.cos(fp),sp=Math.sin(fp);
        let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
        for(const [x,y,z] of centeredVertices){const rx=cy*x-sy*y,ry=sy*x+cy*y,py=-sp*ry+cp*z;minX=Math.min(minX,rx);maxX=Math.max(maxX,rx);minY=Math.min(minY,py);maxY=Math.max(maxY,py);}
        fitSpans=[Math.max(maxX-minX,.0001),Math.max(maxY-minY,.0001)];
      }
      const pixelScale=Math.min(width*.83/fitSpans[0],height*.83/fitSpans[1])*zoom;
      gl.uniform4f(uniforms.rotation,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
      gl.uniform3f(uniforms.scale,2*pixelScale/width,2*pixelScale/height,.88/radius);gl.uniform2f(uniforms.offset,panX,panY);
      gl.drawArrays(gl.TRIANGLES,0,count);
    },
    dispose(){buffers.forEach(buffer=>gl.deleteBuffer(buffer));gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();}
  };
}
