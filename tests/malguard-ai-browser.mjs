import {toggleSettings,openSettings,closeSettings,newConversation,openModePicker,selectModel,selectMode,grantModelConsent,grantFileConsent,revokePermissions} from './ai-navigation-helpers.mjs';
import assert from 'node:assert/strict';
import express from 'express';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {createApp} from '../services/malguard-ai/server/app.js';
import {createOrchestrator} from '../services/malguard-ai/server/orchestrator.js';
import {chromium,launchOptions} from './browser-runtime.mjs';
const web=express(),root=fileURLToPath(new URL('../',import.meta.url));let requests=0;
const server=web.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
const base=`http://127.0.0.1:${server.address().port}`;
const CLOUD_ORIGIN='https://malware-ai.malguard-security.workers.dev';
const MODELS_ORIGIN='https://models.malguard.site';
let modelPostRequests=0;
const cfFixtures=[
 {id:'chat_granite',mode:'chat',label:'Granite 4 Micro',provider:'workers_ai',available:true},
 {id:'chat_flash',mode:'chat',label:'Gemini Flash-Lite',provider:'gemini',available:true},
 {id:'work_qwen',mode:'work',label:'Qwen3 30B',provider:'workers_ai',available:true},
 {id:'work_gemma',mode:'work',label:'Gemma 4 31B',provider:'gemini',available:true},
 {id:'code_ultra',mode:'code',label:'Nemotron Ultra',provider:'openrouter',available:true},
 {id:'code_super',mode:'code',label:'Nemotron Super',provider:'workers_ai',available:true}
];
const isCFRoute=r=>new URL(r.request().url()).origin===CLOUD_ORIGIN;
const isModelsRoute=r=>new URL(r.request().url()).origin===MODELS_ORIGIN;
const gatewayModels=[
 {id:'chat_auto',mode:'chat',label:'Auto · Chat',provider:'malguard_auto',available:true},
 {id:'work_auto',mode:'work',label:'Auto · Work',provider:'malguard_auto',available:true},
 {id:'code_auto',mode:'code',label:'Auto · Code',provider:'malguard_auto',available:true},
 {id:'chat_granite',mode:'chat',label:'Granite 4 Micro · Efficient',provider:'workers_ai_rest',available:true},
 {id:'chat_think',mode:'chat',label:'GPT-OSS 20B · Deep Chat',provider:'workers_ai_rest',available:true},
 {id:'chat_flash',mode:'chat',label:'Gemini 3.5 Flash-Lite',provider:'gemini',available:true},
 {id:'cf_gptoss20',mode:'work',label:'GPT-OSS 20B · Efficient Work',provider:'workers_ai_rest',available:true},
 {id:'cf_qwen3',mode:'work',label:'Qwen3.8 27B · Multimodal Work',provider:'workers_ai_rest',available:true},
 {id:'cf_gemma4',mode:'work',label:'Gemma 4 26B · Balanced Work',provider:'workers_ai_rest',available:true},
 {id:'cf_gptoss120',mode:'code',label:'GPT-OSS 120B · Strong Code',provider:'workers_ai_rest',available:true}
];
function gatewayFixture(route){
 const req=route.request(),url=new URL(req.url());
 const headers={'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
 if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
 if(req.method()==='GET'&&url.pathname==='/api/public-models')return route.fulfill({contentType:'application/json',headers,body:JSON.stringify({models:gatewayModels,thinking:{available:true,provider:'workers_ai_rest',byMode:{chat:true,work:true,code:true}},search:{available:true,provider:'tavily',modes:['web','research']},accountQuota:{enabled:false}})});
 if(req.method()==='GET'&&url.pathname==='/api/account-usage')return route.fulfill({contentType:'application/json',headers,body:JSON.stringify({limitTokens:1000000,usedTokens:12000,remainingTokens:988000,resetAt:'2027-01-01T00:00:00.000Z',windows:{day:{limitTokens:40000,usedTokens:2000,remainingTokens:38000,resetAt:'2027-01-01T00:00:00Z'},week:{limitTokens:250000,usedTokens:12000,remainingTokens:238000,resetAt:'2027-01-01T00:00:00Z'}},models:{}})});
 if(req.method()!=='POST'||url.pathname!=='/api/public-model-chat')throw Error('unexpected gateway endpoint');
 assert.equal(req.headers().authorization,'Bearer synthetic-session-valid-user');
 const body=req.postDataJSON();
 assert.equal(body.consent?.modelShare,true,'inference must have user consent');
 const selected=gatewayModels.find(m=>m.id===body.model&&m.mode===body.mode);
 assert.ok(selected,'models from another section must never reach inference');
 modelPostRequests++;
 const provider=selected.provider==='malguard_auto'?'workers_ai_rest':selected.provider,model=provider==='gemini'?'gemini-3.5-flash-lite':body.thinking?'@cf/openai/gpt-oss-20b':'@cf/ibm-granite/granite-4.0-h-micro';
 const message=body.webMode?'Verified fixture: source [1].':body.message==='سلام'?'پاسخ فارسی آزمایشی':`Benign test reply ${body.history.length}`;
 return route.fulfill({contentType:'application/json',headers,body:JSON.stringify({text:message,provider,model,modelId:body.model,thinking:body.thinking===true,
   ...(selected.provider==='malguard_auto'?{auto:{selectedModelId:body.mode==='chat'?'chat_granite':body.mode==='work'?'cf_gptoss20':'cf_gptoss120',selectedLabel:'Automatic model'}}:{}),
   ...(body.webMode?{webSearch:{state:'completed',provider:'tavily',mode:body.webMode,query:body.searchQuery,checkedAt:'2026-11-08T12:00:00.000Z',
    sources:[{citation:1,title:'Example public source',url:'https://example.org/research',excerpt:'Public research information',checkedAt:'2026-11-08T12:00:00.000Z'}]}}:{})})});
}

function cfFixture(r){
 const url=new URL(r.request().url()),headers={'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS'};
 if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
 if(url.pathname==='/api/public-models')return r.fulfill({contentType:'application/json',headers,body:JSON.stringify({models:cfFixtures})});
 const data=r.request().postDataJSON();
 const reply=data.message==='سلام'?'پاسخ فارسی آزمایشی':`Benign test reply ${data.history.length}`;
 return r.fulfill({contentType:'application/json',headers,body:JSON.stringify({text:reply,provider:'workers_ai',model:'@cf/ibm-granite/granite-4.0-h-micro',modelId:data.model,fallback:false})});
}
const testModel={status:()=>({state:'configured',provider:'fixture',model:'benign-test-model',defaultModel:'llama70b',models:[{id:'llama70b',label:'Llama 3.3 70B',state:'configured'},{id:'llama8b',label:'Llama 3.1 8B',state:'configured'},{id:'gemini_flash',label:'Gemini 3.8 Flash',state:'disabled'}]}),respond:async(message,locale,history,selectedModel)=>{if(message==='سلام')assert.equal(selectedModel,'chat_flash');return {text:message==='سلام'&&locale==='fa'?'پاسخ فارسی آزمایشی':`Benign test reply ${history.length}`,provider:'fixture',model:'benign-test-model',securityAnalysis:false};}};
web.get('/api/game-scam-guard/auth/status',(req,res)=>res.json({configured:req.headers['x-test-synthetic-login']==='yes',persistentAccounts:true}));
web.post('/api/game-scam-guard/auth/session',express.json(),(req,res)=>{
 if(req.body?.sessionToken!=='synthetic-session-valid-user')return res.status(401).json({error:'invalid_session'});
 res.json({email:'synthetic@example.com',username:'fixture_user',expiresAt:Date.now()+600000});
});
web.use('/api/malguard-ai',(req,res,next)=>{if(req.method==='POST')requests++;next();},createApp({orchestrator:createOrchestrator(undefined,testModel),enabled:true,publicOrigin:base,log:()=>{}}));web.use(express.static(root));
const browser=await chromium.launch(launchOptions('chromium'));
const skipWelcome=async context=>{await context.setExtraHTTPHeaders({'x-test-synthetic-login':'yes'});await context.addInitScript(()=>{localStorage.setItem('malguard.ai.welcome.v3','seen');localStorage.setItem('malguard.ai.session.v1','synthetic-session-valid-user');});};
try{
 // Product cards introduce platform choices before opening the assistant.
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();
  await skipWelcome(context);await context.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
  await context.route('**/*',r=>isModelsRoute(r)?gatewayFixture(r):isCFRoute(r)?cfFixture(r):new URL(r.request().url()).origin===base?r.continue():r.abort());
  const before=requests;
  for(const [path,selector] of [['/','#products .product-ai a.text-link'],['/products.html','.product-ai .mg-home-product-link']]){
   await page.goto(base+path);
   const link=page.locator(selector);assert.equal(await link.getAttribute('href'),'/ai-product.html');assert.match(await link.innerText(),/MalGuard AI/);
   const visited=[];const record=frame=>{if(frame===page.mainFrame())visited.push(new URL(frame.url()).pathname);};
   page.on('framenavigated',record);await link.click();await page.waitForURL(base+'/ai-product.html');
   assert.equal(await page.getByRole('heading',{name:'Android · Samsung'}).count(),1);assert.equal(await page.getByRole('heading',{name:'Windows'}).count(),1);
   await page.getByRole('link',{name:/Open web app/}).first().click();await page.waitForURL(base+'/ai/');
   await page.waitForFunction(()=>document.getElementById('send').dataset.modelReady==='true');page.off('framenavigated',record);
   assert.deepEqual(visited,['/ai-product.html','/ai/'],'Product card opens the platform guide, then the web app');
   assert.equal(await page.locator('#composer').isVisible(),true);assert.equal(await page.locator('#settings-panel').getAttribute('open'),null);
   assert.equal(await page.locator('.mg-card-hero--radar').count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Assistant must fit after navigation');
  }
  for(const path of ['/ai-intelligence.html','/malware-ai.html']){
   await page.goto(base+path);await page.waitForURL(base+'/ai/');await page.waitForFunction(()=>document.getElementById('send').dataset.modelReady==='true');
   assert.equal(await page.locator('#composer').isVisible(),true,'Legacy AI entry opens the current chat');
  }
  await page.goto(base+'/');await page.waitForFunction(()=>document.querySelector('#navbar')?.dataset.navigationReady==='true');
  await page.locator('#menuBtn').click();await page.locator('#navLinks a[href="/ai/"]').click();await page.waitForURL(base+'/ai/');
  assert.equal(requests,before,'Navigating into AI must not submit messages, files or consent');
   assert.equal(modelPostRequests,0,'Fetching the model catalog must never submit an inference');
  await context.close();console.log(`PASS platform guide, web app, shared menu and legacy AI URLs at ${width}px`);
 }
 for(const width of [360,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],external=[];
  await skipWelcome(context);page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{if(isModelsRoute(r))return gatewayFixture(r);if(isCFRoute(r))return cfFixture(r);if(new URL(r.request().url()).origin===base)return r.continue();external.push(r.request().url());return r.abort();});
  await page.goto(base+'/ai/');await page.locator('#send').waitFor({state:'visible'});await page.waitForFunction(()=>document.getElementById('send').dataset.modelReady==='true');
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.equal(await page.locator('#settings-panel').getAttribute('open'),null);
  assert.equal(await page.locator('#composer #model').count(),1);assert.equal(await page.locator('.pro-model-slot .pro-select-button').first().isVisible(),true,'Custom model picker is the visible control');assert.equal(await page.locator('#device-note').isVisible(),false);assert.equal(await page.locator('#connection').isVisible(),false);
   // ChatGPT/Grok-inspired controls are visible and genuinely functional on each viewport.
   if(width>760)assert.equal(await page.locator('#experience-tabs').isVisible(),true);else assert.equal(await page.locator('#experience-tabs').isVisible(),false);
   assert.equal(await page.locator('#thinking-toggle').isVisible(),false,'Thinking stays in the collapsed + menu');
   await page.locator('#attach-toggle').click();
   assert.equal(await page.locator('#thinking-toggle').isVisible(),true);
   assert.equal(await page.locator('#web-search-toggle').isVisible(),true,'Web Search is in the same menu');
   await page.locator('#attach-toggle').click();
   assert.equal(await page.locator('#thinking-toggle').getAttribute('aria-pressed'),'false');
   assert.match(await page.locator('#thinking-state').innerText(),/Thinking off|Thinking unavailable/);
   assert.equal(await page.locator('#experience-chat').getAttribute('aria-pressed'),'true');
   if(width>760){assert.equal(await page.locator('#experience-worker').isVisible(),true);assert.equal(await page.locator('#experience-build').isVisible(),true);}
   else{assert.equal(await page.locator('#navigation-mode-worker').count(),1);assert.equal(await page.locator('#navigation-mode-build').count(),1);}
   assert.equal(await page.locator('#model option[value="cf_gptoss120"]').count(),0,'Code model must not appear in Chat');
   assert.equal(await page.locator('#send').isDisabled(),true,'Empty composer must never enable Send');
   await page.locator('#message').fill('A safe test prompt');
   assert.equal(await page.locator('#send').isDisabled(),false,'A nonempty composer enables Send');
   await page.locator('#message').fill('');
   assert.equal(await page.locator('#send').isDisabled(),true,'Clearing a draft disables Send again');
   assert.equal(await page.locator('#jump-latest').isVisible(),false,'Jump-to-latest stays hidden in empty chats');
   const modePosts=modelPostRequests;
   await selectMode(page,'worker');
   assert.equal(await page.locator('#mode').inputValue(),'worker');
   assert.equal(await page.locator('#experience-worker').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.model-select-wrap').isVisible(),false,'Hidden Work selector must not leave an empty slot');
   await selectMode(page,'build');
   assert.equal(await page.locator('#mode').inputValue(),'build');
   assert.equal(await page.locator('#model option[value="cf_gptoss120"]').count(),1,'Strong Code model belongs in Code');
   assert.equal(await page.locator('#model option[value="chat_granite"]').count(),0);
   await selectMode(page,'chat');
   assert.equal(await page.locator('#mode').inputValue(),'chat');
   await page.evaluate(()=>{
     window.__modelSelectorMutations=0;
     new MutationObserver(records=>{window.__modelSelectorMutations+=records.length;})
       .observe(document.getElementById('model'),{childList:true});
   });
   await page.locator('#attach-toggle').click();
   await page.locator('#thinking-toggle').click();
   await page.locator('#thinking-toggle').click();
   await page.locator('#attach-toggle').click();
   assert.equal(await page.evaluate(()=>window.__modelSelectorMutations),0,'Thinking state changes must not rebuild the model picker');
   await page.locator('.quick-suggestion[data-quick-index="0"]').click();
   assert.ok((await page.locator('#message').inputValue()).length>10);
   assert.equal(modelPostRequests,modePosts,'Mode switching and suggested prompts must not send requests');
   await page.locator('#message').fill('');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'New composer and top tabs must not overflow the viewport');

  if([390,1280].includes(width)){await mkdir('test-results/malguard-ai',{recursive:true});await page.screenshot({path:`test-results/malguard-ai/quiet-empty-${width}.png`,fullPage:true});}
  assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
  assert.equal(await page.locator('#language-select').count(),0);assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
  const beforeMenu=requests;
  await page.locator('#attach-toggle').focus();await page.locator('#attach-toggle').press('Enter');
  assert.equal(await page.locator('#attach-toggle').getAttribute('aria-expanded'),'true');
  assert.equal(await page.locator('#attach-options').isVisible(),true);
  assert.ok(await page.locator('#attach-options').evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}),'Attachment actions fit the viewport');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#attach-options').isVisible(),false);
  assert.equal(await page.locator('#attach-toggle').evaluate(n=>n===document.activeElement),true,'Escape returns focus to the attachment trigger');
  await page.locator('#attach-toggle').click();await page.mouse.click(4,4);assert.equal(await page.locator('#attach-options').isVisible(),false,'Outside click closes attachment actions');
  await page.locator('#attach-toggle').click();await page.locator('#attach-inspect').click();
  assert.equal(await page.locator('#mode').inputValue(),'worker');assert.equal(await page.locator('#tool').inputValue(),'auto');
  assert.equal(await page.locator('#attach-options').isVisible(),false);
  await page.locator('#attach-toggle').click();await page.locator('#attach-chat').click();
  assert.equal(await page.locator('#mode').inputValue(),'chat');assert.equal(await page.locator('#tool').inputValue(),'auto');
  assert.equal(requests,beforeMenu,'Attachment actions must not submit requests');
   assert.equal(modelPostRequests,0,'Attachment menus cannot send a model request');
  assert.equal(await page.locator('#local-download').isVisible(),false);assert.equal(await page.locator('#local-offer').isVisible(),false,'Attachment actions must not start model downloads');
  assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
  await page.locator('#attach-toggle').click();const choosingFile=page.waitForEvent('filechooser');await page.locator('#attach-file').click();
  await (await choosingFile).setFiles({name:'benign.txt',mimeType:'text/plain',buffer:Buffer.from('Hello, harmless browser fixture.')});
  assert.equal(await page.locator('#attach-options').isVisible(),false);assert.equal(requests,beforeMenu,'Choosing a file does not upload it');
  const before=requests;await page.locator('#send').click();assert.equal(requests,before,'no upload without consent');
  await grantFileConsent(page);
  await page.locator('#send').click();
  try{await page.getByRole('heading',{name:'No malicious evidence found in the checks performed.'}).waitFor({timeout:15000});}
  catch(error){console.error('Browser failure:',await page.locator('#conversation').innerText(),errors);throw error;}
  assert.equal(await page.locator('#file-consent').isChecked(),true);
  await page.getByText('Inspection details',{exact:true}).click();assert.match(await page.locator('.result code').last().innerText(),/sha256/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow ${width}`);
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).sort()),['malguard-ai-permissions-v1','malguard.ai.session.v1','malguard.ai.welcome.v3']);assert.ok(!JSON.stringify(await page.evaluate(()=>({...localStorage}))).includes('benign.txt'));
  assert.equal(await page.locator('#tool option[value="ai_web"]').isDisabled(),true);
  assert.equal(await page.locator('#tool option[value="malwarebazaar"]').isDisabled(),true);
  assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
  await page.getByRole('heading',{name:'No malicious evidence found in the checks performed.'}).waitFor();
  if([390,1280].includes(width)){await mkdir('test-results/malguard-ai',{recursive:true});await page.screenshot({path:`test-results/malguard-ai/${width}.png`,fullPage:true});}
  await newConversation(page);assert.equal(await page.locator('#conversation').innerText(),'');
  if(width===1280){
   if(!(await page.locator('#mode-toggle').isVisible()))await page.locator('#navigation-toggle').click();await openModePicker(page);await page.locator('#chat-tab').click();assert.equal(await page.locator('#workspace-panel').isVisible(),false);
   await grantModelConsent(page);
   await page.locator('#message').fill('Hello');await page.locator('#send').click();await page.getByText('Benign test reply 0',{exact:true}).waitFor();
   assert.equal(await page.locator('.assistant-message h3').count(),0);
   assert.equal(await page.getByText('workers_ai_rest · @cf/ibm-granite/granite-4.0-h-micro',{exact:true}).isVisible(),false);
   await page.locator('.response-details summary').first().click();assert.equal(await page.getByText('workers_ai_rest · @cf/ibm-granite/granite-4.0-h-micro',{exact:true}).isVisible(),true);
   await page.locator('.response-details summary').first().click();
   await page.screenshot({path:'test-results/malguard-ai/quiet-reply-1280.png',fullPage:true});
   await page.locator('#message').fill('Continue');await page.locator('#send').click();await page.getByText('Benign test reply 2',{exact:true}).waitFor();
   // Opt-in research is never sent before the user approves external lookup.
   await page.locator('#attach-toggle').click();
   assert.equal(await page.locator('#web-search-toggle').isVisible(),true);
   assert.equal(await page.locator('#web-search-toggle').isEnabled(),true);
   await page.locator('#web-search-toggle').click();
   assert.equal(await page.locator('#web-search-consent').isVisible(),true);
   await page.locator('#web-search-consent button[value="allow"]').click();
   await page.locator('#attach-toggle').click();
   await page.locator('#web-search-depth').selectOption('research',{force:true});
   await page.locator('#message').fill('Public astronomy update');
   await page.locator('#send').click();
   try{await page.locator('.research-evidence').waitFor({timeout:15000});}catch(error){console.error('Research test diagnostic:',await page.locator('#conversation').innerText(), 'posts:',modelPostRequests,'search:',await page.locator('#web-search-toggle').getAttribute('aria-pressed'));throw error;}
   assert.equal(await page.locator('.research-evidence').count(),1);
   assert.equal(await page.locator('.research-citation').count(),1);
   assert.equal(await page.locator('.research-source').first().getAttribute('href'),'https://example.org/research');
   assert.equal(await page.locator('#web-search-toggle').getAttribute('aria-pressed'),'true');
   await page.locator('#attach-toggle').click();
   await page.locator('#web-search-toggle').click();
   await page.locator('#attach-toggle').click();

   assert.equal(await page.locator('html').getAttribute('lang'),'en');
   await selectModel(page,'chat_flash');await page.locator('#message').fill('سلام');await page.locator('#send').click();await page.getByText('پاسخ فارسی آزمایشی',{exact:true}).waitFor();assert.equal(await page.locator('html').getAttribute('lang'),'en');
   await selectMode(page,'worker');await page.locator('#message').fill('Explain a technical function');await page.locator('#send').click();await page.getByText('Benign test reply 0',{exact:true}).waitFor();
   await newConversation(page);
   console.log('PASS Chat multi-turn context and inspection-only mode (injected benign model fixture).');
  }
  await page.reload();assert.equal(await page.locator('#conversation').innerText(),'');assert.equal(await page.locator('#file-consent').isChecked(),true);await revokePermissions(page);assert.equal(await page.locator('#file-consent').isChecked(),false);await closeSettings(page);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
  console.log(`PASS real AI frontend → backend → static worker, consent, English interface, no overflow/history at ${width}px`);
 }
 const context=await browser.newContext(),page=await context.newPage();await skipWelcome(context);
 await context.route('**/api/malguard-ai/status',r=>r.abort());
 await context.route('https://malware-ai.malguard-security.workers.dev/**',r=>cfFixture(r));
  await context.route('https://models.malguard.site/**',r=>gatewayFixture(r));
 await page.goto(base+'/ai/');
 await page.waitForFunction(()=>document.getElementById('entry-gate')?.hidden&&document.getElementById('send')?.dataset.modelReady==='true');
 assert.equal(await page.locator('#send').isDisabled(),true,'An empty message must not be sent even when Cloudflare is available');
 await context.close();console.log('PASS backend outage does not disable Cloudflare-only chat.');
 // Cloudflare-only model rate/quota errors are tested in cloudflare-models.test.js.
 // The old Vercel NDJSON error fixture does not apply to the JSON Cloudflare model endpoint.
 // Device inference is a Worker fixture here: no model weights or GPU results
 // are fabricated as live verification. Assert the privacy/consent boundaries.
 const device=await browser.newContext({viewport:{width:390,height:844}}),localPage=await device.newPage();
 await device.addInitScript(()=>{
  Object.defineProperty(navigator,'gpu',{value:{requestAdapter:async()=>({features:new Set(['shader-f16'])})}});
  window.localWorkerCalls=[];
  window.Worker=class{postMessage(data){window.localWorkerCalls.push(data);setTimeout(()=>this.onmessage?.({data:{generated:{text:'پاسخ محلی آزمایشی',provider:'on_device',model:data.model,securityAnalysis:false}}}),5);}terminate(){}};
 });
 const beforeLocal=requests,localExternal=[];await device.route('**/*',r=>{if(isModelsRoute(r))return gatewayFixture(r);if(isCFRoute(r))return cfFixture(r);if(new URL(r.request().url()).origin===base)return r.continue();localExternal.push(r.request().url());return r.abort();});
 await localPage.goto(base+'/ai/');await localPage.waitForFunction(()=>document.getElementById('send').dataset.modelReady==='true');assert.equal(await localPage.locator('#model').inputValue(),'chat_auto','Prefer automatic available Chat model without downloading');
 await localPage.waitForFunction(()=>document.getElementById('send').dataset.modelReady==='true');
 assert.equal(await localPage.locator('#local-welcome').isVisible(),false,'local downloads must remain opt-in');assert.equal(await localPage.evaluate(()=>localWorkerCalls.length),0);
 await selectModel(localPage,'local_fast');
 await selectModel(localPage,'__downloads');
 await localPage.locator('#local-offer').waitFor({state:'visible'});
 assert.match(await localPage.locator('#offer-info').innerText(),/no provider daily message quota/);
 assert.equal(await localPage.locator('#offer-model option').count(),2);
 assert.equal(await localPage.evaluate(()=>localWorkerCalls.length),0,'entering the app must not download weights');
 await localPage.locator('#local-offer button[value="later"]').click();
 await localPage.waitForFunction(()=>!document.getElementById('local-offer').open&&document.getElementById('model').value==='local_fast');
 assert.equal(await localPage.locator('#model').inputValue(),'local_fast','Later preserves the current selection without a download');
 assert.equal(await localPage.evaluate(()=>localWorkerCalls.length),0);
 await localPage.reload();await localPage.waitForFunction(()=>document.getElementById('send').dataset.modelReady==='true');
 assert.equal(await localPage.locator('#local-offer').isVisible(),false,'do not repeat the offer in this tab');
 await selectModel(localPage,'local_fast');
 await localPage.locator('#message').fill('سلام');await localPage.locator('#send').click();await localPage.locator('#local-download').waitFor({state:'visible'});
 assert.match(await localPage.locator('#download-info').innerText(),/985 MB/);assert.equal(await localPage.evaluate(()=>localWorkerCalls.length),0);assert.equal(requests,beforeLocal);
 await localPage.locator('#local-download button[value="cancel"]').click();assert.equal(await localPage.evaluate(()=>localWorkerCalls.length),0);
 await localPage.locator('#send').click();await localPage.locator('#local-download button[value="download"]').click();await localPage.getByText('پاسخ محلی آزمایشی',{exact:true}).waitFor();
 assert.equal(requests,beforeLocal);assert.equal(await localPage.evaluate(()=>localWorkerCalls[0].model),'local_fast');assert.match(await localPage.evaluate(()=>localWorkerCalls[0].messages[0].content),/فارسی/);
 await selectModel(localPage,'local_medium');
 await localPage.locator('#message').fill('Explain DNS');await localPage.locator('#send').click();await localPage.locator('#local-download').waitFor({state:'visible'});assert.match(await localPage.locator('#download-info').innerText(),/2268 MB/);
 await localPage.keyboard.press('Escape');assert.equal(await localPage.evaluate(()=>localWorkerCalls.length),1,'Escape must not reuse previous download approval');
 assert.equal(requests,beforeLocal);assert.deepEqual(localExternal,[]);await device.close();console.log('PASS on-device download/cancel consent, local-only text and separate model download approval (mock Worker).');
 const downloadContext=await browser.newContext({viewport:{width:360,height:740}}),downloadPage=await downloadContext.newPage();
 await downloadContext.addInitScript(()=>{
  Object.defineProperty(navigator,'gpu',{value:{requestAdapter:async()=>({features:new Set(['shader-f16'])})}});
  window.localWorkerCalls=[];
  window.Worker=class{postMessage(data){window.localWorkerCalls.push(data);setTimeout(()=>this.onmessage?.({data:{prepared:true}}),5);}terminate(){}};
 });
 const downloadExternal=[];await downloadContext.route('**/*',r=>{if(isModelsRoute(r))return gatewayFixture(r);if(isCFRoute(r))return cfFixture(r);if(new URL(r.request().url()).origin===base)return r.continue();downloadExternal.push(r.request().url());return r.abort();});
 await downloadPage.goto(base+'/ai/');await downloadPage.waitForFunction(()=>document.getElementById('send').dataset.modelReady==='true');
 assert.equal(await downloadPage.locator('#local-welcome').isVisible(),false,'Local downloads remain opt-in');await selectModel(downloadPage,'__downloads');
 await downloadPage.locator('#local-offer').waitFor({state:'visible'});
 await downloadPage.locator('#offer-model').selectOption('local_medium');assert.match(await downloadPage.locator('#offer-size').innerText(),/2268 MB/);
 assert.equal(await downloadPage.evaluate(()=>localWorkerCalls.length),0);
 assert.ok(await downloadPage.evaluate(()=>document.querySelector('#local-offer').scrollWidth<=document.querySelector('#local-offer').clientWidth),'offer fits a narrow phone');
 const beforePrepare=requests;await downloadPage.locator('#local-offer button[value="download"]').click();
 await downloadPage.waitForFunction(()=>document.getElementById('model').value==='local_medium'&&document.getElementById('send').dataset.modelReady==='true');
 assert.deepEqual(await downloadPage.evaluate(()=>localWorkerCalls),[{operation:'prepare',model:'local_medium'}]);
 assert.equal(requests,beforePrepare,'preparing a local model sends no conversation to the backend');
 assert.equal(await downloadPage.locator('#conversation').innerText(),'');assert.deepEqual(downloadExternal,[]);
 await downloadContext.close();console.log('PASS optional download prepares only the selected model, without sending a chat (mock Worker).');
 const workContext=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'}),workPage=await workContext.newPage();await skipWelcome(workContext);
 await workContext.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
 const desktopRequests=[];
 await workContext.route('**/*',r=>{
  const url=new URL(r.request().url());
  if(isModelsRoute(r))return gatewayFixture(r);if(isCFRoute(r))return cfFixture(r);
  if(url.origin===base)return r.continue();
  if(url.origin==='http://127.0.0.1:11434'){
   desktopRequests.push({path:url.pathname,body:r.request().postDataJSON()});
   return r.fulfill({contentType:'application/json',body:JSON.stringify(url.pathname==='/api/tags'?{models:[{name:'qwen3:8b'},{name:'arbitrary:latest'}]}:{model:'qwen3:8b',done:true,message:{role:'assistant',content:'Private desktop reply'}})});
  }
  return r.abort();
 });
 await workPage.goto(base+'/ai/');await workPage.waitForFunction(()=>document.querySelector('#send').dataset.modelReady==='true');
 assert.equal(await workPage.locator('#model option[value="llama8b"]').count(),0,'unconfigured legacy models must stay hidden');assert.equal(await workPage.locator('#model option[value="chat_granite"]').count(),1,'configured Chat model stays visible');assert.equal(await workPage.locator('#model option[value="cf_gptoss120"]').count(),0,'Code models must never appear in Chat');
 assert.equal(desktopRequests.length,0,'Opening the site must not probe local services');
 await workPage.locator('#message').fill('Chat draft');await openModePicker(workPage);await workPage.locator('#workspace-tab').click();
 assert.equal(await workPage.locator('#workspace-tab').getAttribute('aria-pressed'),'true');assert.equal(await workPage.locator('#workspace-panel').isVisible(),true);assert.equal(await workPage.locator('#model').isVisible(),false);assert.equal(await workPage.locator('#message').inputValue(),'');
 await workPage.locator('#message').fill('Work draft');await openModePicker(workPage);await workPage.locator('#chat-tab').click();assert.equal(await workPage.locator('#message').inputValue(),'Chat draft');assert.equal(await workPage.locator('#workspace-panel').isVisible(),false);assert.equal(await workPage.locator('#toolbox').isVisible(),false);
 await openModePicker(workPage);await workPage.locator('#workspace-tab').click();assert.equal(await workPage.locator('#message').inputValue(),'Work draft');await openModePicker(workPage);await workPage.locator('#chat-tab').click();
 await workPage.locator('#open-downloads').click();assert.equal(await workPage.locator('#download-hub').isVisible(),true);await workPage.locator('#hub-desktop').click();await workPage.locator('#desktop-models').waitFor({state:'visible'});await workPage.locator('.desktop-setup > summary').click();
 assert.equal(await workPage.locator('#desktop-model option').count(),6);assert.match(await workPage.locator('#desktop-origin').innerText(),/OLLAMA_ORIGINS=https:\/\/malguard.site/);assert.equal(desktopRequests.length,0,'Opening catalog must not connect or download');
 await workPage.locator('#desktop-model').selectOption('native_deepseek671');assert.match(await workPage.locator('#desktop-command').innerText(),/ollama pull deepseek-r1:671b/);assert.match(await workPage.locator('#desktop-model-info').innerText(),/404 GB/);
 assert.equal(await workPage.locator('#desktop-download').isDisabled(),true,'require specs before desktop download');
 await workPage.locator('#desktop-ram-gb').fill('16');await workPage.locator('#desktop-free-gb').fill('100');
 assert.equal(await workPage.locator('#desktop-compat-state').getAttribute('data-status'),'blocked');
 assert.equal(await workPage.locator('#desktop-download').isDisabled(),true,'404 GB cannot be downloaded to 100 GB free disk');

 await workPage.locator('#desktop-model').selectOption('native_qwen8');assert.equal(await workPage.locator('#desktop-compat-state').getAttribute('data-status'),'eligible');assert.equal(await workPage.locator('#desktop-download').isDisabled(),false,'small model may be considered after safe user-entered specs');await workPage.locator('#desktop-connect').click();await workPage.getByText('Connected. Installed models are available in the chat model picker.',{exact:true}).waitFor();
 assert.deepEqual(desktopRequests.map(r=>r.path),['/api/tags']);await workPage.locator('#desktop-models button[value="close"]').click();assert.equal(await workPage.locator('#model').inputValue(),'native_qwen8');
 const beforeNative=requests;await workPage.locator('#message').fill('A private desktop question');await workPage.locator('#send').click();await workPage.getByText('Private desktop reply',{exact:true}).waitFor();assert.equal(requests,beforeNative);assert.deepEqual(desktopRequests.map(r=>r.path),['/api/tags','/api/chat']);assert.equal(desktopRequests[1].body.model,'qwen3:8b');
 await openModePicker(workPage);await workPage.locator('#workspace-tab').click();assert.equal(await workPage.getByText('Private desktop reply',{exact:true}).count(),0,'Workspace has its own conversation');await openModePicker(workPage);await workPage.locator('#chat-tab').click();assert.equal(await workPage.getByText('Private desktop reply',{exact:true}).count(),1);
 assert.ok(await workPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await workContext.close();console.log('PASS dedicated Workspace, independent drafts/history, six desktop models and explicit local-only connection/chat');
 const samsungContext=await browser.newContext({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (Linux; Android 16; SM-S928B) AppleWebKit/537.36 SamsungBrowser/29.0 Mobile Safari/537.36'});
 await skipWelcome(samsungContext);
 await samsungContext.route('**/*',r=>isModelsRoute(r)?gatewayFixture(r):isCFRoute(r)?cfFixture(r):new URL(r.request().url()).origin===base?r.continue():r.abort());
 const samsungPage=await samsungContext.newPage();await samsungPage.goto(base+'/ai/');await samsungPage.locator('#open-downloads').click();await samsungPage.locator('#hub-desktop').click();
 await samsungPage.locator('#desktop-models').waitFor({state:'visible'});
 assert.equal(await samsungPage.locator('#desktop-model option').count(),6);
 await samsungPage.locator('#desktop-ram-gb').fill('512');await samsungPage.locator('#desktop-free-gb').fill('1000');
 assert.equal(await samsungPage.locator('#desktop-compat-state').getAttribute('data-status'),'blocked');
 assert.equal(await samsungPage.locator('#desktop-download').isDisabled(),true,'Samsung mobile must never offer Ollama download even with unrealistic specs');
 assert.match(await samsungPage.locator('#desktop-compat-state').innerText(),/phones or tablets/);
 await samsungContext.close();console.log('PASS Samsung Android Ollama incompatibility and visible small-model alternative');



 const quotaContext=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await skipWelcome(quotaContext);
 const quotaPage=await quotaContext.newPage(),resetAt=new Date(Date.now()+3600000).toISOString();
 const quotaModel={limitTokens:20000,usedTokens:2400,limitMessages:30,usedMessages:4,contextTokens:8000};
 const brandedModels=Object.fromEntries(['workers_ai:@cf/ibm-granite/granite-4.0-h-micro','workers_ai:@cf/openai/gpt-oss-20b','workers_ai:@cf/openai/gpt-oss-120b','gemini:gemini-3.8-flash','workers_ai:@cf/google/gemma-4-26b-a4b-it','openrouter:qwen/qwen3-30b-a3b:free','openrouter:nvidia/nemotron-3-ultra-550b-a55b:free','unrecognized:unknown-model'].map(k=>[k,{...quotaModel}]));
 let exhausted=false;const quota=()=>({limitTokens:1000000,usedTokens:exhausted?40000:12000,remainingTokens:exhausted?960000:988000,resetAt,windows:{day:{limitTokens:40000,usedTokens:exhausted?40000:4000,remainingTokens:exhausted?0:36000,resetAt},week:{limitTokens:250000,usedTokens:exhausted?40000:12000,remainingTokens:exhausted?210000:238000,resetAt}},models:brandedModels});
 await quotaContext.route('**/*',r=>{const url=new URL(r.request().url());if(url.origin===MODELS_ORIGIN){const headers={'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});if(url.pathname==='/api/public-models')return r.fulfill({contentType:'application/json',headers,body:JSON.stringify({models:gatewayModels,accountQuota:{enabled:true}})});if(url.pathname==='/api/account-usage')return r.fulfill({contentType:'application/json',headers,body:JSON.stringify(quota())});if(url.pathname==='/api/public-model-chat'){exhausted=true;return r.fulfill({status:429,contentType:'application/json',headers,body:JSON.stringify({error:'quota_exhausted',usage:{...quota(),blocked:[{window:'day',resetAt}]}})});}return r.abort()}return isCFRoute(r)?cfFixture(r):url.origin===base?r.continue():r.abort()});
 await quotaPage.goto(base+'/ai/');await quotaPage.locator('#usage-entry').click();await quotaPage.locator('.mg-usage-dialog[open] .mg-usage-ring').first().waitFor();assert.equal(await quotaPage.locator('.mg-usage-dialog[open] .mg-usage-ring').count(),3);assert.match(await quotaPage.locator('.mg-usage-dialog[open] .mg-usage-ring strong').first().innerText(),/90%/);assert.equal(await quotaPage.locator('.mg-usage-dialog[open] .mg-ring-value').first().getAttribute('stroke-dasharray'),'90 10');assert.equal(await quotaPage.locator('.mg-liquid').count(),0);
 const brandRows=quotaPage.locator('.mg-usage-dialog[open] .mg-model-name');
 assert.deepEqual(await brandRows.allTextContents(),['Granite','GPT-OSS','GPT-OSS','Gemini','Gemma','Qwen','Nemotron','Other model']);
 assert.deepEqual(await quotaPage.locator('.mg-model-variant').allTextContents(),['20B','120B']);
 assert.equal(await quotaPage.locator('.mg-model-mark svg use').count(),7);
 assert.equal(await quotaPage.locator('.mg-model-fallback').count(),1);
 assert.equal(await quotaPage.locator('.mg-model-mark svg use').first().getAttribute('href'),'./model-brand-icons.svg?v=20261202#ibm');
 assert.ok(!(await quotaPage.locator('.mg-usage-models').innerText()).includes('@cf/'));
 await quotaPage.waitForFunction(()=>[...document.querySelectorAll('.mg-model-mark svg use')].every(e=>e.getBBox().width>0));
 console.log('PASS model family branding, local logos and unknown-model fallback');
 // Explicit app theme must win over the device's opposite preference.
 for(const [appTheme,osTheme,expected] of [['dark','light','rgb(16, 16, 16)'],['light','dark','rgb(250, 249, 245)']]){
  await quotaPage.emulateMedia({colorScheme:osTheme});
  const palette=await quotaPage.evaluate(theme=>{const root=document.documentElement;root.dataset.theme=theme;root.classList.remove('theme-light','theme-dark');root.classList.add('theme-'+theme);const d=document.querySelector('.mg-usage-dialog[open]');const card=d.querySelector('.mg-usage-tile');const text=d.querySelector('.mg-usage-count');return {background:getComputedStyle(d).backgroundColor,card:getComputedStyle(d.querySelector('.mg-model-section')).backgroundColor,text:getComputedStyle(text).color,scheme:getComputedStyle(d).colorScheme};},appTheme);
  assert.equal(palette.background,expected);assert.equal(palette.scheme,appTheme);assert.equal(palette.card,appTheme==='dark'?'rgb(24, 24, 26)':'rgb(255, 255, 255)');assert.equal(palette.text,appTheme==='dark'?'rgb(245, 245, 245)':'rgb(20, 20, 19)');
 }
 console.log('PASS Usage follows explicit app theme independently of OS preference');
 await quotaPage.locator('.mg-usage-head button').click();
 await grantModelConsent(quotaPage);await quotaPage.locator('#message').fill('Quota test');await quotaPage.locator('#send').click();await quotaPage.locator('.mg-quota-lock').waitFor({state:'visible'});assert.equal(await quotaPage.locator('#composer').isVisible(),false);assert.equal(await quotaPage.locator('.mg-quota-lock .mg-usage-ring').count(),3);assert.equal(await quotaPage.locator('.mg-quota-lock .is-limited').count(),1);assert.match(await quotaPage.locator('.mg-quota-lock .mg-reset-countdown').first().innerText(),/\d\d:\d\d:\d\d/);
 assert.equal(await quotaPage.locator('.mg-quota-lock .mg-ring-value').first().getAttribute('stroke-dasharray'),'0 100');assert.equal(await quotaPage.locator('.mg-quota-lock .mg-ring-value').first().evaluate(e=>getComputedStyle(e).visibility),'hidden');
 // Isolate the actual UI module for fresh, partial and exhausted snapshots.
 await quotaPage.evaluate(async()=>{const {createUsageView}=await import('/ai/usage-view.mjs?v=20261202-brands');document.querySelector('.mg-usage-dialog')?.remove();const resetAt=new Date(Date.now()+3600000).toISOString();let usage;const v=createUsageView({locale:()=>'en',getUsage:()=>usage,refresh:async()=>{},hasSession:()=>true,getModel:()=>({cloud:true}),changeModel:()=>{}});try{for(const p of [100,50,0]){const w={limitTokens:100,usedTokens:100-p,remainingTokens:p,resetAt};usage={...w,windows:{day:w,week:w},models:{}};v.confirmed();document.getElementById('usage-entry').click();const ring=document.querySelector('.mg-usage-dialog[open] .mg-ring-value');if(ring.getAttribute('stroke-dasharray')!==p+' '+(100-p)||getComputedStyle(ring).visibility!==(p===0?'hidden':'visible'))throw Error('Incorrect remaining ring at '+p+'%');}}finally{v.destroy();}});
 await quotaContext.close();console.log('PASS shared usage remaining progress rings and daily limit composer replacement');
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
