import test from 'node:test';
import assert from 'node:assert/strict';
import {sessionValidator} from '../ai/session-entry.mjs';
import {createAccount} from '../ai/account.mjs';
const store=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}};
const storageKey='malguard.ai.session.v1';
globalThis.addEventListener=()=>{};
globalThis.document={addEventListener(){}};
globalThis.window={addEventListener(){}};
const realInterval=globalThis.setInterval;globalThis.setInterval=(...args)=>realInterval(...args).unref();
globalThis.localStorage=store();globalThis.sessionStorage=store();
function freshAccount(){
 localStorage.removeItem(storageKey);sessionStorage.removeItem(storageKey);
 const seen=[];const a=createAccount({button:{},onChange:p=>seen.push(p)});
 return {a,seen};
}
function ok(){return Response.json({email:'tester@example.test',username:'test-user',expiresAt:Date.now()+60000});}

test('the early request is reused by boot and remains first-party',async()=>{
 const calls=[];const v=sessionValidator(async(url,init)=>{calls.push({url,init});return ok();});
 const p=v.start('mock-session','https://game-scam-guard-connected.vercel.app');
 assert.equal(v.take('mock-session','https://game-scam-guard-connected.vercel.app'),p);
 assert.equal((await p).status,200);
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,'https://game-scam-guard-connected.vercel.app/api/game-scam-guard/auth/session');
 assert.equal(calls[0].init.credentials,'omit');
 assert.equal(calls[0].init.cache,'no-store');
 assert.equal(JSON.parse(calls[0].init.body).sessionToken,'mock-session');
});
test('fresh device does not call the saved-session endpoint',async()=>{
 const {a}=freshAccount();
 globalThis.fetch=()=>assert.fail('no session request expected');
 assert.equal(await a.restore(),false);
});
test('saved token only opens chat after a successful server response',async()=>{
 const {a,seen}=freshAccount();
 localStorage.setItem(storageKey,'mock-session');
 let complete;
 globalThis.fetch=()=>new Promise(r=>{complete=r;});
 const result=a.restore();
 await Promise.resolve();
 assert.equal(seen.length,0);
 assert.equal(a.getToken(),null);
 complete(ok());
 assert.equal(await result,true);
 assert.equal(seen[0].username,'test-user');
});
test('transient outage preserves the session and a retry recovers',async()=>{
 const {a}=freshAccount();
 localStorage.setItem(storageKey,'mock-session');
 globalThis.fetch=async()=>Response.json({}, {status:503});
 assert.equal(await a.restore(),false);
 assert.equal(a.hasSavedSession(),true);
 globalThis.fetch=async()=>ok();
 assert.equal(await a.restore(),true);
});
test('revoked or expired sessions stay signed out',async()=>{
 const {a}=freshAccount();
 localStorage.setItem(storageKey,'mock-revoked');
 globalThis.fetch=async()=>Response.json({}, {status:401});
 assert.equal(await a.restore(),false);
 assert.equal(a.hasSavedSession(),false);
 localStorage.setItem(storageKey,'mock-expired');
 globalThis.fetch=async()=>Response.json({email:'tester@example.test',username:'test-user',expiresAt:Date.now()-1});
 assert.equal(await a.restore(),false);
 assert.equal(a.hasSavedSession(),false);
});
test('a late response cannot reopen a session that was signed out',async()=>{
 const {a,seen}=freshAccount();
 localStorage.setItem(storageKey,'mock-stale');
 let complete;
 globalThis.fetch=()=>new Promise(r=>{complete=r;});
 const result=a.restore();
 await Promise.resolve();
 localStorage.removeItem(storageKey);
 complete(ok());
 assert.equal(await result,false);
 assert.equal(a.hasSavedSession(),false);
 assert.equal(seen.length,0);
});
