// Scores are the supplied bw_1095 task MEAN values, rounded to two decimals.
const walkwayModels=[
  {name:'GPT-6.2 Astra SC',score:86.31,folder:'assets/blender-benchmark/bw_1095/bw_1095__KcAuWLq',geometryUrl:'assets/showcases/walkway/mesh.json',initialYaw:2.45,initialPitch:.65},
  {name:'DeepSeek V4.1 Flash',score:79.66,folder:'assets/blender-benchmark/bw_1095/bw_1095__DcTN9PU',geometryUrl:'assets/showcases/walkway-deepseek/mesh.json',initialYaw:-2.82746,initialPitch:.71365},
  {name:'GLM 5.3',score:66.81,folder:'assets/blender-benchmark/bw_1095/bw_1095__eMA7PKu',geometryUrl:'assets/showcases/walkway-glm/mesh.json',initialYaw:.95798,initialPitch:.86851}
];
// KVM routing rewards (hidden v5 total_M), rounded to two decimals. The human
// reference (oracle replay) is the default; model runs follow best first.
const pcbScores=[
  {name:'Human Baseline',zhName:'Human Baseline / 人工基线',score:64.36,geometryUrl:'assets/pcb-human-baseline/mesh.json',poster:'assets/pcb-human-baseline/poster.svg'},
  {name:'DeepSeek V4.1 Flash',zhName:'DeepSeek V4.1 Flash',score:35.55,geometryUrl:'assets/pcb-deepseek-flash/mesh.json',poster:'assets/pcb-deepseek-flash/poster.svg'},
  {name:'GPT-6.2 Astra',zhName:'GPT-6.2 Astra',score:24.71,geometryUrl:'assets/pcb-gpt-astra/mesh.json',poster:'assets/pcb-gpt-astra/poster.svg'}
];
// ParaForge-Bench tasks with the 11.30 re-graded scores (×100). Meshes are
// tessellated from each model's delivered STEP; native projects stay private.
const cadTasks=[
  {id:'geneva',label:['Geneva drive','槽轮分度'],title:['Six-station Geneva indexing module','六工位槽轮分度模块'],type:['Text to CAD','文生 CAD'],
    brief:['Model a nine-part Geneva drive for a filling and sealing turntable, keeping drive phase, centre distance and slot clearance directly editable.','为灌装封口转盘建模九件式槽轮分度机构，保留主动相位、中心距与槽宽间隙三个可直接修改的量。'],
    input:['Assembly spec, dimension table and source note','装配与运动规格、尺寸公差表与来源说明'],deliverable:['Nine-part FreeCAD assembly, STEP and rebuild script','九件 FreeCAD 装配、STEP 与可重建脚本'],
    scores:{gpt:100,opus:64.51,deepseek:36.97}},
  {id:'ratchet',label:['Ratchet stand','棘轮台架'],title:['Twin-pawl ratchet drum stand','双爪棘轮卷筒台架'],type:['Drawing to CAD','图生 CAD'],
    brief:['Rebuild a hand-wound drum mechanism from a four-sheet drawing, then check its feed and anti-reverse positions and a pawl-pin size change.','按四张工程图重建手动卷筒的双爪机构，核对进给与止逆两个工位，并完成棘爪销的尺寸变更。'],
    input:['Four-sheet PDF drawing and spec','四页 PDF 工程图与规格说明'],deliverable:['12-solid assembly with spreadsheet parameters','12 个实体的装配与电子表格参数'],
    scores:{opus:100,gpt:100,deepseek:62.74}},
  {id:'gear',label:['Spur gear','直齿齿轮'],title:['Spur gear m3 z24','直齿圆柱齿轮 m3 z24'],type:['Text to CAD','文生 CAD'],
    brief:['Model a reducer pinion whose involute profile is derived from module and tooth count, with a keyed H7 bore, four lightening holes and a process plan.','为减速器中间级小齿轮建模：由模数与齿数推导渐开线齿形，完成 H7 内孔与键槽、4 个减重孔，并给出工艺路线。'],
    input:['Gear parameters and GB standards','齿轮参数与国标要求'],deliverable:['PartDesign feature tree, STEP and process plan','PartDesign 特征树、STEP 与工艺路线'],
    scores:{deepseek:58.55,gpt:28.62,opus:26.23}},
  {id:'cup',label:['Cup repair','杯体修复'],title:['Cup body repair','杯体模型修复'],type:['CAD editing','CAD 编辑'],
    brief:['Repair the invalid terminal fillet of an existing cup model while keeping its open top, 2 mm wall and eight recesses.','修复已有杯体模型末端无效的圆角特征，同时保留顶部开口、2 mm 壁厚与八道凹槽。'],
    input:['Existing FreeCAD model and change request','已有 FreeCAD 模型与变更要求'],deliverable:['Valid, watertight single-part model','有效、封闭的单一实体模型'],
    scores:{gpt:90,deepseek:72.5,opus:0}}
];
const cadModelNames={opus:'Opus 5.5',gpt:'GPT-6 Astra',deepseek:'DeepSeek V4.1 Flash'};
export function initBenchmarks(getLanguage){
  const tr=(en,zh)=>getLanguage()==='zh'?zh:en;
  const video=document.querySelector('#walkway-video');
  let selected='pcb',walkwayView='animation',inView=false,cadViewer=null,walkwayViewer=null,pcbViewer=null,cadLoading=false,walkwayLoading=false,pcbLoading=false,pcbScoreIndex=0,pcbModelVersion=0,walkwayModelIndex=0,walkwayModelVersion=0,cadTaskIndex=0,cadModelIndex=0,cadModelVersion=0;
  function syncVideo(){
    const play=selected==='blender'&&walkwayView==='animation'&&inView&&!document.hidden;
    video.muted=true;video.autoplay=play;
    if(play)video.play().catch(()=>{});else video.pause();
  }
  // Results are listed best first; the carousel walks the same order.
  const cadResults=task=>Object.entries(task.scores).map(([id,score])=>({id,score,name:cadModelNames[id]})).sort((a,b)=>b.score-a.score);
  async function mountCAD(force=false){
    if(!force&&(cadViewer||cadLoading))return;
    const version=++cadModelVersion,task=cadTasks[cadTaskIndex],model=cadResults(task)[cadModelIndex],folder=`assets/cad-bench/${task.id}/${model.id}`;cadLoading=true;
    cadViewer?.destroy();cadViewer=null;
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js');
    if(version!==cadModelVersion)return;
    cadViewer=mountOrbitViewer(document.querySelector('#cad-reference-viewer'),{
      geometryUrl:`${folder}/mesh.json`,poster:`${folder}/poster.png`,
      name:[`${task.title[0]} · ${model.name}`,`${task.title[1]} · ${model.name}`],initialYaw:2.35,initialPitch:.5,initialZoom:.85
    },getLanguage());
    document.querySelector('#cad-reference-viewer').dataset.model=`${task.id}/${model.id}`;
    }catch{if(version===cadModelVersion)document.querySelector('#cad-reference-viewer').innerHTML=`<img class="orbit-fallback" src="${folder}/poster.png" alt="${task.title[0]} · ${model.name}">`;}finally{if(version===cadModelVersion)cadLoading=false;}
  }
  function renderCADSelection(){
    const task=cadTasks[cadTaskIndex],results=cadResults(task),model=results[cadModelIndex];
    document.querySelector('#cad-task-switch').innerHTML=cadTasks.map((item,index)=>`<button type="button" data-cad-task="${index}" aria-pressed="${index===cadTaskIndex}">${tr(...item.label)}</button>`).join('');
    document.querySelector('#cad-task-switch').setAttribute('aria-label',tr('CAD task','CAD 任务'));
    document.querySelector('#cad-task-title').textContent=tr(...task.title);
    document.querySelector('#cad-task-brief').textContent=tr(...task.brief);
    for(const key of ['type','input','deliverable'])document.querySelector(`#cad-task-${key}`).textContent=tr(...task[key]);
    document.querySelector('#cad-model-label').textContent=model.name;
    const position=document.querySelector('#cad-model-position');position.textContent=`${cadModelIndex+1} / ${results.length}`;position.setAttribute('aria-label',model.name);
    document.querySelector('#cad-model-scores').innerHTML=results.map((item,index)=>`<div class="comparison-score${index===cadModelIndex?' is-current':''}"><div><span>${item.name}</span><strong>${item.score.toFixed(2)}<span>/100</span></strong></div><div class="score-track"><span style="--score:${item.score}%"></span></div></div>`).join('');
  }
  function selectCAD(taskIndex,modelIndex){
    cadTaskIndex=taskIndex;cadModelIndex=modelIndex;renderCADSelection();
    if(selected==='cad'||cadViewer)mountCAD(true);
  }
  document.querySelector('#cad-task-switch').addEventListener('click',event=>{
    const button=event.target.closest('[data-cad-task]');if(!button||Number(button.dataset.cadTask)===cadTaskIndex)return;
    selectCAD(Number(button.dataset.cadTask),0);document.querySelector(`[data-cad-task="${cadTaskIndex}"]`)?.focus();
  });
  const cycleCAD=direction=>selectCAD(cadTaskIndex,(cadModelIndex+direction+3)%3);
  document.querySelector('#cad-model-prev').addEventListener('click',()=>cycleCAD(-1));
  document.querySelector('#cad-model-next').addEventListener('click',()=>cycleCAD(1));
  renderCADSelection();
  async function mountPCB(force=false){
    if(!force&&(pcbViewer||pcbLoading))return;
    const version=++pcbModelVersion,model=pcbScores[pcbScoreIndex];pcbLoading=true;
    pcbViewer?.destroy();pcbViewer=null;
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js');
    if(version!==pcbModelVersion)return;
    pcbViewer=mountOrbitViewer(document.querySelector('#pcb-reference-viewer'),{
      geometryUrl:model.geometryUrl,poster:model.poster,
      name:[`KVM routed board · ${model.name}`,`KVM 布线板 · ${model.zhName}`],initialYaw:-.7,initialPitch:.58,initialZoom:.9
    },getLanguage());
    document.querySelector('#pcb-reference-viewer').dataset.model=model.name;
    }catch{if(version===pcbModelVersion)document.querySelector('#pcb-reference-viewer').innerHTML=`<img class="orbit-fallback" src="${model.poster}" alt="KVM routed board · ${model.name}">`;}finally{if(version===pcbModelVersion)pcbLoading=false;}
  }
  async function mountWalkway(){
    if(walkwayViewer||walkwayLoading)return;walkwayLoading=true;
    const version=++walkwayModelVersion,model=walkwayModels[walkwayModelIndex];
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js');
    if(version!==walkwayModelVersion)return;
    walkwayViewer=mountOrbitViewer(document.querySelector('#walkway-model-viewer'),{
      geometryUrl:model.geometryUrl,poster:`${model.folder}/poster.jpg`,
      name:[`Industrial walkway · ${model.name}`,`高架工业走道 · ${model.name}`],initialYaw:model.initialYaw,initialPitch:model.initialPitch
    },getLanguage());
    document.querySelector('#walkway-model-viewer').dataset.model=model.name;
    }catch{if(version===walkwayModelVersion)document.querySelector('#walkway-model-viewer').innerHTML=`<img class="orbit-fallback" src="${model.folder}/poster.jpg" alt="Industrial walkway · ${model.name}">`;}finally{if(version===walkwayModelVersion)walkwayLoading=false;}
  }
  function renderWalkwaySelection(){
    const model=walkwayModels[walkwayModelIndex];
    document.querySelector('#walkway-model-label').textContent=model.name;
    const position=document.querySelector('#walkway-model-position');position.textContent=`${walkwayModelIndex+1} / ${walkwayModels.length}`;position.setAttribute('aria-label',model.name);
    document.querySelector('#walkway-model-scores').innerHTML=walkwayModels.map((item,index)=>`<div class="comparison-score${index===walkwayModelIndex?' is-current':''}"><div><span>${item.name}</span><strong>${item.score.toFixed(2)}<span>/100</span></strong></div><div class="score-track"><span style="--score:${item.score}%"></span></div></div>`).join('');
    video.setAttribute('aria-label',tr(`Industrial walkway animation · ${model.name}`,`高架工业走道动画 · ${model.name}`));video.dataset.model=model.name;
  }
  function cycleWalkway(direction){
    walkwayModelIndex=(walkwayModelIndex+direction+walkwayModels.length)%walkwayModels.length;
    walkwayModelVersion++;walkwayViewer?.destroy();walkwayViewer=null;walkwayLoading=false;
    const model=walkwayModels[walkwayModelIndex];
    video.pause();video.poster=`${model.folder}/poster.jpg`;video.querySelector('source').src=`${model.folder}/preview.mp4`;video.load();
    renderWalkwaySelection();
    if(walkwayView==='model')mountWalkway();syncVideo();
  }
  function selectTab(target,focus=false){
    if(!target)return;
    selected=target.dataset.benchmark;
    document.querySelectorAll('[data-benchmark]').forEach(tab=>{
      const active=tab===target;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
      document.querySelector(`#benchmark-${tab.dataset.benchmark}`).hidden=!active;
    });
    if(selected==='pcb')mountPCB();
    if(selected==='cad')mountCAD();
    if(selected==='blender'&&walkwayView==='model')mountWalkway();
    syncVideo();if(focus)target.focus();
  }
  document.querySelectorAll('[data-benchmark]').forEach(tab=>{
    tab.addEventListener('click',()=>selectTab(tab));
    tab.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();const tabs=[...document.querySelectorAll('[data-benchmark]')],index=tabs.indexOf(tab);
      const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];selectTab(next,true);
    });
  });
  document.querySelectorAll('[data-benchmark-link]').forEach(link=>link.addEventListener('click',()=>selectTab(document.querySelector(`[data-benchmark="${link.dataset.benchmarkLink}"]`))));
  document.querySelectorAll('[data-walkway-view]').forEach(button=>button.addEventListener('click',()=>{
    walkwayView=button.dataset.walkwayView;
    document.querySelectorAll('[data-walkway-view]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    document.querySelector('#walkway-animation-view').hidden=walkwayView!=='animation';
    document.querySelector('#walkway-model-viewer').hidden=walkwayView!=='model';
    if(walkwayView==='model')mountWalkway();syncVideo();
  }));
  document.querySelector('#walkway-model-prev').addEventListener('click',()=>cycleWalkway(-1));
  document.querySelector('#walkway-model-next').addEventListener('click',()=>cycleWalkway(1));
  renderWalkwaySelection();
  const pcbScoreList=document.querySelector('#pcb-score-list'),pcbPosition=document.querySelector('#pcb-score-position');
  function renderPCBScore(){
    const model=pcbScores[pcbScoreIndex];
    pcbScoreList.innerHTML=pcbScores.map((item,index)=>`<div class="comparison-score${index===pcbScoreIndex?' is-current':''}"><div><span>${tr(item.name,item.zhName)}</span><strong>${item.score.toFixed(2)}<span>/100</span></strong></div><div class="score-track"><span style="--score:${item.score}%"></span></div></div>`).join('');
    pcbPosition.textContent=`${pcbScoreIndex+1} / ${pcbScores.length}`;
    pcbPosition.setAttribute('aria-label',tr(model.name,model.zhName));
    const current=document.querySelector('#pcb-model-label');if(current)current.textContent=tr(model.name,model.zhName);
  }
  let pcbVisible=false,pcbHover=false,pcbLastAction=performance.now();
  const pcbPanel=document.querySelector('#benchmark-pcb');
  function cyclePCB(direction){pcbScoreIndex=(pcbScoreIndex+direction+pcbScores.length)%pcbScores.length;pcbLastAction=performance.now();renderPCBScore();mountPCB(true);}
  document.querySelector('#pcb-score-prev')?.addEventListener('click',()=>cyclePCB(-1));
  document.querySelector('#pcb-score-next')?.addEventListener('click',()=>cyclePCB(1));
  pcbPanel.addEventListener('pointerenter',()=>{pcbHover=true;});
  pcbPanel.addEventListener('pointerleave',()=>{pcbHover=false;pcbLastAction=performance.now();});
  pcbPanel.addEventListener('pointerdown',()=>{pcbLastAction=performance.now();});
  pcbPanel.addEventListener('keydown',()=>{pcbLastAction=performance.now();});
  new IntersectionObserver(([entry])=>{pcbVisible=entry.isIntersecting;pcbLastAction=performance.now();},{threshold:.3}).observe(pcbPanel);
  setInterval(()=>{
    if(selected==='pcb'&&pcbVisible&&!document.hidden&&!pcbHover&&!pcbPanel.contains(document.activeElement)&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&performance.now()-pcbLastAction>10000)cyclePCB(1);
  },1000);
  renderPCBScore();mountPCB();
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;syncVideo();},{threshold:.1}).observe(document.querySelector('#benchmark-blender'));
  document.addEventListener('visibilitychange',syncVideo);
  document.addEventListener('languagechange',()=>{
    cadViewer?.setLanguage(getLanguage());walkwayViewer?.setLanguage(getLanguage());pcbViewer?.setLanguage(getLanguage());renderPCBScore();renderWalkwaySelection();renderCADSelection();
  });
  syncVideo();
}
