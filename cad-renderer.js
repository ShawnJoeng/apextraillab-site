import {compactGeometry} from './mesh-format.js?v=20261202-fast';

// Depth-buffered native mesh renderer, shared by CAD and Blender showcases.
// It draws compact geometry (mesh-format.js); plain JSON previews are converted once.
const compacted=new WeakMap();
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
  // Volumetric previews arrive as glowing sample points: a maximum-intensity pass
  // keeps colour and structure, then a faint additive pass restores the haze.
  const pointVertex=`
    attribute vec3 position; attribute vec4 color;
    uniform vec4 rotation; uniform vec3 scale; uniform vec2 offset; uniform float pointSize;
    varying vec4 vColor;
    void main(){
      float cy=rotation.x,sy=rotation.y,cp=rotation.z,sp=rotation.w;
      vec3 p=vec3(cy*position.x-sy*position.y,sy*position.x+cy*position.y,position.z);
      vec3 q=vec3(p.x,-sp*p.y+cp*p.z,cp*p.y+sp*p.z);
      gl_Position=vec4(-q.x*scale.x+offset.x,q.y*scale.y+offset.y,-q.z*scale.z,1.);
      gl_PointSize=pointSize;vColor=color;
    }`;
  const pointFragment=`
    precision highp float; varying vec4 vColor; uniform float haze;
    void main(){
      float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
      float a=exp(-d*d*4.5)*(haze>0.?vColor.a*haze:1.);
      gl_FragColor=vec4(vColor.rgb*a,a);
    }`;
  let program,pointProgram,buffers=[],mesh=null,count=0,radius=1,centeredVertices=new Float32Array(0),fitReference=null,fitSpans=null;
  try{
    const compile=(kind,source)=>{const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Shader compilation failed');return shader;};
    const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
    program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Shader link failed');
    const pv=compile(gl.VERTEX_SHADER,pointVertex),pf=compile(gl.FRAGMENT_SHADER,pointFragment);
    pointProgram=gl.createProgram();gl.attachShader(pointProgram,pv);gl.attachShader(pointProgram,pf);gl.linkProgram(pointProgram);gl.deleteShader(pv);gl.deleteShader(pf);
    if(!gl.getProgramParameter(pointProgram,gl.LINK_STATUS))throw new Error('Shader link failed');
  }catch{return null;}
  const minmax=gl.getExtension('EXT_blend_minmax');
  const pointUniforms=Object.fromEntries(['rotation','scale','offset','pointSize','haze'].map(name=>[name,gl.getUniformLocation(pointProgram,name)]));
  const uniforms=Object.fromEntries(['rotation','scale','offset'].map(name=>[name,gl.getUniformLocation(program,name)]));
  function bounds(values){
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<values.length;i+=3)for(let k=0;k<3;k++){low[k]=Math.min(low[k],values[i+k]);high[k]=Math.max(high[k],values[i+k]);}
    const center=low.map((v,k)=>(v+high[k])/2);centeredVertices=new Float32Array(values.length);radius=0;
    for(let i=0;i<values.length;i+=3){
      const x=centeredVertices[i]=values[i]-center[0],y=centeredVertices[i+1]=values[i+1]-center[1],z=centeredVertices[i+2]=values[i+2]-center[2];
      radius=Math.max(radius,Math.hypot(x,y,z));
    }
    radius=Math.max(radius,.0001);
  }
  function upload(target,attributes){
    for(const [name,values,size] of attributes){
      const buffer=gl.createBuffer();buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(target,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);
    }
  }
  function prepare(data){
    buffers.forEach(buffer=>gl.deleteBuffer(buffer));buffers=[];mesh=data;fitReference=null;fitSpans=null;
    if(data.kind==='points'){bounds(data.points);count=data.points.length/3;upload(pointProgram,[['position',centeredVertices,3],['color',data.pointColors,4]]);return;}
    bounds(data.positions);
    // Flat-shaded triangles: each corner carries its face normal and material colour.
    const {indices,materialIds,palette}=data,vertices=centeredVertices,triangles=indices.length/3;
    const positions=new Float32Array(triangles*9),normals=new Float32Array(triangles*9),colors=new Float32Array(triangles*9);
    let written=0;
    for(let t=0;t<triangles;t++){
      const a=indices[t*3]*3,b=indices[t*3+1]*3,c=indices[t*3+2]*3;
      const ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2];
      const vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz);if(!len)continue;
      const m=materialIds[t]*3;
      for(const corner of [a,b,c]){
        positions[written]=vertices[corner];positions[written+1]=vertices[corner+1];positions[written+2]=vertices[corner+2];
        normals[written]=nx/len;normals[written+1]=ny/len;normals[written+2]=nz/len;
        colors[written]=palette[m];colors[written+1]=palette[m+1];colors[written+2]=palette[m+2];written+=3;
      }
    }
    count=written/3;
    upload(program,[['position',positions.subarray(0,written),3],['normal',normals.subarray(0,written),3],['color',colors.subarray(0,written),3]]);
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
      if(!data.kind){if(!compacted.has(data))compacted.set(data,compactGeometry(data));data=compacted.get(data);}
      const points=data.kind==='points',active=points?pointProgram:program,u=points?pointUniforms:uniforms;
      gl.useProgram(active);if(mesh!==data)prepare(data);
      gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);
      if(points){gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);}else{gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}
      if(!fitReference)fitReference={yaw,pitch};
      if(!fitSpans){
        const fy=camera.fitYaw??fitReference.yaw,fp=camera.fitPitch??fitReference.pitch,cy=Math.cos(fy),sy=Math.sin(fy),cp=Math.cos(fp),sp=Math.sin(fp);
        let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
        for(let i=0;i<centeredVertices.length;i+=3){const x=centeredVertices[i],y=centeredVertices[i+1],z=centeredVertices[i+2],rx=cy*x-sy*y,ry=sy*x+cy*y,py=-sp*ry+cp*z;minX=Math.min(minX,rx);maxX=Math.max(maxX,rx);minY=Math.min(minY,py);maxY=Math.max(maxY,py);}
        fitSpans=[Math.max(maxX-minX,.0001),Math.max(maxY-minY,.0001)];
      }
      const pixelScale=Math.min(width*.83/fitSpans[0],height*.83/fitSpans[1])*zoom;
      gl.uniform4f(u.rotation,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
      gl.uniform3f(u.scale,2*pixelScale/width,2*pixelScale/height,.88/radius);gl.uniform2f(u.offset,panX,panY);
      if(points){
        gl.uniform1f(u.pointSize,Math.min(64,Math.max(2,(data.pointSpacing||radius/40)*pixelScale*2.6)));
        if(minmax){gl.blendEquation(minmax.MAX_EXT);gl.uniform1f(u.haze,0);gl.drawArrays(gl.POINTS,0,count);}
        gl.blendEquation(gl.FUNC_ADD);gl.uniform1f(u.haze,minmax?.3:1);gl.drawArrays(gl.POINTS,0,count);
      }
      else gl.drawArrays(gl.TRIANGLES,0,count);
    },
    dispose(){buffers.forEach(buffer=>gl.deleteBuffer(buffer));gl.deleteProgram(program);gl.deleteProgram(pointProgram);gl.getExtension('WEBGL_lose_context')?.loseContext();}
  };
}
