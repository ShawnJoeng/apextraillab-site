import { submitInquiry, CONTACT_EMAIL } from './contact.js';
import { trainingExamples } from './training-data.js';
import { initBenchmarks } from './benchmarks.js';

let language='en';
try{language=localStorage.getItem('apextrail-language')==='zh'?'zh':'en';}catch{}
const tr=(en,zh)=>language==='zh'?zh:en;
const originals=new Map([...document.querySelectorAll('[data-zh]')].map(el=>[el,el.innerHTML]));
let selectedFilter='blender',selectedId='red-bull-ring',detailTab='task',trainingInView=false,trainingView='animation',trainingViewer=null,trainingViewerLoading=false,trainingGeneration=0;
const sampleList=document.querySelector('#sample-list'),media=document.querySelector('#sample-media');
const getSample=()=>trainingExamples.find(sample=>sample.id===selectedId);
function pauseVideo(){media.querySelector('video')?.pause();}
function destroyTrainingViewer(){trainingGeneration++;trainingViewer?.destroy?.();trainingViewer=null;trainingViewerLoading=false;}
async function mountTrainingModel(sample,container){
  if(!sample.geometryUrl||!container||trainingViewer||trainingViewerLoading)return;
  const generation=trainingGeneration;trainingViewerLoading=true;
  try{
    const {mountOrbitViewer}=await import('./orbit-viewer.js');
    if(generation!==trainingGeneration||getSample()!==sample||!container.isConnected)return;
    trainingViewer=mountOrbitViewer(container,{geometryUrl:sample.geometryUrl,poster:sample.poster,name:sample.name,initialYaw:sample.initialYaw??(sample.domain==='pcb'?-.7:-.65),initialPitch:sample.initialPitch??(sample.domain==='pcb'?.58:.5),initialZoom:sample.initialZoom??(sample.domain==='pcb'?.9:1)},language);
    await trainingViewer.ready;
  }catch{if(generation===trainingGeneration&&container.isConnected)container.innerHTML=`<img class="orbit-fallback" src="${sample.poster}" alt="${tr(...sample.name)}">`;}
  finally{if(generation===trainingGeneration)trainingViewerLoading=false;}
}
function syncTrainingPlayback(){
  const video=media.querySelector('video');if(!video)return;
  if(trainingView==='animation'&&trainingInView&&!document.hidden)video.play().catch(()=>{});else video.pause();
}
function renderDetail(){
  const sample=getSample(),panel=document.querySelector('#detail-panel');
  document.querySelectorAll('[data-detail]').forEach(tab=>{const active=tab.dataset.detail===detailTab;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
  panel.setAttribute('aria-labelledby',`tab-${detailTab}`);
  if(detailTab==='task'){
    panel.innerHTML=`<p>${tr(...sample.brief)}</p><div class="training-feature-tags">${sample.features.map(feature=>`<span>${tr(...feature)}</span>`).join('')}</div>`;
  }else{
    const items=sample.domain==='blender'?[
      ['Task & context','任务与上下文','Clear creative goals, constraints and native working environments.','清晰的创作目标、约束条件与原生工作环境。'],
      ['Build trajectories','完整构建轨迹','Step-by-step tool use, intermediate observations and refinements.','逐步工具操作、中间观察与迭代过程。'],
      ['Native artifacts','原生成果','Editable scenes, material and rig structures, plus rendered animation.','可编辑场景、材质与骨骼结构，以及渲染动画。']
    ]:[
      ['Engineering task','工程任务','The KVM routing task brings together board evidence and concrete design constraints.','以 KVM 布线样题连接版图信息与具体设计约束。'],
      ['Decision process','决策过程','Net analysis, routing order and the reasoning behind engineering actions.','覆盖网络分析、布线顺序与工程操作依据。'],
      ['Outcome checks','结果验证','Connectivity, routing completion and design-rule verification.','围绕连通性、布线完成度与设计规则开展验证。']
    ];
    panel.innerHTML=`<div class="training-included">${items.map(([en,zh,description,descriptionZh])=>`<div><b>${tr(en,zh)}</b><p>${tr(description,descriptionZh)}</p></div>`).join('')}</div>`;
  }
}
function renderSamples(rebuildMedia=true){
  const shown=trainingExamples.filter(sample=>sample.domain===selectedFilter);
  if(!shown.some(sample=>sample.id===selectedId)){selectedId=shown[0].id;rebuildMedia=true;}
  document.querySelectorAll('[data-filter]').forEach(button=>{const active=button.dataset.filter===selectedFilter;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
  const sample=getSample();
  sampleList.innerHTML=shown.map(item=>`<button type="button" class="sample-list-item ${item.id===selectedId?'active':''}" data-sample="${item.id}" aria-pressed="${item.id===selectedId}"><img src="${item.poster}" alt=""><span><b>${tr(...item.name)}</b></span></button>`).join('');
  if(rebuildMedia){
    pauseVideo();
    destroyTrainingViewer();trainingView='animation';
    if(sample.domain==='pcb'){
      trainingView='model';media.innerHTML='<div class="training-board-model" id="training-model-view"></div>';
      mountTrainingModel(sample,media.querySelector('#training-model-view'));
    }
    else{
      const switcher=sample.geometryUrl?`<div class="training-media-switch" role="group" aria-label="${tr('Training preview','训练数据预览')}"><button type="button" data-training-view="animation" aria-pressed="true">${tr('Animation','动画')}</button><button type="button" data-training-view="model" aria-pressed="false">${tr('3D model','3D 模型')}</button></div>`:'';
      const views=sample.geometryUrl?`<div class="training-media-view" id="training-animation-view"><video autoplay muted playsinline loop controls controlslist="nodownload" preload="metadata" poster="${sample.poster}" aria-label="${tr(...sample.name)}"><source src="${sample.media}" type="video/mp4"></video></div><div class="training-media-view" id="training-model-view" hidden></div>`:`<video autoplay muted playsinline loop controls controlslist="nodownload" preload="metadata" poster="${sample.poster}" aria-label="${tr(...sample.name)}"><source src="${sample.media}" type="video/mp4"></video>`;
      media.innerHTML=sample.geometryUrl?`${switcher}<div class="training-media-views">${views}</div>`:views;
      media.querySelector('video').muted=true;syncTrainingPlayback();
    }
  }
  media.querySelector('video')?.setAttribute('aria-label',tr(...sample.name));
  renderDetail();
}
media.addEventListener('click',event=>{const button=event.target.closest('[data-training-view]');if(!button)return;
  const sample=getSample();trainingView=button.dataset.trainingView;
  media.querySelectorAll('[data-training-view]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  const animation=media.querySelector('#training-animation-view'),model=media.querySelector('#training-model-view');
  if(animation)animation.hidden=trainingView!=='animation';if(model)model.hidden=trainingView!=='model';
  if(trainingView==='model')mountTrainingModel(sample,model);
  syncTrainingPlayback();
});
document.querySelector('.filters').addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(!button)return;selectedFilter=button.dataset.filter;renderSamples();});
sampleList.addEventListener('click',event=>{const button=event.target.closest('[data-sample]');if(!button)return;selectedId=button.dataset.sample;renderSamples();sampleList.querySelector(`[data-sample="${selectedId}"]`).focus({preventScroll:true});});
document.querySelectorAll('[data-domain]').forEach(link=>link.addEventListener('click',()=>{selectedFilter=link.dataset.domain;renderSamples();}));
document.querySelectorAll('[data-detail]').forEach(tab=>{
  tab.addEventListener('click',()=>{detailTab=tab.dataset.detail;renderDetail();});
  tab.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=[...document.querySelectorAll('[data-detail]')];const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs.find(item=>item!==tab);detailTab=next.dataset.detail;renderDetail();next.focus();});
});
new IntersectionObserver(([entry])=>{trainingInView=entry.isIntersecting;syncTrainingPlayback();},{threshold:.15}).observe(media);
document.addEventListener('visibilitychange',syncTrainingPlayback);

const mobileNav=document.querySelector('#mobile-nav'),menu=document.querySelector('.menu-toggle');
function closeMenu(){mobileNav.hidden=true;menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label',tr('Open navigation','打开导航'))}
menu.addEventListener('click',()=>{mobileNav.hidden=!mobileNav.hidden;menu.setAttribute('aria-expanded',String(!mobileNav.hidden));menu.setAttribute('aria-label',mobileNav.hidden?tr('Open navigation','打开导航'):tr('Close navigation','关闭导航'))});
mobileNav.addEventListener('click',event=>{if(event.target.closest('a,button'))closeMenu()});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu()});
matchMedia('(min-width: 651px)').addEventListener('change',event=>{if(event.matches)closeMenu()});

