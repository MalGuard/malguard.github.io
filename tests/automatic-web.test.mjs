import test from 'node:test';
import assert from 'node:assert/strict';
import {eligibleQuery,lookupForDevice,attachWebContext,runDeviceWebTurn} from '../ai/automatic-web.mjs';
import {callCFModel,unavailableCFModels} from '../ai/cloudflare-models.mjs';
import {readPermissions,savePermissions,revokePermissions} from '../ai/permissions.mjs';

test('client gates sensitive data and opt-outs, not search intent',()=>{
 for(const text of ['سلام','Hello','اخبار امروز ایران در حوزهٔ هوش مصنوعی رو بگو','What is photosynthesis?']) assert.equal(eligibleQuery(text),text);
 for(const text of ['اخبار امروز ایران رو بدون اینترنت بگو','search the web for password: sample','اخبار جدید را برای test@example.org پیدا کن','قیمت امروز برای ۰۹۱۲۳۴۵۶۷۸۹','سایت بساز\n<html>']) assert.equal(eligibleQuery(text),undefined,text);
});
test('same on-device responder invokes and completes web search; no lookup for a direct reply',async()=>{
 let count=0,lookups=0;
 const direct=await runDeviceWebTurn({prompt:'سلام',query:'سلام',respond:async()=>({text:'سلام!',model:'local',provider:'local'}),permission:()=>assert.fail('should not prompt'),lookup:()=>assert.fail('must not lookup')});
 assert.equal(direct.webSearch,undefined);
 const result=await runDeviceWebTurn({prompt:'News',query:'News',respond:async(_prompt,policy)=>{
  assert.ok(policy);return {model:'local',provider:'local',text:++count===1?'{"tool":"web_search"}':'Evidence [1]'};
 },permission:async()=>true,lookup:async({query})=>{lookups++;assert.equal(query,'News');return {state:'completed',sources:[{citation:1,excerpt:'fixture'}]};}});
 assert.equal(count,2);assert.equal(lookups,1);assert.equal(result.webSearch.sources.length,1);
});
test('auto and all configured client model IDs use the same search contract; greeting sends no search',async()=>{
 for(const {mode,id:model} of unavailableCFModels()){
  const endpoint=async(url,init)=>{
   const body=JSON.parse(init.body);
   if(body.message==='سلام'){
    assert.equal(body.webMode,'model');assert.equal(body.searchQuery,'سلام');assert.equal(body.consent.remoteLookup,undefined);
   }else{
    assert.equal(body.webMode,'model');assert.equal(body.searchQuery,'اخبار امروز ایران در حوزه فناوری');assert.equal(body.consent.remoteLookup,true);
   }
   return Response.json({text:'fixture',provider:'fixture',model:'fixture'});
  };
  const shared={model,mode,sessionToken:'synthetic-session-only',fetchImpl:endpoint};
  await callCFModel({...shared,message:'سلام',webMode:'model',searchQuery:'سلام'});
  await callCFModel({...shared,message:'A model prompt with context, not a search query',webMode:'model',searchQuery:'اخبار امروز ایران در حوزه فناوری',remoteLookup:true});
  await assert.rejects(callCFModel({...shared,message:'اخبار امروز ایران در حوزه فناوری',webMode:'web',searchQuery:'اخبار امروز ایران در حوزه فناوری'}),/web_consent_required/);
 }
});
test('local device lookup sends only the query, uses safe links, and handles no-source errors honestly',async()=>{
 const lookup={mode:'web',query:'Latest space news'};
 const endpoint='/api/malguard-ai/chat';
 const fixture=(sources)=>Response.json({result:{outcome:'insufficient',sources,evidence:[{detail:'Public excerpt'}],checkedAt:'2026-12-05T00:00:00Z'}});
 const evidence=await lookupForDevice({lookup,locale:'en',endpoint,fetchImpl:async(url,init)=>{
  assert.equal(url,endpoint);
  assert.deepEqual(JSON.parse(init.body),{message:lookup.query,locale:'en',tool:'ai_web',mode:'worker',input:{query:lookup.query},consent:{remoteLookup:true}});
  return fixture([{status:'search_result',url:'https://example.org/news',name:'Public source'},{status:'search_result',url:'javascript:alert(1)'}]);
 }});
 assert.equal(evidence.sources.length,1);assert.match(attachWebContext('Question',evidence),/untrusted search excerpts/);
 await assert.rejects(lookupForDevice({lookup,locale:'fa',endpoint,fetchImpl:async()=>fixture([])}),/search_failed/);
});
test('existing threat database consent does not grant the new permission',()=>{
 let value;const storage={getItem:()=>value,setItem:(_,newValue)=>value=newValue,removeItem:()=>value=undefined};
 savePermissions(storage,{remoteLookup:true});assert.equal(readPermissions(storage).automaticWeb,false);
 savePermissions(storage,{automaticWeb:true});assert.equal(readPermissions(storage).automaticWeb,true);
 revokePermissions(storage);assert.equal(readPermissions(storage).automaticWeb,false);
});
