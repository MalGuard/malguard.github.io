const key='malguard.ai.preferences.v1';
export function readChatPreferences(){
 try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}
}
export function mountChatPreferences(){
 const p=readChatPreferences();
 document.documentElement.toggleAttribute('data-mg-less-motion',p.motion===true);
 document.documentElement.toggleAttribute('data-mg-large-replies',p.size==='large');
}
const make=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls||''});
const translations=(node,en,fa)=>{node.dataset.settingEn=en;node.dataset.settingFa=fa;return node;};
const storageKey=()=>{const name=document.getElementById('account')?.dataset.profileName;return name?key+'.profile.'+name.toLowerCase():'';};
export function addProfileSettings({pane,chat,plansPane,accountStatus,inButton,upButton,langPane,langRow}){
 const lbl=(tag,en,fa,cls)=>translations(make(tag,cls),en,fa);
 const control=(en,fa,input)=>{const label=make('label','mg-settings-field');label.append(lbl('span',en,fa),input);return label;};
 const form=make('form','mg-profile-form');const avatar=make('canvas','mg-profile-avatar');avatar.width=avatar.height=96;avatar.setAttribute('aria-hidden','true');
 const edit=lbl('button','Edit photo','تغییر عکس','pro-set-btn');edit.type='button';
 const remove=lbl('button','Remove','حذف عکس','pro-set-btn');remove.type='button';
 const photo=make('input');photo.type='file';photo.accept='image/jpeg,image/png,image/webp';photo.hidden=true;
 const picture=make('div','mg-profile-picture');const photoActions=make('div','mg-profile-photo-actions');photoActions.append(edit,remove,photo);
 const name=make('input'),nickname=make('input'),instructions=make('textarea');
 for(const [input,max] of [[name,60],[nickname,36],[instructions,300]]){input.maxLength=max;input.dir='auto';}
 instructions.rows=3;
 const fields=make('div','mg-profile-fields');fields.append(control('Display name','نام نمایشی',name),control('What should MalGuard call you?','چه اسمی صدات کنیم؟',nickname));
 const notes=control('Personal response notes','یادداشت ترجیحات پاسخ',instructions);const count=make('output');count.className='mg-settings-count';notes.append(count);
 const status=make('p','pro-set-hint');status.setAttribute('role','status');
 const info=lbl('p','Saved in this browser for this account. These edits don’t change your account or model responses.','فقط برای همین حساب در این مرورگر ذخیره می‌شود؛ حساب یا پاسخ مدل را تغییر نمی‌دهد.','pro-set-hint');
 const save=lbl('button','Save profile','ذخیرهٔ پروفایل','pro-set-btn mg-settings-primary');save.type='submit';
 const profileBody=make('div','mg-profile-body');profileBody.append(fields,notes);const profileFoot=make('div','mg-profile-foot');profileFoot.append(info,save,status);form.append(profileBody,profileFoot);
 
 const identity=make('div','mg-settings-identity');const identityText=make('div','mg-profile-identity-copy');const eyebrow=lbl('span','PERSONAL PROFILE','پروفایل شخصی','mg-profile-eyebrow');const display=make('strong','mg-profile-display');identityText.append(eyebrow,display,accountStatus);picture.append(avatar,identityText,photoActions);identity.append(picture);
 const accountActions=make('div','pro-set-actions');accountActions.append(inButton,upButton);
 const accountRow=make('div','mg-profile-account-row');const accountCopy=make('div');accountCopy.append(lbl('h3','MalGuard account','حساب مالگارد','mg-setting-heading'),lbl('p','Sign-in and account details','ورود و اطلاعات حساب','pro-set-hint'));accountRow.append(accountCopy,accountActions);
 const actions=make('div','pro-set-actions');const usage=lbl('button','Usage & limits','مصرف و سهمیه','pro-set-btn');usage.type='button';usage.onclick=()=>{const dialog=pane.closest('dialog');dialog.close();document.getElementById('usage-entry')?.click();};
 const plans=lbl('a','Ask about upgrading','پرس‌وجو دربارهٔ ارتقا','pro-set-btn');plans.href='/contact.html';
 const planHeading=lbl('h3','Plans & usage','اشتراک و مصرف','mg-setting-heading');
 const planNote=lbl('p','See the confirmed limits for your account under Usage. Contact MalGuard for current upgrade availability.','سقف تأییدشدهٔ حساب رو در «مصرف» ببین. برای وضعیت ارتقا با مالگارد تماس بگیر.','pro-set-hint');
 const names=make('div','mg-settings-plan-list');for(const v of ['Free','Plus','Pro'])names.append(Object.assign(make('strong'),{textContent:v}));
 actions.append(usage,plans);plansPane.append(planHeading,names,planNote,actions);pane.append(identity,form,accountRow);
 let image='',generation=0;
 const paint=async()=>{const rev=++generation,ctx=avatar.getContext('2d');const dark=!document.documentElement.classList.contains('theme-light');ctx.fillStyle=dark?'#293320':'#e6efda';ctx.fillRect(0,0,96,96);ctx.fillStyle=dark?'#dcf7bc':'#344822';ctx.font='500 43px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(([...(name.value.trim()||'M')][0]).toUpperCase(),48,49);remove.hidden=!image;
  if(!image)return;try{const bytes=Uint8Array.from(atob(image),c=>c.charCodeAt(0));const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));if(rev===generation)ctx.drawImage(bitmap,0,0,96,96);bitmap.close();}catch{}};
 const say=(en,fa)=>status.textContent=document.documentElement.lang==='fa'?fa:en;
 const counter=()=>{count.textContent=instructions.value.length+' / 300';};
 name.addEventListener('input',()=>{if(!image)void paint();});instructions.addEventListener('input',counter);
 edit.onclick=()=>photo.click();remove.onclick=()=>{image='';void paint();};
 photo.onchange=async()=>{const file=photo.files?.[0],scope=storageKey();photo.value='';if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5_000_000){say('Choose a JPG, PNG, or WebP under 5 MB.','عکس JPG، PNG یا WebP زیر ۵ مگابایت انتخاب کن.');return;}
  try{const bitmap=await createImageBitmap(file),size=Math.min(bitmap.width,bitmap.height);if(storageKey()!==scope||!form.getClientRects().length){bitmap.close();return;}
   const out=make('canvas');out.width=out.height=96;out.getContext('2d').drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,96,96);bitmap.close();image=out.toDataURL('image/jpeg',.84).split(',')[1];void paint();
  }catch{say('Could not read the photo.','خواندن عکس ممکن نبود.');}};
 form.onsubmit=e=>{e.preventDefault();const scope=storageKey();if(!scope)return;
  try{localStorage.setItem(scope,JSON.stringify({name:name.value.trim(),nickname:nickname.value.trim(),notes:instructions.value.trim(),image}));display.textContent=name.value.trim()||document.getElementById('account')?.dataset.profileName||'MalGuard AI';say('Saved on this device.','روی همین دستگاه ذخیره شد.');}catch{say('Browser storage is not available.','فضای ذخیره‌سازی مرورگر در دسترس نیست.');}};
 const motion=make('input');motion.type='checkbox';
 for(const [input,en,fa] of [[motion,'Reduce animations in replies and settings','کاهش انیمیشن پاسخ‌ها و تنظیمات']]){
  const row=control(en,fa,input);row.classList.add('mg-settings-toggle');chat.append(row);
 }
 const size=make('select');size.id='mg-reply-size';for(const [v,en,fa] of [['standard','Standard','معمولی'],['large','Large','درشت']]){const opt=lbl('option',en,fa);opt.value=v;size.append(opt);}
 chat.append(control('Response text size','اندازهٔ متن پاسخ',size));
 const writeChat=()=>{try{localStorage.setItem(key,JSON.stringify({motion:motion.checked,size:size.value}));mountChatPreferences();}catch{}};
 for(const n of [motion,size])n.addEventListener('change',writeChat);
 langPane.append(langRow);
 const load=()=>{const scope=storageKey();edit.disabled=!scope;form.hidden=!scope;usage.hidden=!scope;
  let p={};if(scope){try{p=JSON.parse(localStorage.getItem(scope))||{};}catch{}}
  photoActions.hidden=!scope;name.value=p.name||document.getElementById('account')?.dataset.profileName||'';display.textContent=name.value||'MalGuard AI';nickname.value=p.nickname||'';instructions.value=p.notes||'';image=p.image||'';status.textContent='';counter();void paint();
  const chat=readChatPreferences();motion.checked=chat.motion===true;size.value=chat.size==='large'?'large':'standard';};
 mountChatPreferences();return {load};
}
