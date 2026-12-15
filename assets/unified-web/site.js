(()=>{
const root=document.documentElement;
const syncTone=()=>{root.dataset.tone=root.dataset.theme==='dark'?'night':'day'};
syncTone();
new MutationObserver(syncTone).observe(root,{attributes:true,attributeFilter:['data-theme']});
root.dataset.experienceReady='true';
const menus=[...document.querySelectorAll('.navlinks details')];menus.forEach(m=>m.addEventListener('toggle',()=>{if(m.open)menus.forEach(o=>{if(o!==m)o.open=false})}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(m=>{if(m.open){m.open=false;m.querySelector('summary').focus()}})});
})();
(()=>{
const t=document.querySelector('.ticker'), b=t?.querySelector('[data-ticker-toggle]');
b?.addEventListener('click',()=>{const paused=t.dataset.paused!=='true';t.dataset.paused=String(paused);b.setAttribute('aria-pressed',String(paused));b.setAttribute('aria-label',paused?'Resume scrolling strip':'Pause scrolling strip');b.title=paused?'Tap to resume':'Tap to pause';});
})();

(()=>{
const panel=document.querySelector('#product-demo');
if(!panel)return;
// Keep the fixed report launcher from covering demo controls on small screens.
// The same Report a concern link stays available in site navigation.
if('IntersectionObserver' in window){
 const viewport=new IntersectionObserver(([entry])=>panel.toggleAttribute('data-demo-in-view',entry.isIntersecting),{threshold:.12});
 viewport.observe(panel);
}
const get=s=>panel.querySelector(s), all=s=>[...panel.querySelectorAll(s)];
const more=get('[data-demo-more]'), moreToggle=get('[data-demo-more-toggle]'), moreTools=get('#demo-more-tools');
const moreIsOpen=()=>moreToggle?.getAttribute('aria-expanded')==='true';
function setMore(open,restoreFocus=false){
 if(!moreToggle||!moreTools)return;
 moreToggle.setAttribute('aria-expanded',String(open));
 moreTools.hidden=!open;
 if(restoreFocus)moreToggle.focus({preventScroll:true});
}
const home=get('[data-demo-home]'), pane=get('[data-demo-pane]'), title=get('[data-demo-title]'), description=get('[data-demo-description]'), content=get('[data-demo-content]'), feedback=get('[data-demo-feedback]'), result=get('[data-result]'), status=get('[data-status]'), sample=get('[data-sample]'), scan=get('[data-scan]');
const linkResult=get('[data-link-result]'), linkChecks=get('[data-link-checks]'), checkScope=get('[data-check-scope]');
const samples={Link:'https://malguard.site',File:'sample-note.txt','AI Action':'Draft a reply without sending',Agent:'Proposed file read outside the preview'};
let mode='Link', view='home', runs=[], noticesSeen=false, lights=true, detail=true, runVersion=0;
const idleShield=get('[data-idle-shield]'), stage=get('[data-scan-stage]'), checksScroll=get('[data-check-scroll]'), expand=get('[data-check-expand]'), meter=get('[data-check-meter]');
const middle={Link:'Checking protocol and hostname',File:'Reading bytes and calculating fingerprint','AI Action':'Validating action and scope',Agent:'Checking scope and approvals'};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function updateMeter(){
 const maximum=checksScroll.scrollHeight-checksScroll.clientHeight;
 const fraction=maximum>0?checksScroll.scrollTop/maximum:0;
 meter.style.transform='translateX('+Math.round(230*fraction)+'%)';
}
function setExpanded(on){
 panel.dataset.checksExpanded=String(on);
 expand.setAttribute('aria-expanded',String(on));
 get('[data-check-expand-label]').textContent=on?'Hide checks':'View checks';
 if(!on)checksScroll.scrollTop=0;
 updateMeter();
}
function resetScanLayout(){
 panel.dataset.scanState='idle';
 delete panel.dataset.verdict;
 panel.style.removeProperty('--demo-held-height');
 stage.hidden=true;idleShield.hidden=false;linkResult.hidden=true;setExpanded(false);
}
checksScroll.addEventListener('scroll',updateMeter,{passive:true});
expand.addEventListener('click',()=>{
 const next=expand.getAttribute('aria-expanded')!=='true';
 setExpanded(next);
 if(studio&&next)checksScroll.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
});

function text(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function card(label,sub){return '<div class="demo-row"><strong>'+text(label)+'</strong><span>'+text(sub)+'</span></div>';}
const buttons=(label,action)=>'<button type="button" class="btn" data-demo-action="'+action+'">'+label+'</button>';
const studio=panel.hasAttribute('data-studio');
const compare=get('[data-compare]');
const explain=get('.a-explain');
function countReports(){
 const badge=get('[data-report-count]');
 if(badge){badge.hidden=!runs.length;badge.textContent=String(runs.length);}
}
function kind(next,address){
 mode=next;
 all('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));
 sample.value=address||samples[mode];
 const phoneSample=get('[data-phone-sample]');
 if(phoneSample)phoneSample.textContent=sample.value;
 runVersion++;scan.disabled=false;scan.textContent='Scan';
 if(compare)compare.disabled=false;
 resetScanLayout();
 result.textContent=mode+' demo ready';
 status.textContent='Simulation only. Nothing is sent or run.';
 if(studio){
  const button=get('[data-mode][aria-pressed=true]').dataset;
  panel.dataset.example=mode;
  result.textContent=button.heading;
  status.textContent=button.detail;
  scan.textContent=button.label;
  all('[data-object]').forEach(image=>{image.hidden=image.dataset.object!==mode;});
  if(mode==='Link'){
   const [protocol,host]=sample.value.split('://');
   const scheme=document.createElement('b');
   scheme.textContent=protocol;
   phoneSample.replaceChildren(scheme,'://'+host);
   panel.dataset.scheme=protocol;
  }else delete panel.dataset.scheme;
  compare.hidden=mode!=='Link';
  compare.textContent=sample.value.startsWith('http:')?'Try HTTPS':'Try HTTP';
  const nextTool=get('.a-next-tool');
  nextTool.hidden=false;nextTool.href=button.path;nextTool.textContent=button.tool;
  explain.hidden=true;
 }
}
function open(next,focus=true){
 if(moreIsOpen())setMore(false);
 view=next;
 if(studio){
  panel.dataset.view=view==='home'?'scan':view;
  moreToggle.classList.toggle('is-current',!['scan','reports'].includes(panel.dataset.view));
 }
 all('.demo-nav-btn').forEach(x=>x.setAttribute('aria-current',String(x.dataset.demoView===(panel.dataset.view||view))));
 all('.demo-tools button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.demoView===view)));
 home.hidden=!['home','scan'].includes(view);pane.hidden=!home.hidden;
 feedback.textContent='';
 if(pane.hidden){if(focus)result.focus();return;}
 let h='',sub='',markup='';
 if(view==='agents'){h='MalGuard for AI agents';sub='Policy simulation · In development';markup=card('Sample agent','Proposed action: read a local file')+card('Policy','Approval required before the action')+'<div class="demo-actions">'+buttons('Review sample','review-agent')+'</div>';}
 if(view==='intelligence'){h='Threat Intelligence';sub='Explore example findings. This is not a live feed.';markup=card('Suspicious link','Example: unusual destination')+card('Untrusted archive','Example: unexpected executable')+'<div class="demo-actions">'+buttons('Show link example','review-link')+'</div>';}
 if(view==='reports'){h='Reports';sub='Results from this demo session only.';markup=(runs.length?runs.map(r=>card(r[0],r[1])).join(''):card('No demo reports yet','Run a sample scan to see it here.'))+'<div class="demo-actions">'+buttons('Open scanner','scanner')+(runs.length?buttons('Clear reports','clear-reports'):'')+'</div>';}
 if(view==='settings'){h='Settings';sub='Changes apply only to this preview.';markup=card('Panel lighting',lights?'On':'Off')+card('Result details',detail?'On':'Off')+'<div class="demo-actions">'+buttons(lights?'Dim lighting':'Turn on lighting','lights')+buttons(detail?'Hide result detail':'Show result detail','detail')+buttons('Reset demo','reset')+'</div>';}
 if(view==='notifications'){h='Notifications';sub=noticesSeen?'You’re caught up.':'Sample notifications for this preview.';markup=noticesSeen?card('No unread notifications','Run a sample scan and check Reports for its result.'):card('Demo workspace ready','Select a sample to start.')+'<div class="demo-actions">'+buttons('Mark as read','read-notices')+'</div>';}
 if(view==='profile'){h='Demo profile';sub='You’re viewing a simulated workspace, not a signed-in account.';markup=card('Workspace','MalGuard Preview')+card('Account data','Nothing is collected or saved')+'<div class="demo-actions">'+buttons('Demo settings','settings')+'</div>';}
 title.textContent=h;description.textContent=sub;content.innerHTML=markup;
 if(focus)title.focus();
}
result.setAttribute('tabindex','-1');
if(more&&moreToggle){
 moreToggle.addEventListener('click',()=>setMore(!moreIsOpen()));
 more.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&moreIsOpen()){e.preventDefault();e.stopPropagation();setMore(false,true);}
 });
 const closeOutside=e=>{if(moreIsOpen()&&!more.contains(e.target))setMore(false);};
 document.addEventListener('pointerdown',closeOutside,true);
 document.addEventListener('click',closeOutside,true);
 const phone=matchMedia('(max-width:740px)');
 phone.addEventListener('change',()=>{if(!phone.matches)setMore(false);});
}
all('[data-demo-view]').forEach(b=>b.addEventListener('click',()=>open(b.dataset.demoView)));
all('[data-mode]').forEach(b=>b.addEventListener('click',()=>kind(b.dataset.mode)));
if(studio){
 kind(mode);
 open(view,false);
 compare.addEventListener('click',()=>{
  kind('Link',sample.value===samples.Link?'http://malguard.site':samples.Link);
  scan.click();
 });
}
scan.addEventListener('click',async()=>{
 const current=mode, version=++runVersion;
 const keyboard=scan===document.activeElement && scan.matches(':focus-visible');
 if(studio){explain.hidden=true;compare.disabled=true;}
 resetScanLayout();
 panel.style.setProperty('--demo-held-height',Math.ceil(panel.getBoundingClientRect().height)+'px');
 panel.dataset.scanState='running';panel.dataset.scanPhase='1';
 idleShield.hidden=true;stage.hidden=false;scan.disabled=true;scan.textContent='Checking…';
 result.textContent='Checking '+(current==='Link'?'link':current==='File'?'sample file':current==='Agent'?'agent proposal':'AI action')+'…';
 status.textContent='Preparing the sample';
 const shortened=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const unit=shortened?85:360;
 try{
  await wait(unit);
  if(version!==runVersion)return;
  panel.dataset.scanPhase='2';status.textContent=middle[current];
  const [output]=await Promise.all([window.MalGuardLinkPreview.review(current,sample.value),wait(unit)]);
  if(version!==runVersion)return;
  panel.dataset.scanPhase='3';status.textContent='Preparing the report';
  await wait(unit);
  if(version!==runVersion)return;
  const counts=get('[data-check-counts]');
  const total=output.checks.length;
  const passed=output.checks.filter(check=>check.ok).length;
  panel.dataset.verdict=total&&passed===total?'pass':'fail';
  const category={Link:'Address structure',File:'Sample file','AI Action':'Draft policy',Agent:'Agent policy'}[current];
  get('[data-check-button-summary]').textContent=total?category+' · '+total+' '+(total===1?'check':'checks'):category;

  counts.replaceChildren(...(total?[[passed+' passed','pass'],[(total-passed)+' failed',total>passed?'fail':'neutral']]:[['No checks completed','neutral']]).map(([value,state])=>{
   const part=document.createElement('span');part.dataset.result=state;part.textContent=value;return part;
  }));
  get('[data-trace-segments]').replaceChildren(...output.checks.map(check=>{
   const segment=document.createElement('i');segment.dataset.ok=String(check.ok);return segment;
  }));
  linkChecks.replaceChildren(...output.checks.map((check,index)=>{
   const li=document.createElement('li');li.dataset.ok=String(check.ok);
   const sign=document.createElement('span');sign.className='check-sign';sign.setAttribute('aria-hidden','true');sign.textContent=check.ok?'✓':'×';
   const label=document.createElement('span');label.className='link-check-label';
   const primary=document.createElement('strong');primary.textContent=check.label;label.append(primary);
   if(detail){const observation=document.createElement('small');observation.textContent=check.detail;label.append(observation);}
   const tag=document.createElement('span');tag.className='link-check-state';tag.textContent=check.ok?'Pass':'Fail';
   const indexLabel=document.createElement('span');indexLabel.className='trace-index';indexLabel.setAttribute('aria-hidden','true');indexLabel.textContent=String(index+1).padStart(2,'0');
   li.append(sign,indexLabel,label,tag);return li;
  }));
  checkScope.textContent=output.scope;
  result.textContent=output.heading;status.textContent=output.summary;
  stage.hidden=true;panel.dataset.scanState='complete';linkResult.hidden=false;setExpanded(false);
  runs.unshift([current,output.heading]);runs=runs.slice(0,6);
  if(studio){
   // State what was actually checked. Never turn a URL result into a safety verdict.
   if(current==='Link')status.textContent=output.checks[0]?.ok?
    'HTTPS requested. Page content was not checked.':
    'This address requests an unencrypted connection.';
   if(current==='Agent')status.textContent='Outside the allowed folder. No approval.';
   if(current==='AI Action')status.textContent='The reply stays in the preview. Nothing was sent.';
   if(current==='File')status.textContent=passed===total?
    'The note is readable text. Its fingerprint is in the checks.':
    'Open the checks to see which step needs review.';
   explain.hidden=false;
   countReports();
   if(keyboard && (document.activeElement===document.body||document.activeElement===scan))explain.focus({preventScroll:true});
   panel.dispatchEvent(new CustomEvent('malguard:report',{detail:{mode:current,sample:sample.value,output}}));
  }
  if(view==='reports')open('reports',false);
  panel.classList.remove('demo-scan-pulse');requestAnimationFrame(()=>panel.classList.add('demo-scan-pulse'));
 }catch{
  if(version===runVersion){resetScanLayout();result.textContent='Check could not complete';status.textContent='No result was saved. Try again.';}
 }finally{
  if(version===runVersion){
   scan.disabled=false;
   scan.textContent=studio?'Check again':'Scan';
   if(compare)compare.disabled=false;
  }
 }
});
content.addEventListener('click',e=>{
 const action=e.target.closest('button[data-demo-action]')?.dataset.demoAction;
 if(action==='review-agent'||action==='review-link'||action==='scanner'){
  if(action!=='scanner')kind(action==='review-agent'?'Agent':'Link');open('scan');return;
 }
 if(action==='settings'){open('settings');return;}
 if(action==='clear-reports'){runs=[];countReports();open('reports');feedback.textContent='Demo reports cleared.';}
 if(action==='read-notices'){noticesSeen=true;open('notifications');feedback.textContent='Marked as read.';}
 if(action==='lights'){lights=!lights;panel.dataset.demoDim=String(!lights);open('settings',false);content.querySelector('[data-demo-action="lights"]').focus();}
 if(action==='detail'){detail=!detail;open('settings',false);content.querySelector('[data-demo-action="detail"]').focus();}
 if(action==='reset'){mode='Link';runs=[];noticesSeen=false;lights=true;detail=true;panel.dataset.demoDim='false';kind(mode);
  if(studio){countReports();panel.dispatchEvent(new CustomEvent('malguard:reset'));}
  else{result.textContent='Ready to check.';status.textContent='Sample link preloaded';}
  open('home');}
});
})();

