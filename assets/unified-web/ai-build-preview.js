(() => {
 const demo=document.querySelector('[data-build-preview]');
 if(!demo)return;
 const get=name=>demo.querySelector('[data-build-'+name+']');
 const typed=get('typed'),label=get('prompt-label'),composer=get('prompt'),stage=get('stage'),finished=get('ready'),step=get('step'),file=get('file'),terminal=get('terminal'),editor=get('editor'),code=get('code'),open=get('open'),panel=get('sample'),frame=get('frame'),status=get('status'),replay=get('replay');
 const prompt=["Build a website for APEX Cyber Cup 2026.", "Use soft glass, a phosphor-green accent and a crisp day and night palette.", "Put a live countdown next to the prize pool.", "Show the quarterfinals, semifinals and final.", "Add a form for team name and region.", "Validate the form and confirm without sending data.", "Add a searchable match schedule and a filterable team directory. Keep both readable on phones.", "Split the project into HTML, CSS and JavaScript.", "Open the finished website right here."].join('\n');
 const fixedPublic=demo.hasAttribute("data-fixed-public-sample");
 const fixedFrameRoute="/assets/demos/apex-cyber-cup/index.html";
 const liveFrame=()=>fixedPublic?frame.getAttribute("src")===fixedFrameRoute:frame.hasAttribute("srcdoc");
 const auto=demo.hasAttribute('data-build-autoplay');
 const review=get('review'),reviewText=get('review-text');
 if(reviewText)reviewText.textContent=prompt;
 const initial=JSON.parse(get('bundle').textContent);
 const sources={...initial};
 const guided=demo.hasAttribute('data-guided-demo');
 const send=get('send'),copy=get('copy'),copyFallback=get('copy-fallback'),cursor=get('cursor'),pause=get('pause');
 let toggleBuildPause=null;
 let cursorAnimation=null;
 let prepared=null,showTour=false;
 const progressLabel=get('line-progress');
 const sourcePanel=get('source-panel'),sourceSelect=get('source-select'),sourceText=get('source-text'),edit=get('edit'),run=get('run');
 const allowedTags=new Set('MAIN HEADER FOOTER SECTION ARTICLE NAV DIV SPAN SMALL H1 H2 H3 P STRONG B I EM A OL UL LI FORM LABEL INPUT SELECT OPTION BUTTON OUTPUT BR HR TIME DETAILS SUMMARY'.split(' '));
 const allowedAttributes=new Set('id class name value maxlength required type role aria-label aria-labelledby aria-hidden hidden datetime placeholder'.split(' '));
 function safeMarkup(source){
  const template=document.createElement('template');
  template.innerHTML=source;
  for(const node of [...template.content.querySelectorAll('*')]){
   if(node.namespaceURI!=='http://www.w3.org/1999/xhtml'||!allowedTags.has(node.tagName)){
    node.remove();continue;
   }
   for(const attr of [...node.attributes]){
    const localLink=node.tagName==='A'&&attr.name==='href'&&/^#[a-z][\w-]*$/i.test(attr.value);
    const clock=/^data-(days|hours|min|sec)$/.test(attr.name);
    if(!allowedAttributes.has(attr.name)&&!localLink&&!clock)node.removeAttribute(attr.name);
   }
   if(node.tagName==='INPUT'&&!['','text','search'].includes(node.getAttribute('type')??''))node.setAttribute('type','text');
  }
  return template.innerHTML;
 }
 const currentTone=()=>{
  const root=document.documentElement;
  return root.dataset.theme==='dark'||root.dataset.tone==='night'?'dark':'light';
 };
 new MutationObserver(()=>{
  if(!panel.hidden&&frame.contentWindow){
   frame.contentWindow.postMessage({type:'malguard-preview-tone',tone:currentTone()},'*');
  }
 }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-tone']});
 function previewSource(){
  const nonce=[...crypto.getRandomValues(new Uint8Array(16))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  const policy="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'";
  const css=sources['style.css'].replace(/<\/style/gi,'');
  const js=initial['app.js'].replace(/<\/script/gi,'<\\/script');
  const segments=[
   {name:'HTML',step:'Layout and document',duration:4900,
    text:[
     '<!doctype html>',
     '<html lang="en" data-demo-tone="'+currentTone()+'">',
     '<head>',
     '<meta charset="utf-8">',
     '<meta name="viewport" content="width=device-width, initial-scale=1">',
     '<meta http-equiv="Content-Security-Policy" content="'+policy+'">',
     '<title>APEX Cyber Cup sample</title>',
     '</head>',
     '<body>',
     safeMarkup(sources['index.html'])
    ].join('\n')},
   {name:'CSS',step:'Styling',duration:5400,text:'<style>\n'+css.trimEnd()+'\n</style>'},
   {name:'JavaScript',step:'Interactions',duration:4700,text:'<script nonce="'+nonce+'">\n'+js.trimEnd()+'\n</script>\n</body>\n</html>'}
  ];
  let count=0;
  for(const entry of segments){
   entry.lines=entry.text.split('\n');
   entry.start=count;
   count+=entry.lines.length;
  }
  return {segments,html:segments.map(entry=>entry.text).join('\n')};

 }
 function syncSource(){
  const file=sourceSelect.value;
  sourceText.value=sources[file];
  sourceText.readOnly=file==='app.js';
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const followViewport=demo.dataset.buildAutoplay==='viewport';
 const phoneBody=demo.closest('[data-phone-showcase]') && demo.querySelector('.mg-build-body');
 function sizePrompt(){
  if(!phoneBody)return;
  const line=Number.parseFloat(getComputedStyle(typed).lineHeight)||20;
  const range=document.createRange();
  range.selectNodeContents(typed);
  const fragments=range.getClientRects();
  const first=fragments[0],last=fragments[fragments.length-1];
  const visibleRows=first&&last?1+Math.round((last.top-first.top)/line):1;
  const maxRows=Math.max(1,Math.floor((phoneBody.clientHeight-158)/line));
  const rows=String(Math.min(Math.max(1,visibleRows),maxRows));
  if(typed.style.getPropertyValue('--mg-prompt-rows')!==rows)typed.style.setProperty('--mg-prompt-rows',rows);
 }
 function sizeCode(total){
  if(!phoneBody)return;
  const view=code.parentElement, style=getComputedStyle(view);
  const line=Number.parseFloat(style.lineHeight)||18;
  const pad=(Number.parseFloat(style.paddingTop)||0)+(Number.parseFloat(style.paddingBottom)||0);
  const cap=Math.min(275,Math.max(60,phoneBody.clientHeight-144));
  // Many source lines arrive per tick. Expand in readable groups, not a single jump.
  const height=Math.round(Math.min(cap,(2+Math.floor(total/29))*line+pad));
  const value=height+'px';
  if(view.style.getPropertyValue('--mg-code-height')!==value)view.style.setProperty('--mg-code-height',value);
 }
 if(phoneBody&&typeof ResizeObserver==='function'){
  new ResizeObserver(()=>{
   if(['typing','submitted'].includes(demo.dataset.phase))sizePrompt();
   if(demo.dataset.phase==='building')sizeCode(Number(demo.dataset.linesShown||0));
  }).observe(demo);
 }

 let timer=0,job=null,started=false,stopWatching=()=>{};
 let offscreen=followViewport,manualPause=false,stoppedAt=offscreen?performance.now():null,pausedTime=0;
 const now=()=>(stoppedAt??performance.now())-pausedTime;
 function cancelTick(){
  clearTimeout(timer);
  timer=0;
  job=null;
 }
 function armTick(){
  if(!job||stoppedAt!==null)return;
  timer=setTimeout(()=>{
   timer=0;
   const pending=job;
   job=null;
   pending?.task();
  },Math.max(0,job.due-now()));
 }
 function tick(task,delay){
  cancelTick();
  job={task,due:now()+delay};
  armTick();
 }
 function syncPlayback(){
  const blocked=offscreen||manualPause;
  if(blocked&&stoppedAt===null){
   stoppedAt=performance.now();
   clearTimeout(timer);
   timer=0;
   cursorAnimation?.pause();
  }else if(!blocked&&stoppedAt!==null){
   pausedTime+=performance.now()-stoppedAt;
   stoppedAt=null;
   cursorAnimation?.play();
   armTick();
  }
  demo.toggleAttribute('data-build-offscreen',offscreen);
 }
 function reportTourVisibility(){
  if(!panel.hidden&&liveFrame()&&frame.contentWindow){
   frame.contentWindow.postMessage({type:'malguard-demo-tour-visibility',paused:offscreen},'*');
  }
 }
 function stopCursor(){
  cursorAnimation?.cancel();
  cursorAnimation=null;
  if(cursor)cursor.hidden=true;
 }
 function guidedPress(control,delay){
  tick(()=>{
   if(!control||control.disabled)return;
   if(!cursor||typeof cursor.animate!=='function'){
    control.click();
    return;
   }
   const origin=demo.getBoundingClientRect();
   const target=control.getBoundingClientRect();
   const x=target.left-origin.left+target.width/2;
   const y=target.top-origin.top+target.height/2;
   const sx=Math.max(2,origin.width-31);
   const sy=Math.max(2,origin.height-39);
   cursor.hidden=false;
   cursorAnimation=cursor.animate([
    {transform:'translate('+sx+'px,'+sy+'px)',opacity:0,offset:0},
    {transform:'translate('+(sx-10)+'px,'+(sy-18)+'px)',opacity:1,offset:.12},
    {transform:'translate('+x+'px,'+y+'px)',opacity:1,offset:.86},
    {transform:'translate('+x+'px,'+y+'px) scale(.9)',opacity:1,offset:1}
   ],{duration:760,easing:'cubic-bezier(.27,.58,.34,1)',fill:'forwards'});
   tick(()=>{
    control.classList.add('is-demo-press');
    tick(()=>{
     control.classList.remove('is-demo-press');
     stopCursor();
     control.click();
    },180);
   },760);
  },delay);
 }

 frame.addEventListener('load',()=>{
  if(!panel.hidden&&liveFrame()&&frame.contentWindow){
   frame.contentWindow.postMessage({type:'malguard-preview-tone',tone:currentTone()},'*');
  }
  if(!panel.hidden&&showTour&&liveFrame()&&frame.contentWindow){
   showTour=false;
   frame.contentWindow.postMessage({type:'malguard-demo-tour',paused:offscreen},'*');
  }
 });
 window.addEventListener('message',event=>{
  if(event.source===frame.contentWindow&&!panel.hidden&&event.data?.type==='malguard-demo-tour-complete'){
   status.textContent='Preview checked · sample form passed';
   demo.dataset.tourComplete='true';
  }
 });
 function togglePreview(show,tour=false){
  if(show){
   prepared??=previewSource();
   showTour=tour;
   if(fixedPublic)frame.setAttribute("src",fixedFrameRoute);
   else frame.srcdoc=prepared.html;

  }else{
   showTour=false;
   if(fixedPublic)frame.removeAttribute("src");
  }
  delete demo.dataset.tourComplete;
  if(copy)copy.hidden=!show;
  panel.hidden=!show;
  open.setAttribute('aria-expanded',String(show));
  demo.dataset.phase=show?'open':'ready';
  status.textContent=show?'Preview running locally':'Sample preview ready';
 }
 function ready(){
  cancelTick();
  stopCursor();
  hidePause();
  typed.textContent=prompt;
  label.textContent='You';
  composer.hidden=true;
  stage.hidden=false;
  editor.hidden=true;
  finished.hidden=false;
  replay.disabled=false;edit.hidden=fixedPublic;
  if(review)review.hidden=false;
  if(guided&&!reduced.matches){
   togglePreview(false);
   if(auto)guidedPress(open,420);
  }else togglePreview(auto);
 }
 function hidePause(){
  toggleBuildPause=null;
  manualPause=false;
  syncPlayback();
  if(pause){
   pause.hidden=true;
   pause.textContent='Pause';
   pause.setAttribute('aria-pressed','false');
  }
 }
 function build(){
  cancelTick();
  stopCursor();
  send?.classList.remove('is-demo-press');
  if(send)send.disabled=true;
  const files=(prepared=previewSource()).segments;
  demo.dataset.phase='building';
  label.textContent='You';
  status.textContent='Writing sample website code';
  composer.hidden=true;
  stage.hidden=false;
  editor.hidden=false;
  let active=0,visible=0,total=0,fileStart=now();
  if(pause)pause.hidden=false;
  toggleBuildPause=()=>{
   if(demo.dataset.phase!=='building')return;
   manualPause=!manualPause;
   pause.textContent=manualPause?'Resume':'Pause';
   pause.setAttribute('aria-pressed',String(manualPause));
   status.textContent=manualPause?'Code paused':'Writing sample website code';
   syncPlayback();
  };
  demo.dataset.linesShown="0";
  sizeCode(0);
  function select(index){
   active=index;visible=0;code.textContent='';code.parentElement.scrollTop=0;
   const current=files[index];
   file.textContent=current.name;
   step.textContent=current.step;
   if(progressLabel)progressLabel.textContent='';
   demo.querySelectorAll('[data-build-tab]').forEach(tab=>tab.classList.toggle('is-current',tab.dataset.buildTab===current.name));
   terminal.textContent=['Scaffolded sample files','HTML ready · applying styles','Clock and sample form ready'][index];
  }
  select(0);
  function write(){
   const current=files[active],elapsed=now()-fileStart;
   const lines=current.lines;
   const progress=Math.min(1,elapsed/(current.duration-560));
   const count=Math.min(lines.length,Math.max(1,Math.ceil(progress*lines.length)));
   const added=count-visible;
   const batch=document.createDocumentFragment();
   for(;visible<count;visible++){
    const line=document.createElement('span');
    line.className='mg-build-line';
    const raw=lines[visible];
    line.dataset.number=String(current.start+visible+1);
    const parts=raw.split(/(<!--[\s\S]*?-->|\/\/.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|<\/?[a-z][\w-]*|\b(?:const|let|function|return|if|forEach|new)\b|\b\d+(?:\.\d+)?(?:px|rem|fr|vw)?\b|[\w-]+(?=[:=]))/gi);
    for(const [index,word] of parts.entries()){
     if(!word)continue;
     const token=document.createElement('span');
     if(index%2===1){
      if(word.startsWith('//')||word.startsWith('<!--'))token.className='mg-build-comment';
      else if(word.startsWith('"')||word.startsWith("'"))token.className='mg-build-string';
      else if(word.startsWith('<'))token.className='mg-build-tag';
      else if(/^\d/.test(word))token.className='mg-build-number';
      else token.className='mg-build-key';
     }
     token.textContent=word;
     line.append(token);
    }
    batch.append(line);
   }
   if(added>0){
    code.append(batch);
    total+=added;
    demo.dataset.linesShown=String(total);
    sizeCode(total);
    if(progressLabel)progressLabel.textContent=count+'/'+lines.length+' lines';
    const viewport=code.parentElement;
    const edge=viewport.getBoundingClientRect().top-viewport.scrollTop;
    const pad=Number.parseFloat(getComputedStyle(viewport).paddingTop)||0;
    const last=code.lastElementChild.getBoundingClientRect();
    const needed=last.bottom-edge-viewport.clientHeight+pad;
    if(needed<=0){viewport.scrollTop=0;}
    else{
     const next=[...code.children].find(line=>line.getBoundingClientRect().top-edge-pad>=needed);
     if(next)viewport.scrollTop=Math.round(Math.max(0,next.getBoundingClientRect().top-edge-pad));
    }
   }
   if(elapsed>=current.duration){
    if(active===files.length-1){ready();return;}
    fileStart+=current.duration;
    select(active+1);
    tick(write,0);
    return;
   }
   tick(write,Math.min(48,current.duration-elapsed));
  }
  write();
 }

 function play(){
  started=true;stopWatching();
  cancelTick();
  replay.hidden=false;replay.disabled=true;
  hidePause();
  stopCursor();
  frame.removeAttribute('srcdoc');
  frame.removeAttribute('src');
  prepared=null;showTour=false;
  delete demo.dataset.tourComplete;
  if(send){send.disabled=true;send.classList.remove('is-demo-press');}
  open.classList.remove('is-demo-press');
  if(copy)copy.hidden=true;
  if(copyFallback)copyFallback.hidden=true;
  if(review){review.hidden=true;review.open=false;}
  edit.hidden=true; sourcePanel.hidden=true; edit.setAttribute('aria-expanded','false');
  Object.assign(sources,initial); sourceSelect.value='index.html'; syncSource();
  panel.hidden=true;
  open.setAttribute('aria-expanded','false');
  finished.hidden=true;
  editor.hidden=true;
  stage.hidden=true;
  composer.hidden=false;
  code.textContent='';
  if(reduced.matches){ready();return;}
  demo.dataset.phase='typing';
  label.textContent=demo.closest('[data-ai-workspace]')?'Project brief':'Message MalGuard AI';
  typed.textContent='';
  sizePrompt();
  typed.scrollTop=0;
  status.textContent='Typing the sample prompt';
  let i=0,deadline=0;
  const start=now()+140;
  function type(){
   const elapsed=now()-start;
   while(i<prompt.length&&deadline<=elapsed){
    const char=prompt[i++];
    deadline+=char==='\n'?90:char===' '?27:20+(i%5)*3;
   }
   typed.textContent=prompt.slice(0,i);
   sizePrompt();
   if(followViewport&&typed.scrollHeight>typed.clientHeight)typed.scrollTop=typed.scrollHeight;
   if(i===prompt.length){
    demo.dataset.phase='submitted';
    status.textContent='Prompt complete';
    if(send){
     send.disabled=false;
     if(auto)guidedPress(send,660);
    }else tick(build,auto?1050:260);
    return;
   }
   tick(type,Math.max(1,deadline-elapsed));
  }
  tick(type,140);
 }
 send?.addEventListener('click',()=>{if(demo.dataset.phase==='submitted')build();});
 open.addEventListener('click',()=>{
  cancelTick();
  stopCursor();
  open.classList.remove('is-demo-press');
  togglePreview(panel.hidden,guided&&!reduced.matches);
 });
 copy?.addEventListener('click',async()=>{
  const html=fixedPublic?prepared?.html:frame.getAttribute('srcdoc');
  if(!html)return;
  try{
   await navigator.clipboard.writeText(html);
   status.textContent='Standalone sample HTML copied';
  }catch{
   copyFallback.value=html;
   copyFallback.hidden=false;
   copyFallback.focus();
   copyFallback.select();
   status.textContent='Select and copy the standalone sample HTML below';
  }
 });
 edit.addEventListener('click',()=>{
  const visible=sourcePanel.hidden;
  sourcePanel.hidden=!visible;
  edit.setAttribute('aria-expanded',String(visible));
  if(visible){syncSource();sourceSelect.focus();}
 });
 sourceSelect.addEventListener('change',syncSource);
 sourceText.addEventListener('input',()=>{
  if(!sourceText.readOnly)sources[sourceSelect.value]=sourceText.value;
 });
 run.addEventListener('click',()=>{prepared=previewSource();togglePreview(true);});
 pause?.addEventListener('click',()=>toggleBuildPause?.());
 replay.addEventListener('click',play);
 reduced.addEventListener?.('change',e=>{if(e.matches&&started&&['typing','submitted','building'].includes(demo.dataset.phase))ready();});
 const aura=demo.closest('[data-demo-aura]');
 if(aura&&!followViewport&&'IntersectionObserver' in window&&!reduced.matches){
  const auraObserver=new IntersectionObserver(entries=>{
   for(const entry of entries){
    aura.toggleAttribute('data-aura-in-view',entry.isIntersecting&&entry.intersectionRatio>=.22);
   }
  },{threshold:[0,.22]});
  auraObserver.observe(aura);
 }
 if(auto&&demo.dataset.buildAutoplay!=='viewport'){
  play();
 }else{
  const watch=demo.closest('.mg-app-preview-visual')||demo;
  const navbar=document.querySelector('[data-shared-header]');
  const mobileViewport=window.visualViewport;
  let settle=0,raf=0;
  function visibleEnough(starting=false){
   if(document.visibilityState!=='visible')return false;
   const box=watch.getBoundingClientRect();
   const top=mobileViewport?.offsetTop||0;
   const left=mobileViewport?.offsetLeft||0;
   const height=mobileViewport?.height||innerHeight;
   const width=mobileViewport?.width||innerWidth;
   const headerPosition=navbar?getComputedStyle(navbar).position:'';
   const headerBottom=(headerPosition==='sticky'||headerPosition==='fixed')?navbar.getBoundingClientRect().bottom:top;
   const visibleHeight=Math.max(0,Math.min(box.bottom,top+height)-Math.max(box.top,top,headerBottom));
   const visibleWidth=Math.max(0,Math.min(box.right,left+width)-Math.max(box.left,left));
   return box.width>0&&box.height>0&&(starting?visibleWidth>=box.width*.72&&visibleHeight>=Math.min(box.height*.66,height*.48):visibleWidth>0&&visibleHeight>0);
  }
  function check(){
   raf=0;
   const nextOffscreen=!visibleEnough();
   if(offscreen!==nextOffscreen){
    offscreen=nextOffscreen;
    syncPlayback();
    reportTourVisibility();
   }
   aura?.toggleAttribute('data-aura-in-view',!nextOffscreen&&!reduced.matches);
   if(started)return;
   if(!visibleEnough(true)){
    clearTimeout(settle);
    settle=0;
    return;
   }
   if(!settle){
    settle=setTimeout(()=>{
     settle=0;
     if(!started&&visibleEnough(true))play();
    },500);
   }
  }
  function queueCheck(){
   if(!raf)raf=requestAnimationFrame(check);
  }
  stopWatching=()=>{clearTimeout(settle);settle=0;};
  window.addEventListener('scroll',queueCheck,{passive:true});
  window.addEventListener('resize',queueCheck,{passive:true});
  mobileViewport?.addEventListener('resize',queueCheck,{passive:true});
  mobileViewport?.addEventListener('scroll',queueCheck,{passive:true});
  document.addEventListener('visibilitychange',check);
  if('IntersectionObserver' in window){
   new IntersectionObserver(queueCheck,{threshold:[0,.12,.3,.5,.66,.85,1]}).observe(watch);
  }
  queueCheck();
 }
})();
