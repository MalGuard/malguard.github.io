import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountStore} from './account-store.js';
const valid={accountId:'a30887c8-53e5-4a45-8961-3ee0082d7ab2',status:'active',sessionRevision:0,plan:'free'};
const config={url:'https://synthetic.supabase.co',key:'synthetic-test-credential-value'};
test('account control state uses only the server RPC, rejects redirects and bounds latency',async()=>{
 let called;
 const store=createAccountStore({...config,fetchImpl:async(url,options)=>{called={url,options};return Response.json(valid);}});
 assert.deepEqual(await store.readControlState('test@example.invalid'),valid);
 assert.equal(called.url,'https://synthetic.supabase.co/rest/v1/rpc/guard_account_control_state');
 assert.equal(called.options.method,'POST');assert.equal(called.options.redirect,'error');
 assert.ok(called.options.signal instanceof AbortSignal);
 assert.deepEqual(JSON.parse(called.options.body),{p_email:'test@example.invalid'});
});
test('malformed or failed account control responses never authorize a session',async()=>{
 for(const response of [null,{}, {...valid,accountId:'-'.repeat(36)},{...valid,status:'owner'},{...valid,sessionRevision:-1},{...valid,sessionRevision:'0'},{...valid,plan:'enterprise'}]){
  const store=createAccountStore({...config,fetchImpl:async()=>Response.json(response)});
  await assert.rejects(()=>store.readControlState('test@example.invalid'),{status:503});
 }
 const unavailable=createAccountStore({...config,fetchImpl:async()=>{throw new Error('secret provider diagnostic');}});
 await assert.rejects(()=>unavailable.readControlState('test@example.invalid'),e=>e.status===503&&!e.message.includes('secret'));
});
