import {createCipheriv,createDecipheriv,createHash,randomBytes,randomInt,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {createAccountStore} from './account-store.js';
import {verificationEmail,welcomeEmail} from './auth-email-template.js';

const CODE_TTL_MS=10*60*1000,SESSION_TTL_MS=30*24*60*60*1000;
const email=value=>{const normalized=typeof value==='string'?value.trim():'';return normalized.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)?normalized.toLowerCase():null;};
const username=value=>{const normalized=typeof value==='string'?value.trim():'';return normalized.length>=3&&normalized.length<=48&&/^[\p{L}\p{N}][\p{L}\p{N} _-]*[\p{L}\p{N}]$/u.test(normalized)?normalized:null;};
const person=value=>{const normalized=typeof value==='string'?value.trim():'';return normalized.length>=1&&normalized.length<=80&&/^[\p{L}][\p{L} '-]*[\p{L}]$/u.test(normalized)?normalized:null;};
const birthDate=value=>{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const date=new Date(`${value}T12:00:00Z`),now=new Date();if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value||date>now||value<'1900-01-01')return null;const age=now.getUTCFullYear()-date.getUTCFullYear()-(now.getUTCMonth()<date.getUTCMonth()||(now.getUTCMonth()===date.getUTCMonth()&&now.getUTCDate()<date.getUTCDate())?1:0);return age>=13?value:null;};
const password=value=>typeof value==='string'&&value.length>=10&&value.length<=128&&/[a-z]/.test(value)&&/[A-Z]/.test(value)&&/\d/.test(value)?value:null;
const derive=promisify(scrypt);
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
const decode=value=>JSON.parse(Buffer.from(value,'base64url').toString('utf8'));

export function createEmailAuth({apiKey=process.env.BREVO_API_KEY,fromEmail=process.env.AUTH_FROM_EMAIL,fetchImpl=fetch,now=()=>Date.now(),accountStore=createAccountStore()}={}) {
  const hasApiKey=typeof apiKey==='string'&&apiKey.length>20,hasFromEmail=!!email(fromEmail);
  const enabled=hasApiKey&&hasFromEmail;
  const key=enabled?createHash('sha256').update(`gamescam-email-auth-v1\0${apiKey}`).digest():null;
  const attempts=new Map();
  const seal=payload=>{const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);const body=Buffer.concat([cipher.update(JSON.stringify(payload),'utf8'),cipher.final()]);return `${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${body.toString('base64url')}`;};
  const open=token=>{try{const [iv,tag,body]=String(token||'').split('.');if(!iv||!tag||!body)return null;const cipher=createDecipheriv('aes-256-gcm',key,Buffer.from(iv,'base64url'));cipher.setAuthTag(Buffer.from(tag,'base64url'));return JSON.parse(Buffer.concat([cipher.update(Buffer.from(body,'base64url')),cipher.final()]).toString('utf8'));}catch{return null;}};
  const error=(status,message)=>Object.assign(new Error(message),{status});
  const session=account=>({sessionToken:seal({type:'session',id:account.id||null,email:account.email,name:account.username||account.name||account.email.split('@')[0],firstName:account.firstName||null,lastName:account.lastName||null,birthDate:account.birthDate||null,revision:account.revision??0,expiresAt:now()+SESSION_TTL_MS})});
  async function stateFor(address){if(!accountStore.enabled||typeof accountStore.controls!=='function')return {status:'active',revision:0,notices:[],plan:'free'};return accountStore.controls(address);}
  function blocked(address,state){
    if(state.status!=='suspended')return error(403,'ACCOUNT_REVOKED');
    return Object.assign(error(403,'ACCOUNT_SUSPENDED'),{accountBlock:{reason:typeof state.reason==='string'?state.reason.slice(0,1000):null,suspendedAt:state.suspendedAt||null,appealSubmitted:state.appealSubmitted===true,appealTicket:seal({type:'appeal',email:address,revision:state.revision,expiresAt:now()+15*60*1000})}});
  }
  async function approved(account){const state=await stateFor(account.email);if(['suspended','soft_deleted'].includes(state.status))throw blocked(account.email,state);return {...account,revision:state.revision};}
  async function appeal({appealTicket,body}){
    if(!enabled)throw error(503,'APPEAL_UNAVAILABLE');
    if(typeof appealTicket!=='string'||appealTicket.length>4000||typeof body!=='string'||body.trim().length<1||body.trim().length>1500)throw error(400,'INVALID_APPEAL');
    const p=open(appealTicket);
    if(!p||p.type!=='appeal'||!email(p.email)||!Number.isSafeInteger(p.revision)||p.expiresAt<=now())throw error(401,'APPEAL_EXPIRED');
    const result=await accountStore.submitAppeal(p.email,p.revision,body.trim());
    if(result?.ok!==true)throw error(409,result?.error==='already_submitted'?'APPEAL_ALREADY_SUBMITTED':'APPEAL_NOT_AVAILABLE');
    const id=String(result.id);
    const send=async(address,message)=>{try{await deliver(address,message);return true;}catch{return false;}};
    const [ownerMail,userMail]=await Promise.all([
      send('contact@malguard.site',{subject:'MalGuard account appeal',textContent:'Appeal ID: '+id+'\\nVerified account: '+p.email+'\\n\\n'+body.trim()}),
      send(p.email,{subject:'MalGuard appeal received',textContent:'Your request for review was recorded. Reference: '+id+'. This does not restore access automatically.'})
    ]);
    try{await accountStore.recordAppealDelivery(id,ownerMail,userMail);}catch{/* Request is already recorded; delivery status may remain unknown. */}
    return {ok:true,id,ownerMail,userMail};
  }
  async function start({emailAddress,name,profile,ip=''}) {
    if(!enabled)throw error(503,'ارسال کد ایمیل هنوز آماده نشده است.');
    const address=email(emailAddress),legacyName=name===undefined?null:username(name);if(!address||name!==undefined&&!legacyName)throw error(400,'ایمیل یا نام کاربری معتبر نیست.');
    let pendingProfile=null;if(profile!==undefined){if(!accountStore.enabled)throw error(503,'ثبت‌نام با گذرواژه هنوز آماده نشده است.');const firstName=person(profile?.firstName),lastName=person(profile?.lastName),user=username(profile?.username),date=birthDate(profile?.birthDate),pass=password(profile?.password);if(!firstName||!lastName||!user||!date||!pass)throw error(400,'اطلاعات ثبت‌نام یا گذرواژه معتبر نیست.');if(await accountStore.findByEmail(address))throw error(409,'This email is already registered. Sign in instead.');if(await accountStore.findByUsername(user))throw error(409,'This username is already taken. Choose another username.');const salt=randomBytes(16);const hash=Buffer.from(await derive(pass,salt,64)).toString('base64url');pendingProfile={email:address,username:user,firstName,lastName,birthDate:date,passwordHash:`scrypt$${salt.toString('base64url')}$${hash}`};}
    const rateKey=`${ip}|${address}`,entry=attempts.get(rateKey),time=now();if(entry&&entry.until>time&&entry.count>=3)throw error(429,'تعداد درخواست کد زیاد است؛ چند دقیقه دیگر تلاش کنید.');
    attempts.set(rateKey,{count:(entry?.until>time?entry.count:0)+1,until:time+15*60*1000});for(const [key,item]of attempts)if(item.until<time)attempts.delete(key);
    // Authentication codes require the cryptographic RNG, not Math.random.
    const code=String(randomInt(100000,1000000));
    await deliver(address,verificationEmail(code));
    return {verificationToken:seal({type:'code',email:address,name:legacyName,profile:pendingProfile,code:encode(code),expiresAt:time+CODE_TTL_MS})};
  }
  async function deliver(address,message){
    const response=await fetchImpl('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':apiKey,'content-type':'application/json','accept':'application/json'},body:JSON.stringify({sender:{name:'MalGuard',email:fromEmail},to:[{email:address}],...message})});
    if(!response.ok)throw error(502,'ارسال کد ایمیل ممکن نشد؛ کمی بعد دوباره تلاش کنید.');
  }
  async function availability({emailAddress,username:user}) {if(!accountStore.enabled)throw error(503,'ثبت‌نام با گذرواژه هنوز آماده نشده است.');const address=email(emailAddress),normalizedUsername=username(user);return {email:!address?'invalid':await accountStore.findByEmail(address)?'taken':'available',username:!normalizedUsername?'invalid':await accountStore.findByUsername(normalizedUsername)?'taken':'available'};}
  async function verify({verificationToken,code}) {if(!enabled)throw error(503,'ارسال کد ایمیل هنوز آماده نشده است.');const payload=open(verificationToken);if(!payload||payload.type!=='code'||payload.expiresAt<now()||!/^\d{6}$/.test(String(code)))throw error(400,'کد تأیید نامعتبر یا منقضی شده است.');const expected=Buffer.from(payload.code),actual=Buffer.from(encode(String(code)));if(expected.length!==actual.length||!timingSafeEqual(expected,actual))throw error(400,'کد تأیید نامعتبر یا منقضی شده است.');let account;try{account=payload.profile?await accountStore.create(payload.profile):accountStore.enabled?(await accountStore.findByEmail(payload.email))||{email:payload.email,username:payload.name||payload.email.split('@')[0]}:{email:payload.email,username:payload.name||payload.email.split('@')[0]};}catch(cause){if(cause?.status===409)throw error(409,'This email or username was just registered. Sign in instead.');throw cause;}if(payload.profile){try{await deliver(account.email,welcomeEmail());}catch{/* The account exists; a welcome-mail failure must not block sign-in. */}}return session(await approved(account));}
  async function passwordSignIn({emailAddress,password:pass}){if(!enabled||!accountStore.enabled)throw error(503,'ورود با گذرواژه هنوز آماده نشده است.');const address=email(emailAddress);if(!address||typeof pass!=='string')throw error(400,'ایمیل یا گذرواژه معتبر نیست.');const account=await accountStore.findByEmail(address);const [method,salt,expected]=String(account?.passwordHash||'').split('$');if(method!=='scrypt'||!salt||!expected)throw error(401,'ایمیل یا گذرواژه نادرست است.');const actual=Buffer.from(await derive(pass,Buffer.from(salt,'base64url'),64)).toString('base64url');if(actual.length!==expected.length||!timingSafeEqual(Buffer.from(actual),Buffer.from(expected)))throw error(401,'ایمیل یا گذرواژه نادرست است.');return session(await approved(account));}
  function readSession({sessionToken}) {if(!enabled)throw error(503,'سرویس حساب هنوز آماده نشده است.');const payload=open(sessionToken);if(!payload||payload.type!=='session'||payload.expiresAt<now())throw error(401,'نشست حساب معتبر نیست.');const renewed=session(payload);return {email:payload.email,username:payload.name,firstName:payload.firstName||null,lastName:payload.lastName||null,birthDate:payload.birthDate||null,expiresAt:now()+SESSION_TTL_MS,sessionToken:renewed.sessionToken};}
  async function checkedSession({sessionToken,ack=null}){const base=readSession({sessionToken});const payload=open(sessionToken);const state=await stateFor(base.email);if(state.status==='suspended'&&state.revision===(payload.revision??0)+1)throw blocked(base.email,state);if(['suspended','soft_deleted'].includes(state.status)||state.revision!==(payload.revision??0))throw error(403,'ACCOUNT_REVOKED');if(ack!==null){if(typeof ack!=='string'||!(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(ack)))throw error(400,'Invalid notice.');if(typeof accountStore.controls!=='function')throw error(503,'Account controls unavailable.');const updated=await accountStore.controls(base.email,ack);return {...base,plan:updated.plan,notices:updated.notices};}return {...base,plan:state.plan,notices:state.notices};}
  return {appeal,checkedSession,enabled:!!enabled,status:{hasApiKey,hasFromEmail,persistentAccounts:accountStore.enabled,...accountStore.status},start,availability,verify,passwordSignIn,session:readSession};
}

