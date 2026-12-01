// Scores are the supplied bw_1095 task MEAN values, rounded to two decimals.
const walkwayModels=[
  {name:'GPT-6.2 Astra SC',score:86.31,folder:'assets/blender-benchmark/bw_1095/bw_1095__KcAuWLq',geometryUrl:'assets/showcases/walkway/mesh.json',initialYaw:2.45,initialPitch:.65},
  {name:'DeepSeek V4.1 Flash',score:79.66,folder:'assets/blender-benchmark/bw_1095/bw_1095__DcTN9PU',geometryUrl:'assets/showcases/walkway-deepseek/mesh.json',initialYaw:-2.82746,initialPitch:.71365},
  {name:'GLM 5.3',score:66.81,folder:'assets/blender-benchmark/bw_1095/bw_1095__eMA7PKu',geometryUrl:'assets/showcases/walkway-glm/mesh.json',initialYaw:.95798,initialPitch:.86851}
];
// PCBWorld routing rewards (hidden v5 total_M, 12-01 fixed scorer), rounded to
// two decimals. The human reference is the default; model runs follow best first.
const pcbResult=(name,zhName,score,folder)=>({name,zhName,score,geometryUrl:`assets/${folder}/mesh.json`,poster:`assets/${folder}/poster.svg`});
const pcbTasks=[
  {id:'kvm',label:['KVM board','KVM 板'],board:['KVM routed board','KVM 布线板'],
    brief:['Route a KVM board carrying HDMI, USB and power nets: classify nets from board evidence, then route with the PCBWorld engine.','布线一块含 HDMI、USB 与电源网络的 KVM 板：先依据板面信息分类网络，再用 PCBWorld 引擎完成布线。'],
    scores:[pcbResult('Human Baseline','Human Baseline / 人工基线',94.42,'pcb-human-baseline'),pcbResult('DeepSeek V4.1 Flash','DeepSeek V4.1 Flash',70.54,'pcb-deepseek-flash'),pcbResult('GPT-6.2 Astra','GPT-6.2 Astra',36.12,'pcb-gpt-astra')]},
  {id:'vl822',label:['VL822 USB hub','VL822 USB 集线器'],board:['VL822 routed board','VL822 布线板'],
    brief:['Route a 225-footprint VL822 USB 3 hub board with five SuperSpeed differential-pair groups, keeping the result within the project design rules.','布线一块 225 个封装的 VL822 USB 3 集线器板，含五组 SuperSpeed 差分对，并满足工程设计规则。'],
    scores:[pcbResult('Human Baseline','Human Baseline / 人工基线',99.29,'pcb-vl822-human-baseline'),pcbResult('GPT-6.2 Astra','GPT-6.2 Astra',72.93,'pcb-vl822-gpt-astra'),pcbResult('DeepSeek V4.1 Flash','DeepSeek V4.1 Flash',67.71,'pcb-vl822-deepseek-flash')]}
];
// ParaForge-Bench tasks with their graded scores (×100); the reference solution
// scores full marks. Meshes are tessellated from each delivered STEP; native
// projects stay private.
const cadTasks=[
  {id:'bracket',label:['Sheet-metal bracket','钣金支架'],title:['Z-axis rigid connection bracket','Z 轴刚性连接支架复建'],type:['Drawing to CAD','图生 CAD'],
    brief:['Rebuild a formed bracket from its laser flat pattern: two downward bends in 2.54 mm stock, with thickness, bend radius, bend angle, hole pitch and hole diameter left editable.','按激光展开图复建一只成形支架：2.54 mm 等厚板向下两道折弯，板厚、内半径、折弯角、孔列距与孔径均可直接修改。'],
    input:['Flat-pattern drawing, DXF and spec','展开图、DXF 与规格说明'],deliverable:['FreeCAD project, STEP, rebuild script and parameter map','FreeCAD 工程、STEP、重建脚本与参数映射'],
    scores:{reference:100,gpt:16.39,opus:15.29,deepseek:9.41}},
  {id:'flange',label:['Weld-neck flange','对焊法兰'],title:['ANSI B16.5 Class 150 weld-neck flange DN50','ANSI B16.5 Class150 带颈对焊法兰 DN50'],type:['Drawing to CAD','图生 CAD'],
    brief:['Rebuild a raised-face weld-neck flange from a manufacturer catalogue page, reading every size from the DN50 row, with a 37.5° weld bevel and a machining plan.','按厂家样本页重建突面带颈对焊法兰，尺寸全部取自 DN50 行，做出 37.5° 焊接坡口并给出加工工艺。'],
    input:['Catalogue drawing and dimension table','厂家样本图与尺寸表'],deliverable:['Parametric feature tree, STEP and process plan','参数化特征树、STEP 与工艺规程'],
    scores:{reference:100,gpt:30.55,opus:24.76,deepseek:20.99}},
  {id:'pulley',label:['Timing pulley','同步带轮'],title:['ISO 5294 XL timing pulley z28','ISO 5294 XL 同步带轮 z28'],type:['Text to CAD','文生 CAD'],
    brief:['Model a conveyor drive pulley whose tooth profile and diameters come from ISO 5294 tables, with flanges, a hub and a keyed H7 bore.','为输送线主传动建模同步带轮：齿形与直径按 ISO 5294 查表，带两侧挡边、轮毂与 H7 键槽轴孔。'],
    input:['Pulley parameters and ISO / GB standards','带轮参数与 ISO / 国标要求'],deliverable:['Parametric feature tree, STEP and process plan','参数化特征树、STEP 与工艺规程'],
    scores:{reference:100,gpt:61.46,opus:33.97,deepseek:24.78}},
  {id:'gear',label:['Spur gear','直齿齿轮'],title:['Spur gear m3 z24','直齿圆柱齿轮 m3 z24'],type:['Text to CAD','文生 CAD'],
    brief:['Model a reducer pinion whose involute profile is derived from module and tooth count, with a keyed H7 bore, four lightening holes and a process plan.','为减速器中间级小齿轮建模：由模数与齿数推导渐开线齿形，完成 H7 内孔与键槽、4 个减重孔，并给出工艺路线。'],
    input:['Gear parameters and GB standards','齿轮参数与国标要求'],deliverable:['PartDesign feature tree, STEP and process plan','PartDesign 特征树、STEP 与工艺路线'],
    scores:{reference:100,deepseek:58.55,gpt:28.62,opus:26.23}},
  {id:'cup',label:['Cup repair','杯体修复'],title:['Cup body repair','杯体模型修复'],type:['CAD editing','CAD 编辑'],
    brief:['Repair the invalid terminal fillet of an existing cup model while keeping its open top, 2 mm wall and eight recesses.','修复已有杯体模型末端无效的圆角特征，同时保留顶部开口、2 mm 壁厚与八道凹槽。'],
    input:['Existing FreeCAD model and change request','已有 FreeCAD 模型与变更要求'],deliverable:['Valid, watertight single-part model','有效、封闭的单一实体模型'],
    scores:{reference:100,gpt:90,deepseek:72.5,opus:0}}
];
const cadModelNames={reference:['Reference','参考解'],opus:['Opus 5.5','Opus 5.5'],gpt:['GPT-6 Astra','GPT-6 Astra'],deepseek:['DeepSeek V4.1 Flash','DeepSeek V4.1 Flash']};
export function initBenchmarks(getLanguage){
  const tr=(en,zh)=>getLanguage()==='zh'?zh:en;
  const video=document.querySelector('#walkway-video');
  let selected='pcb',walkwayView='animation',inView=false,cadViewer=null,walkwayViewer=null,pcbViewer=null,cadLoading=false,walkwayLoading=false,pcbLoading=false,pcbTaskIndex=0,pcbScoreIndex=0,pcbModelVersion=0,walkwayModelIndex=0,walkwayModelVersion=0,cadTaskIndex=0,cadModelIndex=0,cadModelVersion=0;
  function syncVideo(){
    const play=selected==='blender'&&walkwayView==='animation'&&inView&&!document.hidden;
    video.muted=true;video.autoplay=play;
    if(play)video.play().catch(()=>{});else video.pause();
  }
  // Results are listed best first; the carousel walks the same order.
  const cadResults=task=>Object.entries(task.scores).map(([id,score])=>({id,score,name:tr(...cadModelNames[id])})).sort((a,b)=>b.score-a.score);
  async function mountCAD(force=false){
    if(!force&&(cadViewer||cadLoading))return;
    const version=++cadModelVersion,task=cadTasks[cadTaskIndex],model=cadResults(task)[cadModelIndex],folder=`assets/cad-bench/${task.id}/${model.id}`;cadLoading=true;
    cadViewer?.destroy();cadViewer=null;
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js');
    if(version!==cadModelVersion)return;
    cadViewer=mountOrbitViewer(document.querySelector('#cad-reference-viewer'),{
      geometryUrl:`${folder}/mesh.json`,poster:`${folder}/poster.png`,
      name:[0,1].map(i=>`${task.title[i]} · ${cadModelNames[model.id][i]}`),initialYaw:2.35,initialPitch:.5,initialZoom:.85
    },getLanguage());
    document.querySelector('#cad-reference-viewer').dataset.model=`${task.id}/${model.id}`;
    }catch{if(version===cadModelVersion)document.querySelector('#cad-reference-viewer').innerHTML=`<img class="orbit-fallback" src="${folder}/poster.png" alt="${task.title[0]} · ${model.name}">`;}finally{if(version===cadModelVersion)cadLoading=false;}
  }
  function renderCADSelection(){
    const task=cadTasks[cadTaskIndex],results=cadResults(task),model=results[cadModelIndex];
    document.querySelector('#cad-task-switch').innerHTML=`<span class="task-chips-label">${tr('Task','题目')}</span>`+cadTasks.map((item,index)=>`<button type="button" data-cad-task="${index}" aria-pressed="${index===cadTaskIndex}">${tr(...item.label)}</button>`).join('');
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
  const cycleCAD=direction=>{const count=cadResults(cadTasks[cadTaskIndex]).length;selectCAD(cadTaskIndex,(cadModelIndex+direction+count)%count);};
  document.querySelector('#cad-model-prev').addEventListener('click',()=>cycleCAD(-1));
  document.querySelector('#cad-model-next').addEventListener('click',()=>cycleCAD(1));
  renderCADSelection();
  async function mountPCB(force=false){
    if(!force&&(pcbViewer||pcbLoading))return;
    const version=++pcbModelVersion,task=pcbTasks[pcbTaskIndex],model=task.scores[pcbScoreIndex];pcbLoading=true;
    pcbViewer?.destroy();pcbViewer=null;
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js');
    if(version!==pcbModelVersion)return;
    pcbViewer=mountOrbitViewer(document.querySelector('#pcb-reference-viewer'),{
      geometryUrl:model.geometryUrl,poster:model.poster,
      name:[`${task.board[0]} · ${model.name}`,`${task.board[1]} · ${model.zhName}`],initialYaw:-.7,initialPitch:.58,initialZoom:.9
    },getLanguage());
    document.querySelector('#pcb-reference-viewer').dataset.model=`${task.id}/${model.name}`;
    }catch{if(version===pcbModelVersion)document.querySelector('#pcb-reference-viewer').innerHTML=`<img class="orbit-fallback" src="${model.poster}" alt="${task.board[0]} · ${model.name}">`;}finally{if(version===pcbModelVersion)pcbLoading=false;}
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
    const task=pcbTasks[pcbTaskIndex],pcbScores=task.scores,model=pcbScores[pcbScoreIndex];
    document.querySelector('#pcb-task-switch').innerHTML=`<span class="task-chips-label">${tr('Task','题目')}</span>`+pcbTasks.map((item,index)=>`<button type="button" data-pcb-task="${index}" aria-pressed="${index===pcbTaskIndex}">${tr(...item.label)}</button>`).join('');
    document.querySelector('#pcb-task-switch').setAttribute('aria-label',tr('PCB task','PCB 任务'));
    document.querySelector('#pcb-task-brief').textContent=tr(...task.brief);
    pcbScoreList.innerHTML=pcbScores.map((item,index)=>`<div class="comparison-score${index===pcbScoreIndex?' is-current':''}"><div><span>${tr(item.name,item.zhName)}</span><strong>${item.score.toFixed(2)}<span>/100</span></strong></div><div class="score-track"><span style="--score:${item.score}%"></span></div></div>`).join('');
    pcbPosition.textContent=`${pcbScoreIndex+1} / ${pcbScores.length}`;
    pcbPosition.setAttribute('aria-label',tr(model.name,model.zhName));
    const current=document.querySelector('#pcb-model-label');if(current)current.textContent=tr(model.name,model.zhName);
  }
  let pcbVisible=false,pcbHover=false,pcbLastAction=performance.now();
  const pcbPanel=document.querySelector('#benchmark-pcb');
  function cyclePCB(direction){const count=pcbTasks[pcbTaskIndex].scores.length;pcbScoreIndex=(pcbScoreIndex+direction+count)%count;pcbLastAction=performance.now();renderPCBScore();mountPCB(true);}
  document.querySelector('#pcb-task-switch').addEventListener('click',event=>{
    const button=event.target.closest('[data-pcb-task]');if(!button||Number(button.dataset.pcbTask)===pcbTaskIndex)return;
    pcbTaskIndex=Number(button.dataset.pcbTask);pcbScoreIndex=0;pcbLastAction=performance.now();renderPCBScore();mountPCB(true);
    document.querySelector(`[data-pcb-task="${pcbTaskIndex}"]`)?.focus();
  });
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
