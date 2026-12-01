// Blender bench tasks with their V3.1.8 rewards (×100); each task designates one
// delivery as its Reference. Results are listed best first. view is the
// delivered camera's [yaw, pitch]. The nebula is pure volume shading, so its
// preview is a cloud of glowing samples taken from the shader rather than a mesh.
const blenderTasks=[
  {id:'gorilla',mesh:true,label:['Gorilla physics','大猩猩物理'],title:['Pink gorilla physics playground','粉色大猩猩物理游乐场'],type:['Physics simulation · rigging','物理仿真 · 骨骼绑定'],
    brief:['Build a rigged, stylised pink gorilla and a rigid-body playground of its copies: it knuckle-walks in, roars and pushes one copy into the others, which tumble and settle.','搭建带完整骨骼的风格化粉色大猩猩与多只复制体的刚体游乐场：主角指关节着地走入、咆哮，把一只复制体推向其他个体，翻滚碰撞后静止。'],
    deliverable:['Rigged .blend with physics controls and .mp4','含骨骼与物理参数的 .blend 和 .mp4'],
    results:[{id:'reference',score:78.98,view:[2.93241,.3161]},{id:'deepseek',name:'DeepSeek V4.1 Flash',score:51.39,view:[3.04736,.26825]},{id:'opus',name:'Opus 5.5',score:46.55,view:[1.28902,.18543]},{id:'kimi',name:'Kimi K3',score:44.72,view:[3.13132,.34019]}]},
  {id:'snack',mesh:true,label:['Snack packaging','零食包装'],title:['Snack packages push and pile','零食包装推挤堆叠'],type:['Physics simulation · file organisation','物理仿真 · 文件组织'],
    brief:['Model chip bags, wafer bars, croissant wrappers, sandwich packs and a noodle tray, then push the stack so bags deform slightly while cartons stay rigid, keeping a reset collection.','建模薯片袋、威化、可颂包装、三明治盒与面碗五类包装，推动包装堆滑动翻倒：软袋轻微形变、纸盒保持刚性，并保留可重置的初始集合。'],
    deliverable:['.blend with packages, physics and reset, and .mp4','含包装、物理与重置集合的 .blend 和 .mp4'],
    results:[{id:'reference',score:83.19,view:[2.7844,.3728]},{id:'gpt',name:'GPT-6.2 Sol SC',score:71.34,view:[2.81062,.79334]},{id:'deepseek',name:'DeepSeek V4.1 Flash',score:64.34,view:[-2.79857,.27136]},{id:'glm',name:'GLM 5.3 Flash',score:54.77,view:[2.38119,.38036]}]},
  {id:'nebula',mesh:true,label:['Volumetric nebula','体积星云'],title:['Volumetric nebula filament drift','体积星云丝状漂移'],type:['Procedural materials','程序化材质'],
    brief:['Shape a nebula entirely in volume shading, with blue and crimson cores, dust lanes and a star field, expose its tuning controls and animate slow filament drift from a fixed view.','完全以体积着色构建星云：蓝色与绯红核心、暗尘带与星场，暴露可调参数，并在固定视角下呈现缓慢的丝状漂移。'],
    deliverable:['.blend with volume controls and .mp4','含体积参数控制的 .blend 和 .mp4'],
    results:[{id:'reference',score:85.02,view:[3.14159,.14]},{id:'deepseek',name:'DeepSeek V4.1 Flash',score:81.56,view:[3.14159,.14]},{id:'gpt',name:'GPT-6.2 Astra SC',score:77.80,view:[3.14159,1.05]},{id:'hy4',name:'HY4',score:59.21,view:[3.14159,1.05]}]}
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
    scores:{reference:100,deepseek:58.55,gpt:28.62,opus:26.23}}
];
// After a model has drawn, the rest of its carousel and the first result of the
// other tasks load quietly in the background, so the next switch is immediate.
const upcoming=(urls,index)=>urls.map((_,i)=>urls[(index+i)%urls.length]).slice(1);
async function prefetch(urls){try{const {prefetchGeometry}=await import('./orbit-viewer.js?v=20261202-fast');prefetchGeometry(urls);}catch{}}
const cadModelNames={reference:['Reference','参考解'],opus:['Opus 5.5','Opus 5.5'],gpt:['GPT-6 Astra','GPT-6 Astra'],deepseek:['DeepSeek V4.1 Flash','DeepSeek V4.1 Flash']};
export function initBenchmarks(getLanguage){
  const tr=(en,zh)=>getLanguage()==='zh'?zh:en;
  const video=document.querySelector('#blender-video');
  let selected='pcb',blenderView='animation',inView=false,cadViewer=null,blenderViewer=null,pcbViewer=null,cadLoading=false,blenderLoading=false,pcbLoading=false,pcbTaskIndex=0,pcbScoreIndex=0,pcbModelVersion=0,blenderTaskIndex=0,blenderModelIndex=0,blenderModelVersion=0,cadTaskIndex=0,cadModelIndex=0,cadModelVersion=0;
  function syncVideo(){
    const play=selected==='blender'&&blenderView==='animation'&&inView&&!document.hidden;
    video.muted=true;video.autoplay=play;
    if(play)video.play().catch(()=>{});else video.pause();
  }
  // Results are listed best first; the carousel walks the same order.
  const cadResults=task=>Object.entries(task.scores).map(([id,score])=>({id,score,name:tr(...cadModelNames[id])})).sort((a,b)=>b.score-a.score);
  async function mountCAD(force=false){
    if(!force&&(cadViewer||cadLoading))return;
    const version=++cadModelVersion,task=cadTasks[cadTaskIndex],model=cadResults(task)[cadModelIndex],folder=`assets/cad-bench/${task.id}/${model.id}`;cadLoading=true;
    cadViewer?.destroy();cadViewer=null;
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js?v=20261202-fast');
    if(version!==cadModelVersion)return;
    cadViewer=mountOrbitViewer(document.querySelector('#cad-reference-viewer'),{
      geometryUrl:`${folder}/mesh.json`,poster:`${folder}/poster.png`,
      name:[0,1].map(i=>`${task.title[i]} · ${cadModelNames[model.id][i]}`),initialYaw:2.35,initialPitch:.5,initialZoom:.85
    },getLanguage());
    const cadUrl=(item,result)=>`assets/cad-bench/${item.id}/${result.id}/mesh.json`;
    cadViewer.ready.then(()=>{if(version===cadModelVersion)prefetch([...upcoming(cadResults(task).map(result=>cadUrl(task,result)),cadModelIndex),...cadTasks.filter(item=>item!==task).map(item=>cadUrl(item,cadResults(item)[0]))]);});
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
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js?v=20261202-fast');
    if(version!==pcbModelVersion)return;
    pcbViewer=mountOrbitViewer(document.querySelector('#pcb-reference-viewer'),{
      geometryUrl:model.geometryUrl,poster:model.poster,
      name:[`${task.board[0]} · ${model.name}`,`${task.board[1]} · ${model.zhName}`],initialYaw:-.7,initialPitch:.58,initialZoom:.9
    },getLanguage());
    pcbViewer.ready.then(()=>{if(version===pcbModelVersion)prefetch([...upcoming(task.scores.map(item=>item.geometryUrl),pcbScoreIndex),...pcbTasks.filter(item=>item!==task).map(item=>item.scores[0].geometryUrl)]);});
    document.querySelector('#pcb-reference-viewer').dataset.model=`${task.id}/${model.name}`;
    }catch{if(version===pcbModelVersion)document.querySelector('#pcb-reference-viewer').innerHTML=`<img class="orbit-fallback" src="${model.poster}" alt="${task.board[0]} · ${model.name}">`;}finally{if(version===pcbModelVersion)pcbLoading=false;}
  }
  const blenderName=(model,i)=>model.id==='reference'?['Reference','参考解'][i]:model.name;
  const blenderFolder=(task,model)=>`assets/blender-bench/${task.id}/${model.id}`;
  async function mountBlender(){
    const task=blenderTasks[blenderTaskIndex];
    if(!task.mesh||blenderViewer||blenderLoading)return;blenderLoading=true;
    const version=++blenderModelVersion,model=task.results[blenderModelIndex],folder=blenderFolder(task,model);
    try{const {mountOrbitViewer}=await import('./orbit-viewer.js?v=20261202-fast');
    if(version!==blenderModelVersion)return;
    blenderViewer=mountOrbitViewer(document.querySelector('#blender-model-viewer'),{
      geometryUrl:`${folder}/mesh.json`,poster:`${folder}/poster.jpg`,
      name:[0,1].map(i=>`${task.title[i]} · ${blenderName(model,i)}`),initialYaw:model.view[0],initialPitch:model.view[1]
    },getLanguage());
    blenderViewer.ready.then(()=>{if(version===blenderModelVersion)prefetch([...upcoming(task.results.map(result=>`${blenderFolder(task,result)}/mesh.json`),blenderModelIndex),...blenderTasks.filter(item=>item!==task&&item.mesh).map(item=>`${blenderFolder(item,item.results[0])}/mesh.json`)]);});
    document.querySelector('#blender-model-viewer').dataset.model=`${task.id}/${model.id}`;
    }catch{if(version===blenderModelVersion)document.querySelector('#blender-model-viewer').innerHTML=`<img class="orbit-fallback" src="${folder}/poster.jpg" alt="${task.title[0]} · ${blenderName(model,0)}">`;}finally{if(version===blenderModelVersion)blenderLoading=false;}
  }
  function renderBlenderSelection(){
    const task=blenderTasks[blenderTaskIndex],model=task.results[blenderModelIndex],lang=getLanguage()==='zh'?1:0;
    document.querySelector('#blender-task-switch').innerHTML=`<span class="task-chips-label">${tr('Task','题目')}</span>`+blenderTasks.map((item,index)=>`<button type="button" data-blender-task="${index}" aria-pressed="${index===blenderTaskIndex}">${tr(...item.label)}</button>`).join('');
    document.querySelector('#blender-task-switch').setAttribute('aria-label',tr('Blender task','Blender 任务'));
    document.querySelector('#blender-task-title').textContent=tr(...task.title);
    document.querySelector('#blender-task-brief').textContent=tr(...task.brief);
    for(const key of ['type','deliverable'])document.querySelector(`#blender-task-${key}`).textContent=tr(...task[key]);
    document.querySelector('#blender-model-label').textContent=blenderName(model,lang);
    const position=document.querySelector('#blender-model-position');position.textContent=`${blenderModelIndex+1} / ${task.results.length}`;position.setAttribute('aria-label',blenderName(model,lang));
    document.querySelector('#blender-model-scores').innerHTML=task.results.map((item,index)=>`<div class="comparison-score${index===blenderModelIndex?' is-current':''}"><div><span>${blenderName(item,lang)}</span><strong>${item.score.toFixed(2)}<span>/100</span></strong></div><div class="score-track"><span style="--score:${item.score}%"></span></div></div>`).join('');
    const modelButton=document.querySelector('[data-blender-view="model"]');modelButton.disabled=!task.mesh;modelButton.title=task.mesh?'':tr('Volume-only scene: no mesh to orbit','纯体积场景，无可旋转网格');
    video.setAttribute('aria-label',`${tr(...task.title)} · ${blenderName(model,lang)}`);video.dataset.model=`${task.id}/${model.id}`;
  }
  function setBlenderView(view){
    blenderView=view;
    document.querySelectorAll('[data-blender-view]').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.blenderView===view)));
    document.querySelector('#blender-animation-view').hidden=view!=='animation';
    document.querySelector('#blender-model-viewer').hidden=view!=='model';
    if(view==='model')mountBlender();syncVideo();
  }
  function selectBlender(taskIndex,modelIndex){
    blenderTaskIndex=taskIndex;blenderModelIndex=modelIndex;
    blenderModelVersion++;blenderViewer?.destroy();blenderViewer=null;blenderLoading=false;
    const task=blenderTasks[taskIndex],folder=blenderFolder(task,task.results[modelIndex]);
    video.pause();video.poster=`${folder}/poster.jpg`;video.querySelector('source').src=`${folder}/preview.mp4`;video.load();
    renderBlenderSelection();
    setBlenderView(task.mesh?blenderView:'animation');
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
    if(selected==='blender'&&blenderView==='model')mountBlender();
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
  document.querySelectorAll('[data-blender-view]').forEach(button=>button.addEventListener('click',()=>setBlenderView(button.dataset.blenderView)));
  document.querySelector('#blender-task-switch').addEventListener('click',event=>{
    const button=event.target.closest('[data-blender-task]');if(!button||Number(button.dataset.blenderTask)===blenderTaskIndex)return;
    selectBlender(Number(button.dataset.blenderTask),0);document.querySelector(`[data-blender-task="${blenderTaskIndex}"]`)?.focus();
  });
  const cycleBlender=direction=>{const count=blenderTasks[blenderTaskIndex].results.length;selectBlender(blenderTaskIndex,(blenderModelIndex+direction+count)%count);};
  document.querySelector('#blender-model-prev').addEventListener('click',()=>cycleBlender(-1));
  document.querySelector('#blender-model-next').addEventListener('click',()=>cycleBlender(1));
  renderBlenderSelection();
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
    cadViewer?.setLanguage(getLanguage());blenderViewer?.setLanguage(getLanguage());pcbViewer?.setLanguage(getLanguage());renderPCBScore();renderBlenderSelection();renderCADSelection();
  });
  syncVideo();
}
