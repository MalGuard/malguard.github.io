import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createUsageView} from '../ai/usage-view.mjs';
import {errorMessage} from '../ai/error-message.mjs';

class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.attrs=new Map();this.classList={toggle(){}};this.style={};this.dataset={};}
 set textContent(s){this.labelText=s;}
 get textContent(){return (this.labelText??'')+this.children.map(c=>typeof c==='string'?c:c.textContent).join('');}
 setAttribute(k,v){this.attrs.set(k,v);}
 removeAttribute(k){this.attrs.delete(k);}
 toggleAttribute(k,v){if(v)this.attrs.set(k,'');else this.attrs.delete(k);}
 append(...args){this.children.push(...args);}
 after(e){this.afterElement=e;}
 replaceChildren(...args){this.children=args;}
 remove(){}
 close(){this.open=false;}
 showModal(){this.open=true;}
}
function mount(locale='en',key='model-x'){
 const candidates=[{id:'cloud-ready',label:'Eligible cloud',key:'ready',cloud:true},{id:'cloud-limited',label:'Limited cloud',key:'limited',cloud:true},{id:'local',label:'Local only',key:'local',local:true}];
 const composer=new Element('div'),usage=new Element('button'),body=new Element('body');
 const old=globalThis.document;globalThis.document={body,getElementById:id=>id==='usage-entry'?usage:composer,createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t),createTextNode:s=>s,querySelectorAll:()=>[]};
 const at=new Date(Date.now()+3600000).toISOString();
 const snapshot=(day={},other={})=>({usedTokens:0,limitTokens:100000,remainingTokens:100000,resetAt:at,windows:{day:{usedTokens:0,limitTokens:4000,remainingTokens:4000,resetAt:at,...day}},...other});
 let current=snapshot();
 const view=createUsageView({locale:()=>locale,getUsage:()=>current,hasSession:()=>true,getModel:()=>({cloud:true,key}),refresh:()=>{},changeModel:()=>{},availableAlternatives:()=>candidates});
 return {view,composer,usage,dialog:body.children[0],lock:composer.afterElement,snapshot,update:u=>{current=u;view.confirmed()},close:()=>{view.destroy();globalThis.document=old;}};
}
test('in-flight reservations leave a positive daily balance and never lock the composer',()=>{
 const x=mount('fa');try {
  const snapshot=x.snapshot({usedTokens:467,remainingTokens:0});snapshot.blocked=[{window:'day',resetAt:snapshot.resetAt}];x.update(snapshot);
  assert.equal(x.view.deny(snapshot),false);assert.equal(x.lock.hidden,true);assert.equal(x.composer.attrs.has('data-quota-locked'),false);
  x.usage.onclick();assert.match(x.dialog.textContent,/موقتاً رزروشده/);assert.match(x.dialog.textContent,/۸۸%/);
 }finally{x.close();}
});
test('fully consumed day shows only the day-specific notice and hides on positive refresh',()=>{
 const x=mount();try{
  x.update(x.snapshot({usedTokens:4000,remainingTokens:0}));assert.equal(x.view.locked(),true);assert.match(x.lock.textContent,/Daily limit reached.*draft.*Resets.*View usage/i);assert.doesNotMatch(x.lock.textContent,/Weekly|Monthly|used \/ 4,000/);
  x.update(x.snapshot({usedTokens:3999,remainingTokens:1}));assert.equal(x.view.locked(),false);
  x.usage.onclick();assert.match(x.dialog.textContent,/<1%/);assert.match(x.dialog.textContent,/Running low/);
 }finally{x.close();}
});
test('a stale denial, absent day counters or an expired day cannot imply daily exhaustion',()=>{
 const x=mount();try {
  for(const sample of [x.snapshot({usedTokens:undefined,remainingTokens:0}),x.snapshot({usedTokens:4000,remainingTokens:0,resetAt:new Date(Date.now()-10000).toISOString()}),x.snapshot({usedTokens:0,remainingTokens:4000})]){
   sample.blocked=[{window:'day',resetAt:sample.resetAt}];x.update(sample);assert.equal(x.view.deny(sample),false);
  }
 }finally{x.close();}
});
test('independent weekly and actual model caps still have scoped notices',()=>{
 const x=mount();try{
  let u=x.snapshot();u.windows.week={usedTokens:25000,limitTokens:25000,remainingTokens:0,resetAt:u.resetAt};x.update(u);assert.match(x.lock.textContent,/Weekly limit reached/);assert.doesNotMatch(x.lock.textContent,/Daily limit reached/);
  u=x.snapshot();u.models={'model-x':{usedTokens:100,limitTokens:1000,remainingTokens:0,usedMessages:1,limitMessages:4,remainingMessages:0,resetAt:u.resetAt}};x.update(u);assert.equal(x.view.locked(),false);
  u.models['model-x'].usedMessages=4;
  u.models.limited={...u.models['model-x']};x.update(u);
  assert.match(x.lock.textContent,/Model limit reached.*Choose another model.*Eligible cloud.*Local only/s);
  assert.doesNotMatch(x.lock.textContent,/Limited cloud/);
  u.windows.day={...u.windows.day,usedTokens:4000};x.update(u);
  assert.match(x.lock.textContent,/Daily limit reached.*Local only/s);
  assert.doesNotMatch(x.lock.textContent,/Eligible cloud/);
 }finally{x.close();}
});
test('a rejected reservation uses a retry/shorten notice, not an exhausted notice',()=>{
 const m=errorMessage({error:'quota_request_not_admitted'},'fa');assert.match(m,/کوتاه‌تر/);assert.doesNotMatch(m,/تموم شده|بازنشانی/);
});
