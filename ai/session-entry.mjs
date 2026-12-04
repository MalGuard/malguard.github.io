export const SESSION_KEY='malguard.ai.session.v1';
export const ACCOUNT_HOSTS=['malguard.site','www.malguard.site','malguard.github.io'];
export function accountApiBase(hostname=globalThis.location?.hostname||''){
 return ACCOUNT_HOSTS.includes(hostname)?'https://game-scam-guard-connected.vercel.app':'';
}
export function readSavedSession(){
 for(const area of ['localStorage','sessionStorage']){
  try{const t=globalThis[area].getItem(SESSION_KEY);if(typeof t==='string'&&t.length>0&&t.length<=16000)return t;}catch{}
 }
 return null;
}
export function sessionValidator(fetcher=(...args)=>fetch(...args)){
 let pending=null;
 function start(token,base){
  if(!token)return null;
  if(pending?.token===token&&pending.base===base)return pending.promise;
  const promise=Promise.resolve().then(()=>fetcher(base+'/api/game-scam-guard/auth/session',{
   method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({sessionToken:token}),signal:AbortSignal.timeout(8000)
  }));
  // Handled even if the application module does not load or the tab navigates away.
  void promise.catch(()=>{});
  pending={token,base,promise};
  return promise;
 }
 return {start,take(token,base){
  const promise=start(token,base);
  if(pending?.promise===promise)pending=null;
  return promise;
 }};
}
const validator=sessionValidator();
export const takeSessionCheck=validator.take;
const gate=globalThis.document?.getElementById('entry-gate');
if(gate&&ACCOUNT_HOSTS.includes(globalThis.location?.hostname)){
 const token=readSavedSession();
 if(token){
  gate.dataset.sessionEntry='checking';
  const status=globalThis.document.getElementById('entry-session-status');
  try{if(globalThis.localStorage.getItem('malguard.ai.locale.v1')==='fa')status.textContent='در حال باز کردن گفت‌وگو…';}catch{}
  void validator.start(token,accountApiBase());
 }
}
