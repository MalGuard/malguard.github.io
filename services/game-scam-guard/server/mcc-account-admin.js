import {createPublicKey,verify} from 'node:crypto';
import {createAccountStore} from './account-store.js';
const PUBLIC_KEY={kty:'EC',crv:'P-256',x:'N919Mst8BpcW3gSJ-QYMb_C2dJrMOpQp8YYXIuZFdqg',y:'5Top7O5dzf-A3W8KU141Vy6ZzMAwvfeqbgKmeSRyde8'};
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const fail=(status,message)=>Object.assign(Error(message),{status});
export function createMccAccountAdmin({store=createAccountStore(),publicKey=PUBLIC_KEY,now=()=>Date.now()}={}){
 const key=createPublicKey({key:publicKey,format:'jwk'});
 return async body=>{
  if(!body||typeof body.payload!=='string'||Buffer.byteLength(body.payload)>8500||typeof body.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(body.signature))throw fail(403,'Admin authorization denied.');
  const sig=Buffer.from(body.signature,'base64url');
  if(sig.length!==64||!verify('sha256',Buffer.from(body.payload),{key,dsaEncoding:'ieee-p1363'},sig))throw fail(403,'Admin authorization denied.');
  let p;try{p=JSON.parse(body.payload);}catch{throw fail(400,'Invalid request.');}
  if(!p||Object.keys(p).sort().join(',')!=='accountId,action,at,message,requestId'||!UUID.test(p.requestId)||!UUID.test(p.accountId)||!Number.isSafeInteger(p.at)||Math.abs(now()-p.at)>30000||!['suspend','restore','message'].includes(p.action))throw fail(400,'Invalid request.');
  if(p.action==='message'?(typeof p.message!=='string'||!p.message.trim()||p.message.length>2000):p.action==='suspend'?(p.message!==null&&(typeof p.message!=='string'||!p.message.trim()||p.message.length>1000)):p.message!==null)throw fail(400,'Invalid message.');
  const result=await store.adminAction(p);
  if(result?.ok!==true)throw fail(result?.error==='account_not_found'?404:409,'Account operation rejected.');
  return {ok:true};
 };
}