function applyLanguage(){
  document.documentElement.lang=language==='zh'?'zh-CN':'en';
  document.title=tr('ApexTrail Lab — The trail to AI’s next summit.','ApexTrail Lab — 通往智能的下一座高峰。');
  originals.forEach((original,el)=>{if(language==='zh')el.textContent=el.dataset.zh;else el.innerHTML=original});
  const button=document.querySelector('#language-toggle');
  button.innerHTML=language==='zh'?'中文 <span>/ EN</span>':'EN <span>/ 中文</span>';
  button.setAttribute('aria-label',tr('Switch to Chinese','切换到英文'));
  document.querySelector('#inquiry-email').placeholder=tr('you@organization.com','你的邮箱');
  document.querySelector('#inquiry-message').placeholder=tr('Tell us about your tasks, data needs, or research idea.','介绍你的任务、数据需求或研究想法。');
  updateInquiryStatus();
  renderSamples(false);
  trainingViewer?.setLanguage(language);
  const trainingViewButtons=media.querySelectorAll('[data-training-view]');
  if(trainingViewButtons.length===2){trainingViewButtons[0].textContent=tr('Animation','动画');trainingViewButtons[1].textContent=tr('3D model','3D 模型');}
  media.querySelector('.training-media-switch')?.setAttribute('aria-label',tr('Training preview','训练数据预览'));
  media.querySelector('.training-media-switch')?.setAttribute('aria-label',tr('Training preview','训练数据预览'));
  closeMenu();document.dispatchEvent(new Event('languagechange'));
}
document.querySelector('#language-toggle').addEventListener('click',()=>{language=language==='en'?'zh':'en';try{localStorage.setItem('apextrail-language',language)}catch{}applyLanguage()});

