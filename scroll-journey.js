// One continuous Möbius mesh opens into a ribbon and follows the page.
// The fixed canvas is decorative and never owns native scroll or pointer events.
const clamp=(value,min=0,max=1)=>Math.min(max,Math.max(min,value));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

function createField(canvas,compact){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl)return null;
  const vertex=`
    precision highp float;
    attribute vec3 fromPosition,toPosition,fromNormal,toNormal;
    attribute vec2 uv;
    uniform float blend,time,aspect,zoom,pixelRatio,velocity,pass,solid,cover;
    uniform vec3 rotation; uniform vec2 offset;
    varying vec2 vUv; varying vec3 vNormal,vPosition; varying float vDepth,vPulse,vScreenX;
    vec3 rotate(vec3 p){
      float cx=cos(rotation.x),sx=sin(rotation.x),cy=cos(rotation.y),sy=sin(rotation.y),cz=cos(rotation.z),sz=sin(rotation.z);
      p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
      p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
      return vec3(p.x*cz-p.y*sz,p.x*sz+p.y*cz,p.z);
    }
    void main(){
      vec3 p=mix(fromPosition,toPosition,blend);
      vec3 n=normalize(mix(fromNormal,toNormal,blend));
      float angle=uv.x*6.2831853,w=uv.y*2.-1.;
      // Integer angular waves agree at the reversed Möbius seam.
      float breath=1.+cover*(.06*sin(time*.8)+.11*sin(angle*3.-time*1.25));
      p.xy*=breath;
      p.z+=cover*(.26*sin(angle*2.-time*.9)+.08*cos(angle*4.+time*1.1));
      // The surface normal flips across the seam, so normal waves use half-integer
      // angular frequency or an odd cross-band factor to stay continuous.
      p+=n*cover*(.2*sin(angle*1.5-time*1.3)+.17*w*sin(angle*3.-time*1.7));
      p.z+=sin(uv.x*10.+uv.y*5.+time*.24)*.025*(1.-cover);
      if(pass>3.5 && pass<4.5){
        p*=1.32+uv.y*.18+.07*sin(angle*3.+time*.7+uv.y*4.);
        p.z+=.45*sin(angle+time*.31);
      }else if(pass>4.5){
        float spread=1.15+fract(sin(uv.y*31.+uv.x*17.)*413.17)*1.35;
        p*=spread;
        p.xy+=vec2(sin(time*.32+uv.y*19.),cos(time*.27+uv.x*17.))*.22;
        p.z+=sin(uv.y*38.+uv.x*21.)*.55;
      }
      p=rotate(p);vNormal=rotate(n);vPosition=p;
      float perspective=5./(5.+p.z*.32);
      gl_Position=vec4(p.x*.51*zoom*perspective/aspect+offset.x,p.y*.51*zoom*perspective+offset.y,p.z*.075,1.);
      vScreenX=gl_Position.x;
      gl_PointSize=(2.+3.*pow(.5+.5*sin(uv.x*40.+uv.y*23.),8.))*pixelRatio*perspective;
      if(pass>2.5&&pass<3.5)gl_PointSize*=3.6;
      if(pass>4.5)gl_PointSize=(1.8+3.*pow(.5+.5*sin(uv.x*23.+uv.y*17.+time*.8),4.))*pixelRatio;
      vDepth=clamp(.72-p.z*mix(.09,.2,cover),.2,1.);vUv=uv;
      float d=abs(fract(uv.x-time*mix(.033,.095,cover)-uv.y*.19*(1.-cover))-.5);
      float second=abs(fract(uv.x+time*.062+.17)-.5);
      // A counter-running highlight sweeps across the band on the cover.
      float third=abs(fract(uv.x*2.+uv.y*.5-time*.14+.4)-.5);
      vPulse=(pow(max(0.,1.-d*18.),3.)+cover*(.85*pow(max(0.,1.-second*22.),3.)+.6*pow(max(0.,1.-third*16.),3.)))*(.8+velocity*.65);
    }`;
  const fragment=`
    precision highp float;
    uniform float strength,pass,dark,solid,meshAmount,cover;
    varying vec2 vUv; varying vec3 vNormal,vPosition; varying float vDepth,vPulse,vScreenX;
    void main(){
      vec3 copper=mix(vec3(.64,.29,.14),vec3(.96,.51,.30),dark);
      vec3 sage=mix(vec3(.33,.41,.30),vec3(.67,.76,.59),dark);
      vec3 lineColor=mix(copper,sage,pow(1.-abs(vUv.y-.5)*2.,2.)*.42);
      lineColor=mix(lineColor,mix(vec3(.85,.35,.12),vec3(1.,.66,.38),dark),min(vPulse*.60,.85));
      float endFade=mix(smoothstep(0.,.04,vUv.x)*(1.-smoothstep(.96,1.,vUv.x)),1.,cover);
      float a;vec3 color=lineColor;
      if(pass<.5){
        vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
        vec3 light=normalize(vec3(-.55,.8,-.9));
        float diffuse=.43+.42*abs(dot(n,light));
        vec3 view=normalize(vec3(0.,0.,-5.)-vPosition);
        float spec=pow(abs(dot(n,normalize(light+view))),48.);
        float rim=pow(1.-abs(dot(n,view)),3.);
        float edge=pow(abs(vUv.y-.5)*2.,5.);
        vec3 pearl=mix(vec3(.86,.87,.83),vec3(.83,.54,.36),edge*.62);
        vec3 material=pearl*diffuse+vec3(1.,.94,.83)*spec*.78+vec3(.91,.65,.44)*rim*.19;
        color=mix(lineColor,material,solid);
        a=mix(.035*strength,1.,solid);
      }else if(pass<1.5){a=(.37+cover*.2+vPulse*(.78+cover*.4))*strength*meshAmount*vDepth*endFade;}
      else if(pass>3.5&&pass<4.5){
        float arcFade=smoothstep(.04,.16,vUv.x)*(1.-smoothstep(.70,.96,vUv.x));
        a=(.18+vPulse*.55)*cover*strength*arcFade*smoothstep(-.38,.18,vScreenX);
      }else{
        float distance=length(gl_PointCoord-.5)*2.;if(distance>1.)discard;
        a=(pass>2.5?pow(1.-distance,3.)*.22*(.15+vPulse):(1.-smoothstep(.35,1.,distance))*(.25+vPulse*.65))*strength*meshAmount*vDepth*endFade;
        if(pass>4.5)a=(1.-smoothstep(.12,1.,distance))*(.18+vPulse*.5)*strength*cover*smoothstep(-.28,.15,vScreenX);
      }
      gl_FragColor=vec4(color,a);
    }`;
  let program;
  try{
    const compile=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(message||'Background shader unavailable');}return s;};
    const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
    program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'Background program unavailable');
  }catch(error){canvas.dataset.rendererError=error.message;return null;}
  const columns=compact?130:210,rows=compact?29:43;
  const shapes=Array.from({length:7},()=>[]),uvs=[],lines=[],surfaces=[],dots=[],orbits=[],tau=Math.PI*2;
  for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
    const u=column/(columns-1),v=row/(rows-1),w=v-.5,a=u*tau;
    // A genuine half-twist band; endpoints close with their row order reversed.
    const band=w*1.13,radius=1.45;
    shapes[0].push((radius+band*Math.cos(a/2))*Math.cos(a),(radius+band*Math.cos(a/2))*Math.sin(a),band*Math.sin(a/2));
    // The same indexed surface unrolls, then changes into longer data trails.
    const opening=a*.83-.3;
    shapes[1].push((1.55+band*Math.cos(a/2))*Math.cos(opening),(1.55+band*Math.cos(a/2))*Math.sin(opening),band*Math.sin(a/2)+Math.sin(a)*.42);
    const turn=smooth(clamp((u-.22)/.13))*.9-smooth(clamp((u-.60)/.13))*1.3;
    shapes[2].push((u-.5)*6,turn+w*1.9,.1*Math.sin(v*12)+w*.16);
    shapes[3].push((u-.5)*5.4,Math.sin(u*7-1.2)*1.1+w*.8,Math.cos(u*5.8)*.65+w*Math.sin(u*5));
    const latitude=(v-.5)*Math.PI,r=1.72+.12*Math.sin(a*3+latitude*4);
    shapes[4].push(r*Math.cos(latitude)*Math.cos(a),r*Math.sin(latitude),r*Math.cos(latitude)*Math.sin(a));
    const ascent=(1-u)*1.85+.12;
    shapes[5].push(ascent*Math.cos(u*tau*1.8+w*.5),(u-.5)*4.3,ascent*Math.sin(u*tau*1.8+w*.5)+w*.65*(1-u));
    shapes[6].push((u-.5)*6,Math.sin(u*4.6)*.65+w*1.2,Math.sin(u*5+w*2)*.7);
    uvs.push(u,v);const index=row*columns+column;
    if(column<columns-1)lines.push(index,index+1);
    if(column<columns-1&&[0,Math.floor(rows*.3),Math.floor(rows*.7),rows-1].includes(row))orbits.push(index,index+1);
    if(row<rows-1&&column%5===0)lines.push(index,index+columns);
    if(row<rows-1&&column<columns-1)surfaces.push(index,index+1,index+columns,index+1,index+columns+1,index+columns);
    if(row%3===0&&column%6===0)dots.push(index);
  }
  const normals=shapes.map(shape=>{
    const result=[];
    const point=(row,col)=>shape.slice((row*columns+col)*3,(row*columns+col)*3+3);
    for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
      const a=point(row,Math.max(0,col-1)),b=point(row,Math.min(columns-1,col+1)),c=point(Math.max(0,row-1),col),d=point(Math.min(rows-1,row+1),col);
      const u=b.map((v,i)=>v-a[i]),v=d.map((v,i)=>v-c[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;
      result.push(...n.map(v=>v/len));
    }return result;
  });
  const buffers=[];
  const upload=(target,data)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);buffers.push(b);return b;};
  const positions=shapes.map(shape=>upload(gl.ARRAY_BUFFER,new Float32Array(shape))),normalBuffers=normals.map(shape=>upload(gl.ARRAY_BUFFER,new Float32Array(shape)));
  const uvBuffer=upload(gl.ARRAY_BUFFER,new Float32Array(uvs)),lineBuffer=upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(lines)),surfaceBuffer=upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(surfaces)),pointBuffer=upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(dots)),orbitBuffer=upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(orbits));
  const attributes=Object.fromEntries(['fromPosition','toPosition','fromNormal','toNormal','uv'].map(key=>[key,gl.getAttribLocation(program,key)]));
  const uniforms=Object.fromEntries(['blend','time','aspect','zoom','pixelRatio','velocity','pass','rotation','offset','strength','dark','solid','meshAmount','cover'].map(key=>[key,gl.getUniformLocation(program,key)]));
  const attribute=(buffer,location,size)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,0,0);};
  return {
    render(state){
      if(gl.isContextLost())return;
      const {width,height,dpr,progress,time,velocity,rotation,offset,zoom,strength,dark}=state,w=Math.round(width*dpr),h=Math.round(height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      const index=Math.min(5,Math.floor(progress)),solid=0;
      attribute(positions[index],attributes.fromPosition,3);attribute(positions[index+1],attributes.toPosition,3);attribute(normalBuffers[index],attributes.fromNormal,3);attribute(normalBuffers[index+1],attributes.toNormal,3);attribute(uvBuffer,attributes.uv,2);
      gl.uniform1f(uniforms.blend,smooth(clamp(progress-index)));gl.uniform1f(uniforms.time,time);gl.uniform1f(uniforms.aspect,width/height);gl.uniform1f(uniforms.zoom,zoom);gl.uniform1f(uniforms.pixelRatio,dpr);gl.uniform1f(uniforms.velocity,velocity);
      gl.uniform3fv(uniforms.rotation,rotation);gl.uniform2fv(uniforms.offset,offset);gl.uniform1f(uniforms.strength,strength);gl.uniform1f(uniforms.dark,dark);gl.uniform1f(uniforms.solid,solid);gl.uniform1f(uniforms.meshAmount,1.);
      const cover=1-smooth(clamp(progress/.92));gl.uniform1f(uniforms.cover,cover);
      if(solid>.07){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);}else{gl.disable(gl.DEPTH_TEST);gl.depthMask(false);}
      if(cover>.001){
        gl.uniform1f(uniforms.pass,4);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,orbitBuffer);gl.drawElements(gl.LINES,orbits.length,gl.UNSIGNED_SHORT,0);
        gl.uniform1f(uniforms.pass,5);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,pointBuffer);gl.drawElements(gl.POINTS,dots.length,gl.UNSIGNED_SHORT,0);
      }
      gl.uniform1f(uniforms.pass,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,surfaceBuffer);gl.drawElements(gl.TRIANGLES,surfaces.length,gl.UNSIGNED_SHORT,0);gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(false);
      gl.uniform1f(uniforms.pass,1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,lineBuffer);gl.drawElements(gl.LINES,lines.length,gl.UNSIGNED_SHORT,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,pointBuffer);gl.uniform1f(uniforms.pass,3);gl.drawElements(gl.POINTS,dots.length,gl.UNSIGNED_SHORT,0);gl.uniform1f(uniforms.pass,2);gl.drawElements(gl.POINTS,dots.length,gl.UNSIGNED_SHORT,0);gl.depthMask(true);
    },
    destroy(){buffers.forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(program);}
  };
}

