// User-facing quota state comes from the authenticated server, never local estimates.
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
// Keep canonical quota keys internal. Friendly names describe the actual
// model family, never the hosting provider or an unrelated product.
const modelBrands=[
 [/^granite(?:[-.]|$)/,'Granite','ibm'],[/^gpt-oss(?:[-.]|$)/,'GPT-OSS','openai'],
 [/^(?:gpt-\d|chatgpt|o[134](?:[-.]|$))/,'GPT','openai'],
 [/^gemini(?:[-.]|$)/,'Gemini','gemini'],[/^gemma(?:[-.]|$)/,'Gemma','gemma'],
 [/^qwen(?:\d|[-.]|$)/,'Qwen','qwen'],[/^llama(?:[-.]|$)/,'Llama','meta'],
 [/^nemotron(?:[-.]|$)/,'Nemotron','nvidia'],[/^mistral(?:[-.]|$)|^mixtral(?:[-.]|$)/,'Mistral','mistral'],
 [/^glm(?:[-.]|\d|$)/,'GLM','zhipu'],[/^claude(?:[-.]|$)/,'Claude','claude'],
 [/^deepseek(?:[-.]|$)/,'DeepSeek','deepseek']
];
function modelIdentity(key){
 const model=String(key).toLowerCase().split('/').pop().split(':').filter(Boolean);
 const raw=model.length>1&&['workers_ai','workers_ai_rest','gemini','openrouter','groq'].includes(model[0])?model[1]:model[0]||'';
 const brand=modelBrands.find(([pattern])=>pattern.test(raw));
 if(!brand)return {name:'Other model',icon:null,variant:''};
 let variant='';
 if(brand[1]==='GPT-OSS')variant=raw.match(/\b\d+b\b/i)?.[0].toUpperCase()||'';
 else if(brand[1]==='Granite')variant=raw.includes('micro')?'Micro':'';
 else if(brand[1]==='Nemotron')variant=raw.includes('ultra')?'Ultra':raw.includes('super')?'Super':'';
 else if(brand[1]==='Gemini')variant=[raw.match(/^gemini-(\d+(?:\.\d+)?)/)?.[1],raw.includes('flash-lite')?'Flash-Lite':raw.includes('flash')?'Flash':raw.includes('pro')?'Pro':''].filter(Boolean).join(' ');
 else if(brand[1]==='Qwen'||brand[1]==='Gemma'||brand[1]==='Llama')variant=[raw.match(/^(?:qwen|gemma|llama)-?(\d+(?:\.\d+)?)/)?.[1],raw.match(/(?:^|[-.])(\d+b)(?:[-.]|$)/i)?.[1]?.toUpperCase()].filter(Boolean).join(' · ');
 return {name:brand[1],icon:brand[2],variant};
}
function modelMark(icon){
 const badge=node('span',undefined,'mg-model-mark');badge.setAttribute('aria-hidden','true');
 if(!icon){badge.append(node('span','◇','mg-model-fallback'));return badge;}
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('focusable','false');use.setAttribute('href','./model-brand-icons.svg?v=20261202#'+icon);svg.append(use);badge.append(svg);return badge;
}
export function createUsageView({locale,getUsage,refresh,hasSession,getModel,changeModel}){
 const button=document.getElementById('usage-entry'),composer=document.getElementById('composer');
 const dialog=node('dialog',undefined,'mg-usage-dialog');dialog.setAttribute('aria-labelledby','mg-usage-title');document.body.append(dialog);
 const lock=node('section',undefined,'mg-quota-lock');lock.hidden=true;composer.after(lock);
 let blocked=[],blockedKey='',lastRefresh=0;
 const t=(en,fa)=>locale()==='fa'?fa:en;
 const num=n=>Number.isFinite(n)?new Intl.NumberFormat(locale()==='fa'?'fa-IR':'en-US').format(n):'—';
 const names={day:['Daily','روزانه'],week:['Weekly','هفتگی'],month:['Monthly','ماهانه'],model:['Model','مدل']};
 const title=k=>t(...(names[k]||names.model));
 const valid=w=>w&&Number.isFinite(w.usedTokens)&&(w.limitTokens===null||Number.isFinite(w.limitTokens))&&Number.isFinite(Date.parse(w.resetAt));
 function windows(u){return [['day',u?.windows?.day],['week',u?.windows?.week],['month',u]].filter(([,w])=>valid(w))}
 function remaining(w){return w.limitTokens===null?null:Math.max(0,Number(w.remainingTokens)||0)}
 function fillLevel(w){return w.limitTokens===null?100:w.limitTokens===0?0:Math.min(100,Math.max(0,remaining(w)/w.limitTokens*100))}
 function percentage(w){return Math.floor(fillLevel(w))}
 function clock(at){const ms=Date.parse(at)-Date.now();if(!Number.isFinite(ms))return '—';const sec=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(sec/86400),h=Math.floor(sec/3600)%24,m=Math.floor(sec/60)%60,s=sec%60;return (d?d+'d ':'')+[h,m,s].map(x=>String(x).padStart(2,'0')).join(':')}
 function resetDate(at){return Number.isFinite(Date.parse(at))?new Intl.DateTimeFormat(locale()==='fa'?'fa-IR':'en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(at)):'—'}
 function meter(k,w,compact=false){
  const tile=node('article',undefined,'mg-usage-tile'),p=percentage(w),limited=w.limitTokens!==null&&(remaining(w)<=0||blocked.some(b=>b.window===k));
  tile.classList.toggle('is-limited',limited);
  const circle=node('div',undefined,'mg-usage-ring'),unlimited=w.limitTokens===null,available=fillLevel(w);
  circle.setAttribute('role','img');circle.setAttribute('aria-label',unlimited?t('Unlimited','نامحدود'):num(p)+'% '+t('remaining','باقی‌مانده')+'; '+num(w.usedTokens)+' '+t('tokens used','توکن مصرف‌شده'));
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 120 120');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  for(const name of ['track','value']){const c=document.createElementNS(ns,'circle');c.setAttribute('cx','60');c.setAttribute('cy','60');c.setAttribute('r','52');c.setAttribute('pathLength','100');c.setAttribute('class','mg-ring-'+name);if(name==='value'){c.setAttribute('stroke-dasharray',available+' '+(100-available));c.style.visibility=available===0?'hidden':'visible';}svg.append(c)}
  const center=node('div',undefined,'mg-ring-center');center.append(node('strong',unlimited?'∞':num(p)+'%'),node('small',unlimited?t('Unlimited','نامحدود'):t('remaining','باقی‌مانده')));circle.append(svg,center);tile.append(circle,node('h3',title(k)));
  const count=node('p',undefined,'mg-usage-count');count.append(node('strong',num(w.usedTokens)),document.createTextNode(' '+t('used / ','مصرف‌شده / ')+(unlimited?t('Unlimited','نامحدود'):num(w.limitTokens))));tile.append(count);
  const r=node('small',t('Resets: ','بازنشانی: ')+resetDate(w.resetAt),'mg-reset-pill');tile.append(r);
  if(limited){const c=node('b',clock(w.resetAt),'mg-reset-countdown');c.dataset.resetAt=w.resetAt;tile.append(c)}return tile;
 }
 function renderDialog(){const u=getUsage();dialog.dir=locale()==='fa'?'rtl':'ltr';dialog.replaceChildren();const head=node('header',undefined,'mg-usage-head'),h=node('div');const titleEl=node('h2',t('Usage','مصرف'));titleEl.id='mg-usage-title';h.append(node('small','MALGUARD AI'),titleEl,node('p',t('Your usage, limits, and reset times.','مصرف، سقف سهمیه و زمان بازنشانی')));const close=node('button','×');close.type='button';close.setAttribute('aria-label',t('Close','بستن'));close.onclick=()=>dialog.close();head.append(h,close);dialog.append(head);
  if(!u||!windows(u).length){dialog.append(node('p',t('Usage is not available yet. No balance has been assumed.','اطلاعات مصرف فعلاً در دسترس نیست؛ مقدار فرضی نمایش داده نمی‌شود.')));const retry=node('button',t('Refresh','تازه‌سازی'));retry.onclick=()=>void refresh();dialog.append(retry);return;}
  const grid=node('div',undefined,'mg-usage-grid');for(const [k,w]of windows(u))grid.append(meter(k,w));dialog.append(grid);
  const section=node('section',undefined,'mg-model-section');section.append(node('h3',t('Model limits · daily','سقف روزانه مدل‌ها'),'mg-model-title'));
  const list=node('div',undefined,'mg-usage-models');
  const models=Object.entries(u.models||{}).filter(([,m])=>m&&Number.isFinite(m.limitTokens)&&Number.isFinite(m.limitMessages)).map(([key,m])=>({key,m,identity:modelIdentity(key)}));
  const familyCounts=new Map();for(const {identity} of models)familyCounts.set(identity.name,(familyCounts.get(identity.name)||0)+1);
  for(const {key,m,identity} of models){
   if(!m||!Number.isFinite(m.limitTokens)||!Number.isFinite(m.limitMessages))continue;
   const row=node('article',undefined,'mg-usage-model'),detail=node('div',undefined,'mg-model-detail'),stats=node('div',undefined,'mg-model-stats');
   const label=identity.icon?identity.name:t('Other model','مدل دیگر'),head=node('div',undefined,'mg-model-identity'),name=node('strong',label,'mg-model-name');
   head.append(modelMark(identity.icon),name);if(familyCounts.get(identity.name)>1&&identity.variant)head.append(node('small',identity.variant,'mg-model-variant'));
   detail.append(head,node('span',num(m.usedTokens)+' / '+num(m.limitTokens)+' '+t('tokens','توکن')+' · '+num(m.usedMessages)+' / '+num(m.limitMessages)+' '+t('messages','پیام')),node('small',t('Context: ','کانتکست: ')+num(m.contextTokens)+' '+t('estimated input tokens','توکن ورودی تخمینی')));
   const consumed=Math.max(0,Number(m.usedTokens)||0),percent=m.limitTokens>0?Math.min(100,Math.floor(consumed/m.limitTokens*100)):null;
   stats.append(node('strong',percent===null?t('Paused','متوقف'):num(percent)+'% '+t('used','مصرف‌شده')));
   const bar=node('progress');bar.max=Math.max(1,m.limitTokens);bar.value=Math.min(bar.max,consumed);bar.setAttribute('aria-label',label+' · '+t('token usage','مصرف توکن'));stats.append(bar);row.append(detail,stats);list.append(row);
  }
  if(!list.children.length)list.append(node('p',t('No model usage details available yet.','هنوز جزئیات مصرف مدل‌ها در دسترس نیست.'),'mg-model-empty'));
  section.append(list);dialog.append(section);
  const note=node('div',undefined,'mg-shared-note');const info=node('span','i','mg-info-icon');info.setAttribute('aria-hidden','true');const copy=node('div');copy.append(node('strong',t('Shared allowance','سهمیه مشترک')),node('p',t('The red ring and center percentage both show remaining allowance. Each charged token reduces all three allowances. Resets follow UTC calendar days, Monday weeks and calendar months; dates are shown in your device time zone. Provider-reported usage is used when available; other charges are estimates. Local models and non-model tools are separate.','حلقه قرمز و درصد مرکز هر دو سهمیه باقی‌مانده را نشان می‌دهند. هر توکن مصرف‌شده از هر سه سهمیه کم می‌شود. بازنشانی روز، هفته از دوشنبه و ماه تقویمی بر اساس UTC است؛ تاریخ‌ها بر اساس منطقه زمانی دستگاه نمایش داده می‌شوند. در صورت وجود از شمارش گزارش‌شده ارائه‌دهنده استفاده می‌شود؛ سایر مصرف‌ها تخمینی‌اند. مدل محلی و ابزار غیرمدلی جدا هستند.')));note.append(info,copy);dialog.append(note);
 }
 function sync(){const u=getUsage();button.hidden=!hasSession();button.textContent=t('Usage','مصرف');if(!hasSession()){blocked=[];blockedKey='';lock.hidden=true;composer.removeAttribute('data-quota-locked');if(dialog.open)dialog.close();return;}
  const key=getModel()?.key||'';if(blockedKey!==key){blocked=blocked.filter(x=>x.window!=='model');blockedKey=key;}
  if(u){const full=windows(u).filter(([,w])=>w.limitTokens!==null&&remaining(w)<=0).map(([window,w])=>({window,resetAt:w.resetAt}));const m=u.models?.[key];if(m&&(m.remainingMessages<=0||m.remainingTokens<=0))full.push({window:'model',model:key,resetAt:m.resetAt});const keep=blocked.filter(x=>Date.parse(x.resetAt)>Date.now());blocked=[...new Map([...keep,...full].map(x=>[x.window,x])).values()];}
  const cloud=getModel()?.cloud===true,active=cloud&&blocked.length>0;
  lock.hidden=!active;composer.toggleAttribute('data-quota-locked',active);
  if(active){lock.dir=locale()==='fa'?'rtl':'ltr';lock.replaceChildren(node('h3',t('You’ve reached a usage limit','به سقف مصرف رسیدی')),node('p',t('Your draft is safe. Sending resumes after the applicable limit resets.','متن پیام محفوظ است. بعد از بازنشانی سهمیه مربوط، ارسال دوباره فعال می‌شود.')));const grid=node('div',undefined,'mg-usage-grid');for(const [k,w]of windows(u))grid.append(meter(k,w,true));lock.append(grid);for(const b of blocked){const line=node('p',title(b.window)+' · '+resetDate(b.resetAt),'mg-limit-line');const c=node('b',clock(b.resetAt),'mg-reset-countdown');c.dataset.resetAt=b.resetAt;line.append(c);lock.append(line)}const actions=node('div',undefined,'mg-lock-actions'),open=node('button',t('View usage','مشاهده مصرف'));open.onclick=()=>{renderDialog();dialog.showModal()};actions.append(open);const change=node('button',t('Choose another model','انتخاب مدل دیگر'));change.onclick=()=>{const sel=node('select');for(const o of document.getElementById('model').options){if(!o.disabled&&!o.value.startsWith('__')&&o.value){const opt=node('option',o.textContent);opt.value=o.value;sel.append(opt)}}sel.onchange=()=>changeModel(sel.value);actions.append(sel);sel.focus()};if(blocked.every(b=>b.window==='model'))actions.append(change);lock.append(actions);}
  if(dialog.open)renderDialog();
 }
 button.onclick=()=>{if(!hasSession())return;renderDialog();if(!dialog.open)dialog.showModal();void refresh();};
 const timer=setInterval(()=>{let expired=false;for(const e of document.querySelectorAll('.mg-reset-countdown')){e.textContent=clock(e.dataset.resetAt);if(Date.parse(e.dataset.resetAt)<=Date.now())expired=true;}if(expired&&hasSession()&&Date.now()-lastRefresh>5000){lastRefresh=Date.now();void refresh();}},1000);
 return {sync,deny(u){blocked=Array.isArray(u?.blocked)?u.blocked.filter(b=>['day','week','month','model'].includes(b.window)&&Number.isFinite(Date.parse(b.resetAt))):[];blockedKey=getModel()?.key||'';sync()},confirmed(){blocked=[];sync()},locked:()=>!lock.hidden,destroy(){clearInterval(timer);dialog.remove();lock.remove();composer.removeAttribute('data-quota-locked')}};
}
