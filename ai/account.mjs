import {suggestAvailableUsername} from '../assets/unique-username.mjs';
// Reuse the existing first-party account API. No provider keys or credentials in storage.
const PRODUCTION_HOSTS=['malguard.site','www.malguard.site','malguard.github.io'];
const SESSION_KEY='malguard.ai.session.v1';
const savedSession=()=>{try{const token=localStorage.getItem(SESSION_KEY);if(token)return token;}catch{}try{return sessionStorage.getItem(SESSION_KEY);}catch{return null;}};
const saveSession=token=>{let persisted=false;try{if(token){localStorage.setItem(SESSION_KEY,token);persisted=true;}else localStorage.removeItem(SESSION_KEY);}catch{}try{if(token&&!persisted)sessionStorage.setItem(SESSION_KEY,token);else sessionStorage.removeItem(SESSION_KEY);}catch{}};
export function accountApiBase(hostname=globalThis.location?.hostname||''){
 return PRODUCTION_HOSTS.includes(hostname)?'https://game-scam-guard-connected.vercel.app':'';
}
export function createAccount({button,locale=()=> 'en',onChange=()=>{}}){
 let sessionToken=null,profile=null,dialog,controller,pendingSignup,resendTimer,expiryTimer,blockPane=null,blockedToken=null,appealTicket=null,polling=false,pollAfter=0,noticePane=null;
 const text=(en,fa)=>locale()==='fa'?fa:en;
 const node=(tag,value,cls)=>{const n=document.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;return n;};
 const refresh=()=>{button.textContent=profile?.username||text('Sign in','ورود');button.ariaLabel=profile?text('Your MalGuard account','حساب مالگارد شما'):text('Sign in or create account','ورود یا ساخت حساب');};
 const discardSignup=()=>{clearTimeout(expiryTimer);if(pendingSignup)pendingSignup.password='';pendingSignup=undefined;};
 const close=()=>{controller?.abort();controller=undefined;clearInterval(resendTimer);discardSignup();if(dialog){const old=dialog;dialog=undefined;old.close();old.remove();}button.focus();};
 async function request(endpoint,body){
  if(!['status','start','verify','password','session','availability','appeal'].includes(endpoint))throw Error('invalid_endpoint');
  const response=await fetch(`${accountApiBase()}/api/game-scam-guard/auth/${endpoint}`,{method:body?'POST':'GET',credentials:'omit',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:controller?AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000)});
  const raw=await response.text();if(raw.length>65536)throw Error('invalid_response');let data;try{data=JSON.parse(raw);}catch{throw Error('invalid_response');}
  if(!response.ok)throw Object.assign(Error(typeof data?.error==='string'?data.error:'account_failed'),{status:response.status,accountBlock:data?.accountBlock});return data;
 }
 function shell(title){
  clearInterval(resendTimer);dialog?.remove();dialog=node('dialog',null,'ai-account');dialog.dir=locale()==='fa'?'rtl':'ltr';dialog.setAttribute('aria-labelledby','account-title');
  const heading=node('h2',title);heading.id='account-title';const exit=node('button',text('Close','بستن'),'account-close');exit.type='button';exit.onclick=close;
  const mark=node('img',null,'account-product-mark');mark.src='/ai/malguard-ai-orbit.svg?v=20261028-mono';mark.alt='';mark.width=40;mark.height=40;dialog.append(exit,mark,heading);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(dialog);dialog.showModal();return dialog;
 }
 function note(container){container.append(node('p',text('Uses your MalGuard account. Sign-in survives browser restarts on this device until sign-out or session expiry. Shared devices should sign out after use. Attachments and project files are not synchronized.','این همان حساب MalGuard است. ورود پس از بازکردن دوبارهٔ مرورگر در این دستگاه باقی می‌ماند تا خروج دستی یا پایان اعتبار نشست. روی دستگاه مشترک پس از استفاده خارج شو. پیوست‌ها و فایل پروژه همگام نمی‌شوند.'),'account-note'));}
 function field(form,fields,key,en,fa,type='text',autocomplete){const label=node('label',text(en,fa)),input=node('input');input.type=type;input.setAttribute('aria-label',text(en,fa));input.required=true;input.name=key;input.id='account-'+key;input.placeholder=({firstName:text('Alex','محمد'),lastName:text('Morgan','آذردرخش'),username:'Player_Guard',email:'you@example.com',password:text('At least 10 characters','حداقل ۱۰ کاراکتر'),confirm:text('Type the password again','رمز را دوباره وارد کن')})[key]||'';input.maxLength=key==='email'?254:key==='password'||key==='confirm'?128:80;if(autocomplete)input.autocomplete=autocomplete;if(['email','password'].includes(type))input.dir='ltr';if(type==='password')input.minLength=10;if(key==='birthDate'){input.min='1900-01-01';const d=new Date();d.setFullYear(d.getFullYear()-13);input.max=d.toISOString().slice(0,10);}label.append(input);form.append(label);fields[key]=input;return input;}
 function action(container,en,fa,handler){const b=node('button',text(en,fa));b.type='button';b.onclick=handler;container.append(b);return b;}
 function feedback(container){const error=node('p');error.setAttribute('role','alert');error.hidden=true;container.append(error);return error;}
 function failure(error,target){if(error?.status===403&&error.message==='ACCOUNT_SUSPENDED'){showBlock(error.accountBlock);return;}target.hidden=false;target.textContent=error.status===403?text('Account suspended or session revoked. Contact MalGuard support.','حساب مسدود شده یا نشست لغو شده است. با پشتیبانی مالگارد تماس بگیر.'):error.status===409?text('That email or username is already registered. Sign in instead.','این ایمیل یا نام کاربری قبلاً ثبت شده است؛ وارد حساب شو.'):error.status===429?text('Too many attempts. Please wait and try again.','تعداد تلاش‌ها زیاد است؛ کمی صبر کن و دوباره امتحان کن.'):text('The account request could not be completed. Check your details and connection, then try again.','درخواست حساب کامل نشد؛ اطلاعات و اتصال را بررسی کن و دوباره امتحان کن.');}

 function clearNotice(){noticePane?.remove();noticePane=null;}
 function showNotices(notices){
  if(blockPane||!sessionToken||!Array.isArray(notices))return;
  const items=notices.filter(n=>n&&typeof n.id==='string'&&typeof n.body==='string'&&n.body.length<=2000).slice(0,20);
  if(!items.length){clearNotice();return;}
  const item=items[0];if(noticePane?.dataset.noticeId===item.id)return;clearNotice();
  const pane=node('section',null,'mg-admin-notice');noticePane=pane;pane.dataset.noticeId=item.id;pane.dir=locale()==='fa'?'rtl':'ltr';pane.setAttribute('role','status');
  const mark=node('img');mark.src='/ai/malguard-ai-orbit.svg?v=20261028-mono';mark.alt='';mark.width=36;mark.height=36;
  const copy=node('div',null,'mg-admin-notice-copy');copy.append(node('strong',text('Message from MalGuard administration','پیام از مدیریت مالگارد')),node('p',item.body));
  const read=node('button',text('Mark as read','خواندم'));read.type='button';
  pane.append(mark,copy,read);document.body.append(pane);
  read.onclick=async()=>{if(!sessionToken||blockPane)return;read.disabled=true;const original=sessionToken;try{const data=await request('session',{sessionToken:original,ack:item.id});if(sessionToken!==original||blockPane)return;clearNotice();showNotices(data.notices);}catch(e){if(e.status===403&&e.message==='ACCOUNT_SUSPENDED')showBlock(e.accountBlock);else{read.disabled=false;read.textContent=text('Retry','تلاش دوباره');}}};
 }
 function showBlock(details={}){
  if(!details||typeof details!=='object')details={};
  if(typeof details.appealTicket==='string'&&details.appealTicket.length<=4000)appealTicket=details.appealTicket;
  if(blockPane){if(details.appealSubmitted===true){blockPane.querySelector('form')?.setAttribute('hidden','');const n=blockPane.querySelector('.mg-block-status');if(n)n.textContent=text('Review request received.','درخواست بررسی ثبت شده است.');}return;}
  blockedToken=sessionToken||blockedToken;sessionToken=null;saveSession(null);profile=null;close();clearNotice();refresh();onChange(null);
  const pane=node('dialog',null,'mg-account-block');blockPane=pane;pane.dir=locale()==='fa'?'rtl':'ltr';pane.setAttribute('aria-labelledby','mg-block-heading');pane.addEventListener('cancel',e=>e.preventDefault());
  // Close pre-existing application dialogs so that the suspension screen owns the top layer.
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  const card=node('div',null,'mg-block-card'),mark=node('img');mark.src='/ai/malguard-ai-orbit.svg?v=20261028-mono';mark.alt='MalGuard';mark.width=76;mark.height=76;
  const h=node('h1',text('Account suspended','حساب شما مسدود شده است'));h.id='mg-block-heading';
  const label=node('div','MALGUARD / ACCOUNT SECURITY','mg-block-kicker');
  const reason=node('section',null,'mg-block-reason');reason.append(node('small',text('Reason for suspension','دلیل مسدودی')),node('p',typeof details.reason==='string'&&details.reason.trim()?details.reason:text('No specific reason has been recorded.','دلیل مشخصی ثبت نشده است.')));
  card.append(mark,label,h,node('p',text('Access to MalGuard AI has been restricted. You may request a review below.','دسترسی به MalGuard AI محدود شده است. می‌توانی درخواست بررسی ثبت کنی.')),reason);
  if(typeof details.suspendedAt==='string'&&Number.isFinite(Date.parse(details.suspendedAt)))card.append(node('small',text('Suspended: ','زمان مسدودی: ')+new Date(details.suspendedAt).toLocaleString()));
  const form=node('form',null,'mg-block-form'),area=node('textarea');area.required=true;area.maxLength=1500;area.rows=4;area.placeholder=text('Explain why you are requesting a review…','توضیح بده چرا درخواست بررسی داری…');area.setAttribute('aria-label',area.placeholder);
  const send=node('button',text('Request a review','درخواست بررسی و رفع مسدودی'));send.type='submit';form.append(area,send);form.hidden=details.appealSubmitted===true||!appealTicket;
  const feedback=node('p',details.appealSubmitted===true?text('Review request received.','درخواست بررسی ثبت شده است.'):!appealTicket?text('Sign in again to verify your identity before requesting a review.','برای ثبت درخواست، دوباره هویتت را تأیید کن.'):text('Your request goes to support and is recorded in the management system.','درخواست به پشتیبانی ارسال و در مرکز مدیریت ثبت می‌شود.'),'mg-block-status');feedback.setAttribute('role','status');
  form.onsubmit=async e=>{e.preventDefault();if(!appealTicket||send.disabled||!area.value.trim())return;send.disabled=true;try{const result=await request('appeal',{appealTicket,body:area.value.trim()});if(result.ok!==true)throw Error('APPEAL_UNCONFIRMED');form.hidden=true;area.value='';feedback.textContent=text('Request recorded. Reference: ','درخواست ثبت شد. کد پیگیری: ')+result.id+(result.ownerMail&&result.userMail?'':text(' Email delivery was not fully confirmed.',' ارسال هر دو ایمیل تأیید نشده است.'));}catch(e){if(e.message==='APPEAL_ALREADY_SUBMITTED'){form.hidden=true;feedback.textContent=text('A request is already registered.','قبلاً درخواست ثبت شده است.');}else feedback.textContent=e.message==='APPEAL_EXPIRED'?text('Sign in again to renew review authorization.','برای تمدید مجوز ثبت درخواست دوباره وارد شو.'):text('Request not confirmed. Try again.','ثبت درخواست تأیید نشد؛ دوباره امتحان کن.');}finally{send.disabled=false;}};
  const retry=node('button',text('Sign in again / check status','ورود دوباره / بررسی وضعیت'),'mg-block-secondary');retry.type='button';retry.onclick=()=>{blockedToken=null;appealTicket=null;blockPane=null;pane.close();pane.remove();button.click();};
  card.append(form,feedback,retry);pane.append(card);document.body.append(pane);pane.showModal();
 }
 async function checkSession(force=false){
  const original=sessionToken||blockedToken;if(!original||polling||(!force&&(document.hidden||Date.now()<pollAfter)))return;
  polling=true;pollAfter=Date.now()+10000;
  try{const p=await request('session',{sessionToken:original});if(original!==(sessionToken||blockedToken))return;if(blockPane)return;showNotices(p.notices);}
  catch(e){if(original!==(sessionToken||blockedToken))return;if(e.status===403&&e.message==='ACCOUNT_SUSPENDED')showBlock(e.accountBlock);else if([401,403].includes(e.status)){blockedToken=null;sessionToken=null;profile=null;saveSession(null);clearNotice();if(blockPane){const n=blockPane.querySelector('.mg-block-status');if(n)n.textContent=text('Sign in again to check your current access.','برای بررسی وضعیت فعلی دوباره وارد شو.');}else{refresh();onChange(null);}}else if(e.status===429)pollAfter=Date.now()+60000;}
  finally{polling=false;}
 }
 setInterval(()=>void checkSession(),10000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void checkSession(true);});
 window.addEventListener('focus',()=>void checkSession(true));
 async function signedIn(result,expected){
  if(dialog!==expected)return;
  if(typeof result.sessionToken!=='string'||result.sessionToken.length>16000)throw Error('invalid_session');
  const p=await request('session',{sessionToken:result.sessionToken});
  if(typeof p.email!=='string'||p.email.length>254||typeof p.username!=='string'||p.username.length>80||!Number.isFinite(p.expiresAt)||p.expiresAt<=Date.now())throw Error('invalid_profile');
  if(dialog!==expected)return;sessionToken=typeof p.sessionToken==='string'?p.sessionToken:result.sessionToken;saveSession(sessionToken);profile={email:p.email,username:p.username};close();refresh();onChange({...profile});showNotices(p.notices);
 }
 async function restore(){
  const token=savedSession();if(!token)return false;
  try{const p=await request('session',{sessionToken:token});if(typeof p.email!=='string'||p.email.length>254||typeof p.username!=='string'||p.username.length>80||!Number.isFinite(p.expiresAt))throw Error('invalid_profile');if(p.expiresAt<=Date.now())throw Error('expired_session');
   sessionToken=typeof p.sessionToken==='string'?p.sessionToken:token;saveSession(sessionToken);profile={email:p.email,username:p.username};refresh();onChange({...profile});showNotices(p.notices);return true;
  }catch(error){
   if(error?.status===403&&error.message==='ACCOUNT_SUSPENDED'){blockedToken=token;showBlock(error.accountBlock);return false;}
   // A temporary outage must not erase an otherwise valid session. The server
   // explicitly rejects invalid/expired bearer tokens with 401.
   if([400,401,403].includes(error?.status)||error?.message==='expired_session')saveSession(null);
   sessionToken=null;profile=null;refresh();return false;
  }
 }
 function authForm(signup=false){
  discardSignup();
  const pane=shell(signup?text('Create your MalGuard account','ساخت حساب مالگارد'):text('Welcome back','خوش برگشتی'));note(pane);
  const form=node('form'),fields={};form.autocomplete='on';pane.append(form);
  if(signup){const names=node('div',null,'account-two-columns');field(names,fields,'firstName','First name','نام','text','given-name');field(names,fields,'lastName','Last name','نام خانوادگی','text','family-name');form.append(names);field(form,fields,'birthDate','Date of birth','تاریخ تولد','date','bday');const u=field(form,fields,'username','Username','نام کاربری','text','username');u.minLength=3;u.maxLength=48;}
  field(form,fields,'email','Email address','ایمیل','email','email');field(form,fields,'password','Password','رمز عبور','password',signup?'new-password':'current-password');
  if(signup){field(form,fields,'confirm','Confirm password','تکرار رمز عبور','password','new-password');form.append(node('p',text('At least 10 characters including uppercase, lowercase and a number. Registration requires age 13 or older.','حداقل ۱۰ کاراکتر شامل حرف بزرگ، حرف کوچک و عدد. ثبت‌نام برای سن ۱۳ سال به بالا است.'),'account-note'));}
  const error=feedback(form),submit=node('button',signup?text('Send verification code','ارسال کد تأیید'):text('Sign in','ورود'),'account-submit');submit.type='submit';form.append(submit);
  let submitting=false;const availability={email:'',username:''};
  const rules=()=>[fields.password.value.length>=10,/[A-Z]/.test(fields.password.value),/[a-z]/.test(fields.password.value),/\d/.test(fields.password.value)];
  const updateSubmit=()=>{submit.disabled=submitting||signup&&(rules().some(valid=>!valid)||fields.password.value!==fields.confirm.value||availability.email==='taken'||availability.username==='taken');};
  if(signup){
   const strength=node('section',null,'account-strength'),meter=node('progress'),caption=node('p'),list=node('ul');meter.max=4;meter.setAttribute('aria-label',text('Password strength','قدرت رمز عبور'));caption.setAttribute('role','status');const ruleNames=[text('At least 10 characters','حداقل ۱۰ کاراکتر'),text('One uppercase letter','یک حرف بزرگ انگلیسی'),text('One lowercase letter','یک حرف کوچک انگلیسی'),text('One number','یک عدد')];const items=ruleNames.map(name=>{const li=node('li',name);list.append(li);return li;});strength.append(meter,caption,list);fields.password.closest('label').after(strength);
   const updateStrength=()=>{const valid=rules(),score=valid.filter(Boolean).length;meter.value=score;strength.dataset.score=String(score);const name=fields.password.value?[text('Weak','ضعیف'),text('Weak','ضعیف'),text('Fair','متوسط'),text('Good','خوب'),text('Requirements met','شرایط کامل است')][score]:text('Choose a password','یک رمز انتخاب کن');if(caption.textContent!==name)caption.textContent=name;items.forEach((li,i)=>{li.textContent=(valid[i]?'✓ ':'○ ')+ruleNames[i];li.className=valid[i]?'valid':'';});updateSubmit();};fields.password.addEventListener('input',updateStrength);fields.confirm.addEventListener('input',updateSubmit);updateStrength();
   const usernameLabel=fields.username.closest('label');
   const usernameField=node('div',null,'username-field');
   const usernameHeading=node('div',null,'username-heading');
   const usernameTitle=node('label',text('Username','نام کاربری'));
   usernameTitle.htmlFor=fields.username.id;
   usernameLabel.replaceWith(usernameField);
   usernameField.append(usernameHeading,fields.username);
   usernameHeading.append(usernameTitle);
   const suggestionNotice=node('small',null,'username-suggestion-feedback');
   suggestionNotice.setAttribute('role','status');
   suggestionNotice.setAttribute('aria-live','polite');
   usernameField.append(suggestionNotice);
   const suggestion=action(usernameHeading,'🎲','🎲',async()=>{
    if(submitting||suggestion.disabled)return;
    const snapshot={firstName:fields.firstName.value,lastName:fields.lastName.value,username:fields.username.value};
    suggestion.disabled=true;suggestion.setAttribute('aria-busy','true');
    suggestionNotice.textContent=text('Checking available usernames…','در حال بررسی نام‌های کاربری آزاد…');
    try{
     const next=await suggestAvailableUsername({
      firstName:snapshot.firstName,lastName:snapshot.lastName,
      check:async candidate=>(await request('availability',{email:'',username:candidate})).username
     });
     if(dialog!==pane||fields.firstName.value!==snapshot.firstName||fields.lastName.value!==snapshot.lastName||fields.username.value!==snapshot.username)return;
     fields.username.value=next;
     fields.username.dispatchEvent(new Event('input',{bubbles:true}));
     availability.username='available';updateSubmit();
     suggestionNotice.textContent=text('Available now; the final check happens during registration.','اکنون آزاد است؛ هنگام ثبت‌نام دوباره بررسی می‌شود.');
    }catch{
     if(dialog===pane)suggestionNotice.textContent=text('Could not verify an available username. Try again.','بررسی نام کاربری آزاد ممکن نشد؛ دوباره تلاش کن.');
    }finally{suggestion.disabled=false;suggestion.removeAttribute('aria-busy');}
   });
   suggestion.className='account-suggestion username-suggestion';
   suggestion.title=text('Suggest an available handle','ساخت نام کاربری آزاد');
   suggestion.setAttribute('aria-label',suggestion.title);
   for(const input of [fields.firstName,fields.lastName,fields.username])input.addEventListener('input',()=>{suggestionNotice.textContent='';});
   for(const key of ['email','username']){const hint=node('small');hint.setAttribute('role','status');fields[key].after(hint);fields[key].addEventListener('input',()=>{availability[key]='';hint.textContent='';updateSubmit();});fields[key].addEventListener('blur',async()=>{if(submitting||!fields[key].value.trim())return;const snapshot={email:fields.email.value.trim(),username:fields.username.value.trim()};hint.textContent=text('Checking…','در حال بررسی…');try{const result=await request('availability',snapshot);if(dialog!==pane||snapshot.email!==fields.email.value.trim()||snapshot.username!==fields.username.value.trim())return;const state=result[key];availability[key]=['available','taken','invalid'].includes(state)?state:'';hint.dataset.state=availability[key];hint.textContent=key==='email'?({available:text('This email is available.','این ایمیل قابل استفاده است.'),taken:text('This email is already registered. Sign in instead.','این ایمیل قبلاً ثبت شده است؛ وارد حساب شو.'),invalid:text('Enter a valid email address.','یک ایمیل معتبر وارد کن.')}[state]||''):({available:text('This username is available.','این نام کاربری قابل استفاده است.'),taken:text('This username is already taken. Choose another one.','این نام کاربری قبلاً انتخاب شده؛ نام دیگری بنویس.'),invalid:text('Use 3–48 letters, numbers, spaces, _ or -.','از ۳ تا ۴۸ حرف، عدد، فاصله، _ یا - استفاده کن.')}[state]||'');}catch{if(dialog===pane)hint.textContent=text('Availability could not be checked; submission will validate it.','بررسی در دسترس نبود؛ هنگام ارسال بررسی می‌شود.');}finally{updateSubmit();}});}
  }
  const controls=node('div',null,'account-actions');pane.append(controls);action(controls,signup?'Back to sign in':'Create account',signup?'بازگشت به ورود':'ساخت حساب',()=>authForm(!signup));
  if(!signup)action(pane,'Use an email code instead','ورود با کد ایمیل',async()=>{if(submitting||!fields.email.reportValidity())return;submitting=true;submit.disabled=true;pane.querySelectorAll('button').forEach(b=>{b.disabled=true;});error.hidden=true;try{const email=fields.email.value.trim(),result=await request('start',{email});if(dialog!==pane)return;if(typeof result.verificationToken!=='string'||result.verificationToken.length>16000)throw Error('invalid_challenge');codeForm(email,result.verificationToken);}catch(e){if(controller&&!controller.signal.aborted)failure(e,error);}finally{submitting=false;submit.disabled=false;pane.querySelectorAll('button').forEach(b=>{b.disabled=false;});}});
  form.onsubmit=async event=>{event.preventDefault();if(submit.disabled||submitting)return;error.hidden=true;if(signup&&fields.password.value!==fields.confirm.value){error.hidden=false;error.textContent=text('Passwords do not match.','رمزها یکسان نیستند.');return;}submitting=true;submit.disabled=true;controls.inert=true;
   try{const email=fields.email.value.trim();if(signup){const candidate={firstName:fields.firstName.value.trim(),lastName:fields.lastName.value.trim(),birthDate:fields.birthDate.value,username:fields.username.value.trim(),password:fields.password.value};const result=await request('start',{email,profile:candidate});for(const input of [fields.password,fields.confirm])input.value='';if(dialog!==pane){candidate.password='';return;}if(typeof result.verificationToken!=='string'||result.verificationToken.length>16000)throw Error('invalid_challenge');pendingSignup=candidate;expiryTimer=setTimeout(()=>{if(pendingSignup===candidate)pendingSignup.password='';},600000);codeForm(email,result.verificationToken,true);}else{const result=await request('password',{email,password:fields.password.value});fields.password.value='';await signedIn(result,pane);}}
   catch(e){if(controller&&!controller.signal.aborted)failure(e,error);}finally{submitting=false;updateSubmit();controls.inert=false;}
  };pane.querySelector('input')?.focus();
 }
 function codeForm(email,ticket,signup=false){
  const pane=shell(text('Verify your email','تأیید ایمیل'));pane.append(node('p',text('Enter the six-digit code sent to '+email,'کد شش‌رقمی ارسال‌شده به '+email+' را وارد کن.')));
  pane.append(node('p',text('Check your inbox and spam folder. The code expires after 10 minutes.','پوشهٔ ورودی و اسپم را بررسی کن؛ کد پس از ۱۰ دقیقه منقضی می‌شود.'),'account-note'));
  const form=node('form'),fields={};pane.append(form);const code=field(form,fields,'code','Verification code','کد تأیید','text','one-time-code');code.inputMode='numeric';code.pattern='[0-9]{6}';code.maxLength=6;code.dir='ltr';code.oninput=()=>{code.value=code.value.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/\D/g,'');};const paste=action(form,'Paste code','چسباندن کد',async()=>{try{const value=await navigator.clipboard.readText();code.value=value;code.oninput();code.focus();}catch{paste.textContent=text('Paste unavailable; use your keyboard','چسباندن ممکن نشد؛ از صفحه‌کلید استفاده کن');code.focus();}});paste.className='account-paste';const error=feedback(form),submit=node('button',text('Verify email','تأیید ایمیل'),'account-submit');submit.type='submit';form.append(submit);let sending=false,deadline=Date.now()+60000;const notice=node('p',null,'account-note');notice.setAttribute('role','status');pane.append(notice);
  const resend=action(pane,'Send a new code','ارسال دوبارهٔ کد',async()=>{if(sending||Date.now()<deadline)return;if(signup&&!pendingSignup?.password){authForm(true);return;}sending=true;updateCooldown();error.hidden=true;try{const result=await request('start',signup?{email,profile:pendingSignup}:{email});if(dialog!==pane)return;if(typeof result.verificationToken!=='string'||result.verificationToken.length>16000)throw Error('invalid_challenge');ticket=result.verificationToken;code.value='';deadline=Date.now()+60000;notice.textContent=text('A new code was requested. Check your inbox and spam folder.','کد تازه درخواست شد؛ پوشهٔ ورودی و اسپم را بررسی کن.');}catch(e){if(controller&&!controller.signal.aborted)failure(e,error);}finally{sending=false;updateCooldown();}});
  const back=action(pane,'Back to sign in','بازگشت به ورود',()=>authForm());function updateCooldown(){const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));resend.textContent=text('Send a new code','ارسال دوبارهٔ کد')+(seconds?` (${seconds}s)`:'');resend.disabled=sending||seconds>0;back.disabled=sending;submit.disabled=sending;}updateCooldown();resendTimer=setInterval(updateCooldown,1000);
  form.onsubmit=async event=>{event.preventDefault();if(sending)return;sending=true;updateCooldown();error.hidden=true;try{await signedIn(await request('verify',{verificationToken:ticket,code:code.value}),pane);}catch(e){if(controller&&!controller.signal.aborted)failure(e,error);}finally{sending=false;updateCooldown();}};code.focus();
 }
 button.onclick=async()=>{
  if(dialog)return;controller=new AbortController();
  if(profile){const pane=shell(text('Your MalGuard account','حساب مالگارد شما'));pane.append(node('p',profile.username),node('p',profile.email));note(pane);action(pane,'Sign out on this page','خروج از همین صفحه',()=>{sessionToken=null;blockedToken=null;saveSession(null);profile=null;clearNotice();close();refresh();onChange(null);});return;}
  const pane=shell(text('Preparing sign-in…','در حال آماده‌سازی ورود…'));try{const status=await request('status');if(status.configured!==true||status.persistentAccounts!==true)throw Error('unavailable');if(controller)authForm();}catch(e){if(controller&&!controller.signal.aborted){const err=feedback(pane);failure(e,err);action(pane,'Retry','تلاش دوباره',()=>{close();button.click();});}}
 };addEventListener('storage',event=>{if(event.key===SESSION_KEY&&!event.newValue&&sessionToken){sessionToken=null;profile=null;refresh();onChange(null);}});refresh();
 async function authStatus(){const response=await fetch(`${accountApiBase()}/api/game-scam-guard/auth/status`,{credentials:'omit',signal:AbortSignal.timeout(4000)});const raw=await response.text();if(!response.ok||raw.length>65536)throw Error('unavailable');let data;try{data=JSON.parse(raw);}catch{throw Error('unavailable');}return data;}
 return {refresh,restore,checkSession,showBlock,isBlocked:()=>!!blockPane,getToken:()=>sessionToken,hasSavedSession:()=>!!savedSession(),authStatus,usesProductionAuth:()=>PRODUCTION_HOSTS.includes(location.hostname),open(signup=false){if(dialog)return;controller=new AbortController();if(signup)authForm(true);else button.click();}};
}

