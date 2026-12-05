import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchCFModels,callCFModel} from '../ai/cloudflare-models.mjs';

test('malguard menu exposes actual strong Chat and dedicated Code routes from the server',async()=>{
 const models=await fetchCFModels({fetchImpl:async()=>Response.json({models:[
  {id:'gemini_flash',mode:'chat',provider:'gemini',available:true,label:'Gemini 3.8 Flash'},
  {id:'cf_qwen_coder',mode:'code',provider:'workers_ai_rest',available:true,label:'Qwen2.5 Coder 32B · Code'},
  {id:'chat_nemotron',mode:'chat',provider:'openrouter',available:true,label:'Shared legacy model'},
  {id:'code_gemini',mode:'code',provider:'gemini',available:true,label:'Shared legacy model'}
 ]})});
 assert.equal(models.find(x=>x.id==='gemini_flash').available,true);
 assert.equal(models.find(x=>x.id==='cf_qwen_coder').available,true);
 assert.ok(!models.some(x=>x.id==='chat_nemotron'||x.id==='code_gemini'));
 await assert.rejects(callCFModel({mode:'chat',model:'cf_qwen_coder',message:'سلام',fetchImpl:()=>assert.fail('wrong mode must not be sent')}),/invalid_model_request/);
});
test('Auto exposes the actual model and accepts only known tiers',async()=>{
 const options={mode:'chat',model:'chat_auto',message:'چرا آسمان آبیه؟',sessionToken:'synthetic-fixture-token'};
 const response=tier=>async()=>Response.json({text:'Production-independent fixture',provider:'gemini',model:'gemini-3.8-flash',modelId:'chat_auto',auto:{selectedModelId:'gemini_flash',selectedLabel:'Gemini 3.8 Flash',tier}});
 assert.deepEqual((await callCFModel({...options,fetchImpl:response('strong')})).auto,{selectedModelId:'gemini_flash',selectedLabel:'Gemini 3.8 Flash',tier:'strong'});
 assert.equal((await callCFModel({...options,fetchImpl:response('invalid')})).auto.tier,undefined);
});