const inquiryForm=document.querySelector('#contact-form');
let inquiryState='idle';
function updateInquiryStatus(){
  const status=document.querySelector('#inquiry-status'),submit=inquiryForm.querySelector('[type=submit]');
  const states={
    sending:['Sending your inquiry…','正在发送合作需求…'],
    submitted:['Thank you. Your inquiry has been submitted.','感谢联系，合作需求已提交。'],
    activation:['Your inquiry is pending the receiving mailbox’s verification. You can also email us directly.','合作需求待收件邮箱完成验证后处理，也可以直接发送邮件。'],
    invalid:['Please enter a valid email and your collaboration needs.','请填写有效邮箱与合作需求。'],
    error:['Submission could not be confirmed. Your message is still here; please try again or email us directly.','暂时无法确认提交结果，已保留填写内容。请稍后重试或直接发送邮件。'],
    timeout:['The request timed out. Submission is unconfirmed; please check before sending again, or email us directly.','请求超时，尚未确认提交结果。请确认后重试，或直接发送邮件。']
  };
  status.hidden=inquiryState==='idle';status.dataset.state=inquiryState;
  if(states[inquiryState])status.textContent=tr(...states[inquiryState]);
  const sending=inquiryState==='sending';submit.disabled=sending;inquiryForm.setAttribute('aria-busy',String(sending));
  inquiryForm.querySelectorAll('input:not([type="hidden"]),textarea').forEach(field=>field.disabled=sending);
  document.querySelector('#inquiry-submit-label').textContent=sending?tr('Sending…','发送中…'):tr('Send inquiry','发送合作需求');
  document.querySelector('#inquiry-email-fallback').hidden=!['activation','error','timeout'].includes(inquiryState);
}
document.addEventListener('click',event=>{
  if(!event.target.closest('[data-contact]'))return;
  event.preventDefault();
  closeMenu();pauseVideo();document.querySelector('#contact').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  document.querySelector('#inquiry-email').focus({preventScroll:true});
});
inquiryForm.addEventListener('input',()=>{document.querySelector('#inquiry-message').setCustomValidity('')});
inquiryForm.addEventListener('submit',async event=>{
  event.preventDefault();if(inquiryState==='sending')return;
  const data=new FormData(inquiryForm),email=String(data.get('email')).trim(),message=String(data.get('message')).trim();
  if(!message){const field=document.querySelector('#inquiry-message');field.setCustomValidity(tr('Please describe your collaboration needs.','请填写合作需求。'));field.reportValidity();return;}
  if(!inquiryForm.reportValidity())return;
  document.querySelector('#inquiry-email-fallback').href=`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('ApexTrail Lab — Collaboration inquiry')}&body=${encodeURIComponent(`Email: ${email}\n\n${message}`)}`;
  inquiryState='sending';updateInquiryStatus();
  const result=await submitInquiry({email,message,honey:String(data.get('_honey')||'')});
  inquiryState=result.status;updateInquiryStatus();
  if(inquiryState==='submitted')inquiryForm.reset();
});

