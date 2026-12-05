import {matchesChat,normalizeChatSearch,suggestChatTitle} from './chat-topic.mjs';
export function createChatLibrary({account,restore,snapshot}){
 const legacyLimit=30;
 let chatLimit=legacyLimit;
 const $=id=>document.getElementById(id),make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 let data={chats:[],notes:[]},generation=0,connected=false,showArchived=false,ids={chat:crypto.randomUUID(),worker:crypto.randomUUID(),build:crypto.randomUUID()},activeId=ids.chat,queue=Promise.resolve(),pending=new Map(),owner=null,loading=false,revision=0,retryAction=null,opened=new Map();
 const saveState=make('p');saveState.id='save-state';saveState.className='muted small';saveState.setAttribute('role','status');document.querySelector('.composer-area').append(saveState);
 const retry=make('button');retry.type='button';retry.className='history-retry';retry.hidden=true;retry.onclick=()=>retryAction?.();saveState.after(retry);
 const STATUS_FA={'Saving…':'در حال ذخیره…','Saved to your account':'در حساب شما ذخیره شد','Loading your chats…':'در حال بارگذاری گفتگوها…','Sign in to save and revisit your chats.':'برای ذخیره و دیدن دوبارهٔ گفتگوها وارد شوید.','Chats are saved to your account. Sign in again after reopening this page.':'گفتگوها در حساب شما ذخیره می‌شوند. پس از بازکردن دوبارهٔ صفحه دوباره وارد شوید.','Not saved. Check your connection and sign in again if needed.':'ذخیره نشد. اتصال را بررسی کنید و در صورت نیاز دوباره وارد شوید.','Account storage is unavailable. This chat is not saved.':'فضای حساب در دسترس نیست. این گفتگو ذخیره نشد.'};
 Object.assign(STATUS_FA,{
  'Chat history is ready.':'تاریخچهٔ گفتگوها آماده است.',
  'Account storage is full. This change wasn’t saved.':'فضای تاریخچه پر است. این تغییر ذخیره نشد.'
 });
 let lastStatus='';const status=(text,action=null)=>{lastStatus=text;retryAction=action;const limit=/^The (\d+)-chat limit/.exec(text);const shown=fa()?(limit?`به سقف ${Number(limit[1]).toLocaleString('fa-IR')} گفتگو رسیدی. این گفتگو ذخیره نشد.`:STATUS_FA[text]||text):text;$('history-status').textContent=shown;saveState.textContent=shown;saveState.classList.toggle('history-warning',/not saved|wasn’t saved/i.test(text));retry.hidden=!action;retry.textContent=tr('Retry saving','تلاش دوباره برای ذخیره');};
 new MutationObserver(()=>{if(lastStatus)status(lastStatus,retryAction);render();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 async function request(value){
  const token=account.getToken();if(!token)throw Error('sign_in_required');
  const base=['malguard.site','malguard.github.io'].includes(location.hostname)?'https://game-scam-guard-connected.vercel.app':'';
  const response=await fetch(`${base}/api/malguard-library`,{method:value?'POST':'GET',credentials:'omit',headers:{Authorization:`Bearer ${token}`,...(value?{'Content-Type':'application/json'}:{})},body:value?JSON.stringify(value):undefined,signal:AbortSignal.timeout(20000)});
  const raw=await response.text();if(!response.ok||raw.length>262144)throw Error(response.status===413?'capacity':'library_failed');const result=JSON.parse(raw);if(value&&result.saved!==true)throw Error('library_failed');
  const advertised=Number(response.headers.get('X-MalGuard-Chat-Limit'));
  return value?result:{...result,advertisedLimit:Number.isSafeInteger(advertised)&&advertised>=legacyLimit&&advertised<=1000?advertised:legacyLimit};
 }
 const fa=()=>document.documentElement.lang==='fa';
 const tr=(en,f)=>fa()?f:en;
 function bucket(time){const day=86400000,start=new Date();start.setHours(0,0,0,0);const t=start.getTime();if(time>=t)return tr('Today','امروز');if(time>=t-day)return tr('Yesterday','دیروز');if(time>=t-7*day)return tr('Previous 7 days','۷ روز گذشته');if(time>=t-30*day)return tr('Previous 30 days','۳۰ روز گذشته');return tr('Older','قدیمی‌تر');}
 let openMenu=null;
 const closeMenus=()=>{if(openMenu){openMenu.hidden=true;openMenu.previousElementSibling?.setAttribute('aria-expanded','false');openMenu=null;}};
 document.addEventListener('pointerdown',event=>{if(openMenu&&!event.target.closest('.history-row'))closeMenus();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&openMenu){const toggle=openMenu.previousElementSibling;closeMenus();toggle?.focus();}});
 function rename(chat){
  const dialog=make('dialog');dialog.className='ai-account history-rename-dialog';
  const form=make('form'),label=make('label',tr('Rename chat','تغییر نام گفتگو'));
  const input=make('input');input.type='text';input.className='history-rename';input.maxLength=100;input.value=chat.title||'';input.dir='auto';input.required=true;
  label.append(input);
  const actions=make('div');actions.className='account-actions';
  const cancel=make('button',tr('Cancel','انصراف'));cancel.type='button';cancel.onclick=()=>dialog.close();
  const confirm=make('button',tr('Save','ذخیره'));confirm.type='submit';confirm.className='account-submit';actions.append(cancel,confirm);
  form.append(label,actions);dialog.append(form);document.body.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();[...document.querySelectorAll('.history-row')].find(row=>row.dataset.chatId===chat.id)?.querySelector('.history-more')?.focus();},{once:true});
  form.onsubmit=event=>{event.preventDefault();const title=input.value.trim().slice(0,100);if(!title){input.focus();return;}
   if(title!==chat.title&&data.chats.includes(chat)){chat.title=title;render();save();}
   dialog.close();
  };
  dialog.showModal();input.focus();input.select();
 }
 function render(){
  const list=$('saved-chats');list.replaceChildren();openMenu=null;const query=normalizeChatSearch($('chat-search').value),visible=new Map([...opened,...pending,...data.chats.map(chat=>[chat.id,chat])]);let lastGroup='';
  for(const chat of [...visible.values()].filter(c=>query?matchesChat(c,query):c.archived===showArchived).sort((a,b)=>b.updatedAt-a.updatedAt)){
   const group=bucket(chat.updatedAt||0);if(group!==lastGroup){lastGroup=group;const heading=make('p',group);heading.className='history-group';list.append(heading);}
   const row=make('div');row.className='history-row';row.dataset.mode=chat.mode||'chat';row.dataset.chatId=chat.id;const title=chat.title||tr('New chat','گفتگوی جدید');const button=make('button',title);if(!chat.title){row.classList.add('history-title-pending');const label=make('span',title);label.className='history-title-label';button.replaceChildren(label);}button.type='button';button.className='history-open';button.dir='auto';button.title=title;button.setAttribute('aria-current',String(chat.id===activeId));button.onclick=()=>{if(document.querySelector('#conversation').getAttribute('aria-busy')==='true')return;activeId=chat.id;ids[chat.mode]=chat.id;restore(chat);render();};
   if(!data.chats.includes(chat)){row.append(button);list.append(row);continue;}
   const more=make('button');more.type='button';more.className='history-more';more.setAttribute('aria-haspopup','menu');more.setAttribute('aria-expanded','false');more.setAttribute('aria-label',`${tr('Options for','گزینه‌های')} ${title}`);more.title=tr('More','بیشتر');
   const dots=document.createElementNS('http://www.w3.org/2000/svg','svg');dots.setAttribute('viewBox','0 0 24 24');dots.setAttribute('aria-hidden','true');for(const cx of [5,12,19]){const c=document.createElementNS(dots.namespaceURI,'circle');c.setAttribute('cx',cx);c.setAttribute('cy','12');c.setAttribute('r','1.7');c.setAttribute('fill','currentColor');dots.append(c);}more.append(dots);
   const menu=make('div');menu.className='history-menu';menu.setAttribute('role','menu');menu.hidden=true;
   const item=(label,cls,action)=>{const b=make('button',label);b.type='button';b.setAttribute('role','menuitem');b.className=cls;b.onclick=event=>{event.stopPropagation();action(b);};menu.append(b);return b;};
   item(tr('Rename','تغییر نام'),'history-rename-action',()=>{closeMenus();rename(chat);});
   const archive=item(chat.archived?tr('Restore','بازگردانی'):tr('Archive','بایگانی'),'history-archive',()=>{chat.archived=!chat.archived;save();render();});archive.setAttribute('aria-label',`${chat.archived?'Restore':'Archive'} ${title}`);
   item(tr('Delete','حذف'),'history-delete danger',b=>{if(b.dataset.confirm!=='true'){b.dataset.confirm='true';b.textContent=tr('Confirm delete','تأیید حذف');return;}data.chats=data.chats.filter(c=>c!==chat);if(activeId===chat.id){activeId=ids[chat.mode]=crypto.randomUUID();}save();render();});
   more.onclick=event=>{event.stopPropagation();const wasOpen=!menu.hidden;closeMenus();if(!wasOpen){menu.hidden=false;more.setAttribute('aria-expanded','true');openMenu=menu;menu.querySelector('button')?.focus();}};
   menu.onkeydown=event=>{const items=[...menu.querySelectorAll('button')];const at=items.indexOf(document.activeElement);if(event.key==='ArrowDown'){event.preventDefault();items[(at+1)%items.length].focus();}else if(event.key==='ArrowUp'){event.preventDefault();items[(at-1+items.length)%items.length].focus();}};
   row.append(button,more,menu);list.append(row);
  }
 }
 function save(){
  if(!connected)return;
  const version=generation,ticket=++revision,body=JSON.stringify(data);
  if(new TextEncoder().encode(body).length>262144){status('Account storage is full. This change wasn’t saved.');return;}
  status('Saving…');
  queue=queue.catch(()=>{}).then(async()=>{
   if(version!==generation||ticket!==revision)return;
   try{await request(JSON.parse(body));if(version===generation&&ticket===revision)status('Saved to your account');}
   catch(error){if(version===generation&&ticket===revision)status(error.message==='capacity'?'Account storage is full. This change wasn’t saved.':'Not saved. Check your connection and sign in again if needed.',error.message==='capacity'?null:save);}
  });
 }
 function applyCapture(chat){
  const existing=data.chats.find(c=>c.id===chat.id);
  if(!existing&&data.chats.length>=chatLimit)return 'limit';
  const next={...chat,title:existing?.title||chat.title,archived:existing?.archived??false};
  if(existing&&existing.title===next.title&&JSON.stringify(existing.messages)===JSON.stringify(chat.messages))return 'same';
  const proposed={...data,chats:existing?data.chats.map(c=>c===existing?next:c):[...data.chats,next]};
  if(new TextEncoder().encode(JSON.stringify(proposed)).length>262144)return 'capacity';
  if(existing)Object.assign(existing,next);else data.chats.push(next);
  return 'changed';
 }
 async function load(){
  const version=generation;if(!owner||loading)return;
  loading=true;status('Loading your chats…');
  try{
   const result=await request();if(version!==generation)return;
   if(!Array.isArray(result.chats)||!Array.isArray(result.notes))throw Error();
   data={chats:result.chats,notes:result.notes};chatLimit=result.advertisedLimit;connected=true;
   let changed=false,failure='';
   for(const [id,chat] of pending){
    const outcome=applyCapture(chat);
    if(outcome==='changed')changed=true;
    if(outcome==='limit'||outcome==='capacity')failure=outcome;
    else pending.delete(id);
   }
   render();
   if(changed)save();else status('Chat history is ready.');
   if(failure){
    if(changed)void queue.then(()=>{if(version===generation)captureWarning(failure);});
    else captureWarning(failure);
   }
  }catch{if(version===generation)status('Account storage is unavailable. This chat is not saved.',load);}
  finally{if(version===generation)loading=false;}
 }
 function captureWarning(outcome){
  status(outcome==='limit'?`The ${chatLimit}-chat limit has been reached. This chat wasn’t saved.`:'Account storage is full. This change wasn’t saved.');
 }
 const memory=make('button','Memory');memory.type='button';memory.id='manage-memory';document.querySelector('.navigation-footer').prepend(memory);
 const archived=make('button','Archived chats');archived.type='button';archived.id='archived-chats';archived.onclick=()=>{showArchived=!showArchived;archived.textContent=showArchived?'Back to recent chats':'Archived chats';render();};memory.after(archived);
 memory.onclick=()=>{
  const dialog=make('dialog');dialog.className='ai-account';const title=make('h2','Saved memory'),description=make('p','Notes are private to your account. They are not automatically sent to AI models.');const list=make('div');const input=make('textarea');input.maxLength=1000;input.setAttribute('aria-label','New memory');const add=make('button','Save memory');add.type='button';add.disabled=!connected;const close=make('button','Close');close.type='button';close.onclick=()=>dialog.close();
  function notes(){list.replaceChildren();data.notes.forEach((text,index)=>{const item=make('p',text),remove=make('button','Remove');remove.type='button';remove.onclick=()=>{data.notes.splice(index,1);save();notes();};item.append(remove);list.append(item);});}
  add.onclick=()=>{if(!input.value.trim()||data.notes.length>=20)return;data.notes.push(input.value.trim());input.value='';save();notes();};dialog.append(title,description,list,input,add,close);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);notes();dialog.showModal();if(!connected)description.textContent='Sign in to view or save your account’s memory.';
 };
 $('chat-search').oninput=render;
 return {
  profile(profile){
   const next=profile?.email?.trim().toLowerCase()||null;
   if(next&&next===owner){if(!connected)void load();return;}
   generation++;revision++;connected=false;loading=false;pending.clear();opened.clear();chatLimit=legacyLimit;owner=next;
   data={chats:[],notes:[]};ids={chat:crypto.randomUUID(),worker:crypto.randomUUID(),build:crypto.randomUUID()};activeId=ids.chat;
   showArchived=false;archived.textContent=tr('Archived chats','بایگانی');render();
   if(!next){status('Sign in to save and revisit your chats.');return;}
   void load();
  },
  openTurn(){
   if(!owner)return;
   const chat=snapshot();if(!chat.messages.length)return;
   activeId=ids[chat.mode];
   if(data.chats.some(c=>c.id===activeId)||pending.has(activeId)||opened.has(activeId))return;
   const first={...chat,id:activeId,title:'',updatedAt:Date.now(),archived:false};
   if(!connected){pending.set(activeId,first);render();void load();return;}
   const outcome=applyCapture(first);
   if(outcome==='changed'){render();save();}
   else if(outcome!=='same'){opened.set(activeId,first);render();captureWarning(outcome);}
  },
  capture({allowTitle=false}={}){
   if(!owner)return;
   const chat=snapshot();if(!chat.messages.length)return;
   activeId=ids[chat.mode];
   const title=data.chats.find(c=>c.id===activeId)?.title||pending.get(activeId)?.title||(allowTitle?suggestChatTitle(chat.messages):'');
   const value={...chat,title,id:activeId,updatedAt:Date.now(),archived:false};
   opened.delete(activeId);
   if(!connected){pending.set(activeId,value);render();void load();return;}
   const outcome=applyCapture(value);
   if(outcome==='changed'){pending.delete(activeId);render();save();}
   else if(outcome!=='same'){opened.set(activeId,value);render();captureWarning(outcome);}
  },
  fresh(){const mode=snapshot().mode;activeId=ids[mode]=crypto.randomUUID();render();}
 };
}
