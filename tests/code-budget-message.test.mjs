import {test} from 'node:test';
import assert from 'node:assert/strict';
import {callCFModel} from '../ai/cloudflare-models.mjs';
import {errorMessage} from '../ai/error-message.mjs';

test('model client and Persian/English UI keep needed and remaining amounts distinct',async()=>{
 const failure={error:'request_budget_exceeded',budget:{requiredTokens:4312,remainingTokens:3533}};
 let caught;
 try{
  await callCFModel({mode:'code',model:'code_auto',message:'سلام',sessionToken:'synthetic-session-only',fetchImpl:async()=>Response.json(failure,{status:429})});
 }catch(e){caught=e;}
 assert.deepEqual(caught.budget,failure.budget);
 const presented={error:caught.code,budget:caught.budget};
 assert.match(errorMessage(presented,'fa'),/۴٬۳۱۲.*۳٬۵۳۳/);
 assert.match(errorMessage(presented,'en'),/4,312.*3,533/);
 assert.doesNotMatch(errorMessage(presented,'en'),/reset|exhausted/i);
});

test('invalid optional budget fields are not printed',()=>{
 assert.doesNotMatch(errorMessage({error:'request_budget_exceeded',budget:{requiredTokens:'<bad>',remainingTokens:-2}},'en'),/<bad>|-2|NaN/);
});
