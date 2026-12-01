import { createCADRenderer } from './cad-renderer.js?v=20261202-fast';
import { compactGeometry, decodeMesh, geometryBytes } from './mesh-format.js?v=20261202-fast';

// Decoded models stay cached (bounded by size) so returning to a result is instant.
const geometryCache=new Map(),cacheBudget=96*1024*1024;
function trimCache(){
  let total=0;
  [...geometryCache.values()].reverse().forEach((entry,index)=>{total+=entry.bytes;if(index&&total>cacheBudget)geometryCache.delete(entry.url);});
}
async function fetchGeometry(url,priority){
  // The packed twin is several times smaller; plain JSON remains the fallback.
  if(typeof DecompressionStream==='function'&&url.endsWith('/mesh.json')){
    try{const response=await fetch(url.replace(/\.json$/,'.bin'),{priority});if(response.ok)return await decodeMesh(await response.arrayBuffer());}catch{}
  }
  const response=await fetch(url,{priority});if(!response.ok)throw new Error('Geometry unavailable');
  return compactGeometry(await response.json());
}
function loadGeometry(url,priority='high'){
  const cached=geometryCache.get(url);
  if(cached){geometryCache.delete(url);geometryCache.set(url,cached);return cached.ready;}
  const entry={url,bytes:0};
  entry.ready=fetchGeometry(url,priority).then(geometry=>{entry.bytes=geometryBytes(geometry);trimCache();return geometry;},error=>{geometryCache.delete(url);throw error;});
  geometryCache.set(url,entry);
  return entry.ready;
}
// Quietly loads the results a visitor is likely to open next, one at a time.
let prefetchQueue=[],prefetching=false;
export function prefetchGeometry(urls){
  if(navigator.connection?.saveData)return;
  prefetchQueue=urls.filter(url=>url&&!geometryCache.has(url));
  if(prefetching)return;prefetching=true;
  (async()=>{while(prefetchQueue.length){const url=prefetchQueue.shift();if(!geometryCache.has(url))await loadGeometry(url,'low').catch(()=>{});}prefetching=false;})();
}

export function mountOrbitViewer(container,options,language='en') {
  delete container.dataset.modelReady;
  let lang=language,disposed=false,data=null,renderer=null;
  const initial={yaw:options.initialYaw??2.35,pitch:options.initialPitch??.46,zoom:options.initialZoom??1,panX:0,panY:0};
  const camera={...initial,fitYaw:initial.yaw,fitPitch:initial.pitch},pointers=new Map(),abort=new AbortController();
  let pinchDistance=0;
  const tr=(en,zh)=>lang==='zh'?zh:en;
  const label=()=>Array.isArray(options.name)?tr(...options.name):(options.name||tr('Interactive 3D model','交互式三维模型'));
  // The previous model stays on screen until this one has drawn, so switching
  // tasks or models never flashes an empty stage or a light poster.
  const stale=[...container.children].filter(child=>child.classList.contains('orbit-viewer')&&child.orbitRelease);
  stale.forEach(child=>clearTimeout(child.orbitTimer));
  const release=()=>stale.forEach(child=>child.orbitRelease());
  [...container.children].filter(child=>!stale.includes(child)).forEach(child=>child.remove());
  if(getComputedStyle(container).position==='static')container.style.position='relative';
  const root=document.createElement('div');root.className='orbit-viewer';
  root.style.cssText=`position:${stale.length?'absolute;inset:0':'relative'};width:100%;height:100%;min-height:240px;overflow:hidden;opacity:0;transition:opacity .28s ease`;
  root.innerHTML=`<img class="orbit-poster" src="${options.poster||''}" alt="" hidden style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain"><canvas class="orbit-canvas" tabindex="0" style="display:block;position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab"></canvas><span class="orbit-hint" style="position:absolute;bottom:12px;left:14px;right:14px;text-align:center;color:#a3b496;font-size:11px;pointer-events:none"></span>`;
  container.append(root);
  let revealed=false;
  function settle(){release();root.style.position='relative';root.style.removeProperty('inset');}
  function reveal(){revealed=true;requestAnimationFrame(()=>{root.style.opacity='1';});if(stale.length)setTimeout(()=>{if(!disposed)settle();},300);else settle();}
  const canvas=root.querySelector('canvas'),poster=root.querySelector('.orbit-poster'),hint=root.querySelector('.orbit-hint');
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
    if(!renderer){hint.textContent=tr('Model preview','模型预览');canvas.hidden=true;poster.hidden=false;reveal();container.dataset.modelReady='fallback';return;}
    if(!(data.kind==='points'?data.points.length:data.indices.length))throw new Error('Geometry empty');
    render();reveal();container.dataset.modelReady='true';
  }).catch(error=>{if(disposed||error.name==='AbortError')return;canvas.hidden=true;poster.hidden=false;hint.textContent=tr('Model preview','模型预览');reveal();container.dataset.modelReady='fallback';});
  return {ready,pause(){},setLanguage(value){lang=value;labels();},destroy(){
    disposed=true;abort.abort();observer.disconnect();
    // An unfinished viewer hands the still-visible model on to the next one.
    if(revealed)release();else stale.forEach(child=>{child.orbitTimer=setTimeout(child.orbitRelease,1500);});
    if(!root.isConnected){renderer?.dispose();return;}
    // Keep the last frame for a following viewer to replace; otherwise clean up.
    let released=false;
    root.orbitRelease=()=>{if(released)return;released=true;clearTimeout(root.orbitTimer);renderer?.dispose();root.remove();};
    root.orbitTimer=setTimeout(root.orbitRelease,1500);root.style.pointerEvents='none';
  }};
}