export function initScrollJourney(){
  const layer=document.querySelector('#scroll-journey'),canvas=layer?.querySelector('canvas'),toggle=document.querySelector('#page-motion-toggle');if(!canvas||!toggle)return;
  const root=document.documentElement,main=document.querySelector('main'),hero=document.querySelector('.hero');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer:coarse)');let userPaused=false;
  let paused=reduced.matches,width=innerWidth,height=innerHeight,dpr=1,anchors=[],layoutDirty=true;
  let target=0,progress=0,frozenProgress=0,time=0,frozenTime=0,lastDraw=0,lastScroll=scrollY,scrollSpeed=0,velocity=0,pointer=[0,0],cursor=[0,0],frame=0,disposed=false,contactHeight=0,coverBox=null;
  let compact=width<700||coarse.matches,field=createField(canvas,compact);layer.classList.toggle('has-webgl',!!field);layer.dataset.quality=compact?'compact':'full';root.classList.add('journey-ready');
  const sections=[hero,document.querySelector('#domains'),document.querySelector('#benchmarks'),document.querySelector('#training'),document.querySelector('#samples'),document.querySelector('#about'),document.querySelector('#contact')];
  const names=['mobius','unfolding','circuit','ribbon','lattice','ascent','horizon'];
  const centers=[[.52,-.08],[.55,-.08],[-.5,-.05],[.6,-.04],[-.5,-.13],[.53,-.12],[.18,-.22]],sizes=[.75,1.15,1.13,1.25,1.15,1.35,1.2];
  function labels(){
    const zh=root.lang==='zh-CN',label=zh?(paused?'开启背景动效':'暂停背景动效'):(paused?'Enable background animation':'Pause background animation');toggle.setAttribute('aria-label',label);toggle.title=label;toggle.setAttribute('aria-pressed',String(paused));
    toggle.querySelector('.page-motion-pause')?.toggleAttribute('hidden',paused);toggle.querySelector('.page-motion-play')?.toggleAttribute('hidden',!paused);
    const labelNode=toggle.querySelector('.page-motion-label');if(labelNode)labelNode.textContent=zh?(paused?'动效已暂停':'背景动效'):(paused?'Motion paused':'Motion');root.dataset.backgroundMotion=paused?'paused':'running';
  }
  function measure(){
    width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,width<700?1.25:1.65);
    anchors=sections.map((section,i)=>i===0?0:section.getBoundingClientRect().top+scrollY-height*.30);contactHeight=sections[6].offsetHeight;
    for(let i=1;i<anchors.length;i++)anchors[i]=Math.max(anchors[i],anchors[i-1]+1);
    const art=document.querySelector('.hero-art')?.getBoundingClientRect();coverBox=art?{x:art.left+art.width/2,y:art.top+scrollY+art.height/2,width:art.width,height:art.height}:null;layoutDirty=false;
  }
  function locate(){
    if(layoutDirty)measure();let index=0;while(index<anchors.length-2&&scrollY>anchors[index+1])index++;target=index+clamp((scrollY-anchors[index])/(anchors[index+1]-anchors[index]));layer.dataset.scene=names[Math.round(target)];
    toggle.dataset.theme=scrollY<anchors[1]*.63||scrollY>anchors[6]-height*.12?'light':'dark';const top=anchors[6]+height*.30-scrollY;toggle.classList.toggle('near-contact',top<height*.8&&top+contactHeight>0);
  }
  function draw(now,staticFrame=false){
    if(layoutDirty)measure();locate();const dt=Math.min(.06,lastDraw?(now-lastDraw)/1000:.033);lastDraw=now;
    if(!staticFrame){time+=dt;progress=mix(progress,target,1-Math.exp(-dt*7.5));velocity=mix(velocity,scrollSpeed,1-Math.exp(-dt*7));scrollSpeed*=.9;cursor=cursor.map((value,i)=>mix(value,pointer[i],1-Math.exp(-dt*3.5)));}
    const p=staticFrame?frozenProgress:progress,motionTime=staticFrame?frozenTime:time,index=Math.min(5,Math.floor(p)),f=smooth(clamp(p-index)),heroWeight=1-smooth(clamp(p/.95));
    let offset=centers[index].map((value,i)=>mix(value,centers[index+1][i],f)),zoom=mix(sizes[index],sizes[index+1],f)*(width<700?.72:1);
    if(coverBox&&heroWeight>0){const heroOffset=[2*coverBox.x/width-1,1-2*(coverBox.y-scrollY)/height],heroZoom=Math.min(coverBox.width*.255,coverBox.height*.27)/(height*.255);offset=offset.map((v,i)=>mix(v,heroOffset[i],heroWeight));zoom=mix(zoom,heroZoom,heroWeight);}
    offset[0]+=cursor[0]*.025;offset[1]+=cursor[1]*.018;
    const dark=smooth(clamp((target-.25)/.65))*(1-smooth(clamp((target-5.55)/.45))),strength=(staticFrame?.8:1)*mix(.82,1.15,dark)*(1-smooth(clamp((target-5.65)/.35))*.55)*(width<700?.82:1);
    const rotation=[
      .43+Math.sin(p*.85)*.34+heroWeight*(.42*Math.sin(motionTime*.47)+.16*Math.sin(motionTime*.83+1.))+cursor[1]*.16,
      .74+p*.29+heroWeight*(1.05*Math.sin(motionTime*.36)+.3*Math.sin(motionTime*.71+2.))+(1.-heroWeight)*Math.sin(motionTime*.09)*.10+cursor[0]*.24,
      -.42+Math.sin(p*1.2)*.25+heroWeight*(.26*Math.sin(motionTime*.29)+.1*Math.sin(motionTime*.62))+cursor[0]*.07
    ];
    field?.render({width,height,dpr,progress:p,time:motionTime,velocity:staticFrame?0:velocity,rotation,offset,zoom:zoom+(staticFrame?0:velocity*.018),strength,dark});
    layer.style.setProperty('--field-x',`${(offset[0]+1)*50}%`);layer.style.setProperty('--field-y',`${(1-offset[1])*50}%`);layer.style.setProperty('--field-glow',String(staticFrame?.08:mix(.06,.20,dark)));layer.style.setProperty('--journey-hero-weight',heroWeight.toFixed(3));layer.dataset.progress=p.toFixed(3);
  }
  function tick(now){frame=0;if(disposed||paused||document.hidden)return;if(now-lastDraw>1000/(width<700?30:60)-1)draw(now);frame=requestAnimationFrame(tick);}
  function start(){if(!frame&&!paused&&!document.hidden&&!disposed)frame=requestAnimationFrame(tick);}
  function refresh(){layoutDirty=true;const next=innerWidth<700||coarse.matches;if(next!==compact){compact=next;field?.destroy();field=createField(canvas,compact);layer.classList.toggle('has-webgl',!!field);layer.dataset.quality=compact?'compact':'full';}if(paused)draw(performance.now(),true);else start();}
  function scroll(){scrollSpeed=Math.min(1,Math.abs(scrollY-lastScroll)/90);lastScroll=scrollY;if(paused){locate();draw(performance.now(),true);}else start();}
  function setPaused(value){frozenProgress=progress;frozenTime=time;paused=value;cancelAnimationFrame(frame);frame=0;labels();if(paused)draw(performance.now(),true);else{lastDraw=performance.now();start();}}
  toggle.addEventListener('click',()=>{userPaused=!paused;setPaused(userPaused)});reduced.addEventListener('change',event=>setPaused(userPaused||event.matches));document.addEventListener('languagechange',labels);
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;if(!document.hidden){lastDraw=performance.now();paused?draw(lastDraw,true):start();}});
  document.addEventListener('pointermove',event=>{if(event.pointerType==='mouse'&&!coarse.matches)pointer=[event.clientX/width-.5,.5-event.clientY/height];},{passive:true});document.documentElement.addEventListener('pointerleave',()=>pointer=[0,0]);
  addEventListener('scroll',scroll,{passive:true});addEventListener('resize',refresh,{passive:true});const observer=new ResizeObserver(refresh);observer.observe(main);document.fonts?.ready.then(refresh);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();field=null;layer.classList.remove('has-webgl')});canvas.addEventListener('webglcontextrestored',()=>{field=createField(canvas,compact);layer.classList.toggle('has-webgl',!!field);refresh()});
  addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0});addEventListener('pageshow',event=>{if(event.persisted)refresh()});measure();locate();progress=target;frozenProgress=target;labels();draw(performance.now(),paused);start();
  return {destroy(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();field?.destroy();removeEventListener('scroll',scroll);removeEventListener('resize',refresh)}};
}