const progress=document.querySelector('.scroll-progress');
let scrollPending=false;
function updateProgress(){const h=document.documentElement.scrollHeight-innerHeight;progress.style.width=`${h>0?scrollY/h*100:0}%`;scrollPending=false}
addEventListener('scroll',()=>{if(!scrollPending){requestAnimationFrame(updateProgress);scrollPending=true}},{passive:true});
addEventListener('resize',updateProgress);
// Content and its controls are ready before any optional animation is loaded.
renderSamples();
applyLanguage();
initBenchmarks(()=>language);
updateProgress();
document.documentElement.dataset.caseUi='ready';

if('IntersectionObserver' in window){
  const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const target=entry.target;
    target.classList.add('is-visible');revealObserver.unobserve(target);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.documentElement.dataset.backgroundMotion!=='paused'){
      target.animate?.([{transform:'translate3d(0,18px,0)'},{transform:'none'}],{duration:650,easing:'cubic-bezier(.2,.65,.2,1)'});
    }
  }),{threshold:0,rootMargin:'0px 0px 30px 0px'});
  // Case viewers stay visible and stationary; only editorial sections animate.
  document.querySelectorAll('.section-heading,.domain-grid,.training-layout,.manifesto,.about-bottom').forEach(el=>revealObserver.observe(el));
  const navObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting)document.querySelectorAll('.desktop-nav a').forEach(link=>link.classList.toggle('is-current',link.hash===`#${entry.target.id}`));
  }),{rootMargin:'-15% 0px -60% 0px'});
  document.querySelectorAll('main > section[id]').forEach(section=>navObserver.observe(section));
}

async function startDecoration(name,load){
  try{await load();document.documentElement.dataset[name]='ready';}
  catch(error){document.documentElement.dataset[name]='unavailable';console.warn(`ApexTrail ${name}:`,error);}
}
void startDecoration('scrollEffect',async()=>{const {initScrollJourney}=await import('./scroll-journey.js');initScrollJourney();});