(()=>{
const opener=document.querySelector('[data-site-search]'), dialog=document.querySelector('#site-search'), input=dialog?.querySelector('input'), menu=document.querySelector('.home-menu');
if(!opener||!dialog||!input||!menu)return;
const summary=menu.querySelector('summary'), links=[...dialog.querySelectorAll('.search-links a')], empty=dialog.querySelector('[data-no-search-results]');
menu.addEventListener('toggle',()=>{summary.setAttribute('aria-label',menu.open?'Close navigation menu':'Open navigation menu');if(menu.open)menu.querySelector('nav a')?.focus()});
menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.open=false});
document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;summary.focus()}});
opener.addEventListener('click',()=>{menu.open=false;dialog.showModal()});
dialog.addEventListener('close',()=>opener.focus({preventScroll:true}));
dialog.addEventListener('click',event=>{
 const link=event.target.closest('.search-links a[href]');
 if(!link||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.hasAttribute('data-ask'))return;
 // A same-page result won't unload the dialog. Let the native fragment
 // navigation move focus to the demo after the modal closes.
 if(link.origin===location.origin&&link.pathname===location.pathname&&link.hash)dialog.close();
});
input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();links.find(link=>!link.hidden)?.click()}});
input.addEventListener('input',()=>{
 const query=input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 let count=0;
 links.forEach(link=>{const words=(link.textContent+' '+link.getAttribute('href')+' '+(link.dataset.searchTerms||'')).toLocaleLowerCase();link.hidden=!query.every(word=>words.includes(word));if(!link.hidden)count++});
 empty.hidden=count!==0;
});
})();
