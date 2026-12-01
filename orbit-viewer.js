import { createCADRenderer } from './cad-renderer.js';

const geometryCache=new Map();
function loadGeometry(url){
  if(geometryCache.has(url))return geometryCache.get(url);
  const ready=fetch(url).then(response=>{if(!response.ok)throw new Error('Geometry unavailable');return response.json();}).catch(error=>{geometryCache.delete(url);throw error;});
  geometryCache.set(url,ready);
  if(geometryCache.size>4)geometryCache.delete(geometryCache.keys().next().value);
  return ready;
}

export function mountOrbitViewer(container,options,language='en') {
  delete container.dataset.modelReady;
  let lang=language,disposed=false,data=null,renderer=null;
  const initial={yaw:options.initialYaw??2.35,pitch:options.initialPitch??.46,zoom:options.initialZoom??1,panX:0,panY:0};
  const camera={...initial,fitYaw:initial.yaw,fitPitch:initial.pitch},pointers=new Map(),abort=new AbortController();
  let pinchDistance=0;
  const tr=(en,zh)=>lang==='zh'?zh:en;
  const label=()=>Array.isArray(options.name)?tr(...options.name):(options.name||tr('Interactive 3D model','交互式三维模型'));
  container.innerHTML=`<div class="orbit-viewer" style="position:relative;width:100%;height:100%;min-height:240px;overflow:hidden"><img class="orbit-poster" src="${options.poster||''}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain"><canvas class="orbit-canvas" tabindex="0" style="display:block;position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab"></canvas><span class="orbit-hint" style="position:absolute;bottom:12px;left:14px;right:14px;text-align:center;color:#a3b496;font-size:11px;pointer-events:none"></span></div>`;
  const canvas=container.querySelector('canvas'),poster=container.querySelector('.orbit-poster'),hint=container.querySelector('.orbit-hint');
  try{renderer=createCADRenderer(canvas);}catch{}
  function labels(){canvas.setAttribute('aria-label',label());canvas.setAttribute('role','img');hint.textContent=tr('Drag to rotate · Pinch to zoom','拖动旋转 · 双指缩放');}
  function render(){if(disposed||!data||!renderer)return;renderer.render(data,camera);canvas.dataset.yaw=camera.yaw.toFixed(4);canvas.dataset.pitch=camera.pitch.toFixed(4);canvas.dataset.zoom=camera.zoom.toFixed(3);}
  function restore(){Object.assign(camera,initial);render();}
  function distance(){const ps=[...pointers.values()];return ps.length===2?Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y):0;}
  const on=(target,event,fn,opts={})=>target.addEventListener(event,fn,{...opts,signal:abort.signal});
  on(canvas,'dblclick',restore);
  on(canvas,'pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;canvas.focus({preventScroll:true});pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';pinchDistance=distance();});
  on(canvas,'pointermove',event=>{
    const previous=pointers.get(event.pointerId);if(!previous)return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2){const d=distance();if(pinchDistance>0)camera.zoom=Math.max(.5,Math.min(3,camera.zoom*d/pinchDistance));pinchDistance=d;}
    else{camera.yaw+=(event.clientX-previous.x)*.009;camera.pitch=Math.max(-Math.PI*.49,Math.min(Math.PI*.49,camera.pitch+(event.clientY-previous.y)*.009));}
    render();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,e=>{pointers.delete(e.pointerId);pinchDistance=distance();canvas.style.cursor=pointers.size?'grabbing':'grab';});
  on(canvas,'wheel',event=>{
    // Page scrolling remains native until the visitor deliberately focuses this model.
    if(document.activeElement!==canvas)return;
    event.preventDefault();camera.zoom=Math.max(.5,Math.min(3,camera.zoom*Math.exp(-event.deltaY*.001)));render();
  },{passive:false});
  on(canvas,'keydown',event=>{
    const step=event.shiftKey?.2:.09;
    if(event.key==='ArrowLeft')camera.yaw-=step;else if(event.key==='ArrowRight')camera.yaw+=step;
    else if(event.key==='ArrowUp')camera.pitch=Math.max(-Math.PI*.49,camera.pitch-step);else if(event.key==='ArrowDown')camera.pitch=Math.min(Math.PI*.49,camera.pitch+step);
    else if(['+','=','PageUp'].includes(event.key))camera.zoom=Math.min(3,camera.zoom*1.1);else if(['-','PageDown'].includes(event.key))camera.zoom=Math.max(.5,camera.zoom/1.1);
    else if(event.key==='Home'){restore();event.preventDefault();return;}else return;
    event.preventDefault();render();
  });
  const observer=new ResizeObserver(render);observer.observe(container);
  labels();
  const ready=loadGeometry(options.geometryUrl).then(result=>{
    if(disposed)return;data=result;
    if(!renderer){hint.textContent=tr('Model preview','模型预览');canvas.hidden=true;container.dataset.modelReady='fallback';return;}
    if(!Array.isArray(data.vertices)||!Array.isArray(data.faces)||!data.vertices.length||!data.faces.length)throw new Error('Geometry empty');
    poster.hidden=true;render();container.dataset.modelReady='true';
  }).catch(error=>{if(disposed||error.name==='AbortError')return;canvas.hidden=true;poster.hidden=false;hint.textContent=tr('Model preview','模型预览');container.dataset.modelReady='fallback';});
  return {ready,pause(){},setLanguage(value){lang=value;labels();},destroy(){disposed=true;abort.abort();observer.disconnect();renderer?.dispose();}};
}
