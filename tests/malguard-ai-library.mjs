import {openModePicker,grantModelConsent} from './ai-navigation-helpers.mjs';
import assert from 'node:assert/strict';
import express from 'express';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium,launchOptions} from './browser-runtime.mjs';
const app=express(),stores=new Map();app.use(express.json());
app.get('/api/malguard-ai/status',(_,res)=>res.json({enabled:true,tools:{},model:{state:'configured',defaultModel:'cf_gptoss120',models:[{id:'cf_gptoss120',label:'Strong model',state:'configured'}]}}));
app.all('/api/game-scam-guard/auth/:action',(req,res)=>{
 const action=req.params.action;if(action==='status')return res.json({configured:true,persistentAccounts:true});if(action==='password')return res.json({sessionToken:`synthetic-${req.body.email}`});if(action==='session')return res.json({email:req.body.sessionToken.replace('synthetic-',''),username:'test_account',expiresAt:Date.now()+60000});res.status(400).json({});
});
const gated=new Set(),releaseLoad=new Map(),failWrite=new Set();
app.all('/api/malguard-library',async(req,res)=>{
 const token=req.headers.authorization;
 if(req.method==='GET'&&token?.includes('a-390@'))res.set('X-MalGuard-Chat-Limit','100');
 if(!token)return res.status(401).json({});
 if(req.method==='POST'){
  if(failWrite.delete(token))return res.status(503).json({error:'library_unavailable'});
  stores.set(token,structuredClone(req.body));return res.json({saved:true});
 }
 if(gated.delete(token))await new Promise(resolve=>releaseLoad.set(token,resolve));
 res.json(stores.get(token)||{chats:[],notes:[]});
});
app.post('/api/malguard-ai/chat',(_,res)=>res.type('application/x-ndjson').send(JSON.stringify({result:{generated:{text:'Synthetic saved answer',provider:'fixture',model:'fixture'}}})+'\n'));
app.use(express.static(fileURLToPath(new URL(process.env.MG_QA_BUILT==='1'?'../_site/':'../',import.meta.url))));const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base=`http://127.0.0.1:${server.address().port}`,browser=await chromium.launch(launchOptions('chromium'));
try{for(const width of [390,1280]){
 const context=await browser.newContext({viewport:{width,height:1000},hasTouch:width===390}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://models.malguard.site/**',route=>{
  const url=new URL(route.request().url());const headers={'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname==='/api/public-models')return route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify({models:[
   {id:'chat_granite',mode:'chat',label:'Granite Micro',provider:'workers_ai_rest',available:true},
   {id:'chat_flash',mode:'chat',label:'Flash-Lite',provider:'gemini',available:true},
   {id:'work_qwen',mode:'work',label:'Qwen3 30B',provider:'openrouter',available:true},
   {id:'work_gemma',mode:'work',label:'Gemma 4',provider:'gemini',available:true},
   {id:'code_ultra',mode:'code',label:'Nemotron Ultra',provider:'openrouter',available:true},
   {id:'code_super',mode:'code',label:'Nemotron Super',provider:'openrouter',available:true}
  ]})});
  if(url.pathname==='/api/public-model-chat'){assert.equal(route.request().headers().authorization,`Bearer synthetic-a-${width}@example.com`,'Library chat needs authenticated session');assert.equal(route.request().postDataJSON().consent?.modelShare,true);return route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify({text:'Synthetic saved answer',provider:'workers_ai_rest',model:'@cf/ibm-granite/granite-4.0-h-micro',modelId:'chat_granite',fallback:false})});}
  return route.abort();
 });await context.addInitScript(()=>{localStorage.setItem('malguard.ai.welcome.v3','seen');localStorage.setItem('malguard-language','fa');});
 await page.goto(base+'/ai/');await page.locator('#entry-gate').waitFor();assert.equal(await page.locator('#message').isVisible(),false);assert.equal(await page.locator('html').getAttribute('lang'),'en','legacy site language does not override English default');assert.equal(await page.locator('#language').isVisible(),false);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 async function rail(){if(!(await page.locator('#mode-toggle').isVisible()))await page.locator('#navigation-toggle').click();}
 async function login(email,{wait=true}={}){if(await page.locator('#entry-signin').isVisible())await page.locator('#entry-signin').click();else{if(await page.locator('.navigation-dismiss').isVisible())await page.locator('.navigation-dismiss').click();await page.locator('#account').click();}await page.getByLabel('Email address',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill('SyntheticPassword1');await page.locator('dialog.ai-account').getByRole('button',{name:'Sign in',exact:true}).click();await page.locator('#message').waitFor();if(wait)await page.locator('#save-state').filter({hasText:'Chat history is ready.'}).waitFor();}
 const token=`Bearer synthetic-a-${width}@example.com`;
 const old={id:'prior-chat',title:'Previous chat',updatedAt:Date.now()-86400000,archived:false,mode:'chat',messages:[{role:'user',text:'Previous message درباره كتاب'}]};
 const originals=width===390?[old,...Array.from({length:29},(_,i)=>({...old,id:`old-${i}`,title:`Earlier ${i+1}`,archived:true,messages:[{role:'user',text:'Separate synthetic message'}]}))]:[old];
 stores.set(token,{chats:originals,notes:[]});gated.add(token);
 await login(`a-${width}@example.com`,{wait:false});await rail();await openModePicker(page);assert.equal(await page.locator('#build-tab').isVisible(),true);await page.keyboard.press('Escape');await page.keyboard.press('Escape');if(width>760&&await page.locator('#mode-picker').getAttribute('open')!==null)await openModePicker(page);
 await grantModelConsent(page);
 let releaseTurn;const heldTurn=new Promise(resolve=>{releaseTurn=resolve;});
 await page.route('https://models.malguard.site/api/public-model-chat',async route=>{
  await heldTurn;
  return route.fallback();
 },{times:1});
 await page.locator('#message').fill('Explain synthetic persistence');await page.locator('#send').click();
 try{
  const title=page.locator('.history-title-pending .history-title-label').filter({hasText:'New chat'});
  await title.waitFor({state:'attached'});
  assert.equal(await title.evaluate(node=>getComputedStyle(node).animationName),'mg-history-title-pulse');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await title.evaluate(node=>getComputedStyle(node).animationName),'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('html').evaluate(node=>node.setAttribute('data-mg-less-motion',''));
  assert.equal(await title.evaluate(node=>getComputedStyle(node).animationName),'none');
  await page.locator('html').evaluate(node=>node.removeAttribute('data-mg-less-motion'));
 }finally{releaseTurn();}
 await page.getByText('Synthetic saved answer',{exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelector('#conversation').getAttribute('aria-busy')==='false');
 assert.equal(stores.get(token).chats.length,originals.length);assert.ok(releaseLoad.has(token));
 failWrite.add(token);releaseLoad.get(token)();
 await page.locator('.history-retry').click();
 await page.locator('#save-state').filter({hasText:'Saved to your account'}).waitFor();
 assert.equal(stores.get(token).chats.length,originals.length+1);
 assert.deepEqual(stores.get(token).chats.slice(0,originals.length),originals);
 await rail();assert.equal(await page.locator('.history-row').count(),2);
 const row=page.locator('.history-row').filter({hasText:'Guide: synthetic persistence'});
 assert.equal(await row.locator('.history-title-label').count(),0);
 assert.ok(Number(await row.locator('.history-more').evaluate(el=>getComputedStyle(el).opacity))>0);
 await row.locator('.history-more').click();
 await page.getByRole('menuitem',{name:'Rename',exact:true}).click();
 await page.getByLabel('Rename chat',{exact:true}).fill('گفتگوی آزمایشی');
 await page.locator('.history-rename-dialog').getByRole('button',{name:'Save',exact:true}).click();
 await page.locator('#save-state').filter({hasText:'Saved to your account'}).waitFor();
 assert.equal(stores.get(token).chats.filter(c=>c.title==='گفتگوی آزمایشی').length,1);
 await page.locator('#manage-memory').click();await page.getByLabel('New memory').fill('Synthetic preference');await page.getByRole('button',{name:'Save memory',exact:true}).click();await page.getByRole('button',{name:'Close',exact:true}).click();await page.locator('#save-state').filter({hasText:'Saved to your account'}).waitFor();
 await page.reload();await page.waitForFunction(()=>document.querySelector('#send').dataset.modelReady==='true');
 // The account now restores on same-origin startup. Assert the original user
 // was restored without opening a new sign-in dialog or minting a new token.
 await page.locator('#message').waitFor({state:'visible'});
 assert.equal(await page.locator('#account').innerText(),'test_account');
 assert.equal(await page.evaluate(()=>localStorage.getItem('malguard.ai.session.v1')),`synthetic-a-${width}@example.com`);
 assert.equal(await page.locator('dialog.ai-account').count(),0);
 await page.locator('#save-state').filter({hasText:'Chat history is ready.'}).waitFor();
 await rail();assert.equal(await page.locator('.history-row').count(),2);
 const search=page.locator('#chat-search');
 await search.fill('saved answer');assert.equal(await page.locator('.history-row').count(),1);
 assert.equal(await page.locator('.history-open').innerText(),'گفتگوی آزمایشی');
 await search.fill('کتاب');assert.equal(await page.locator('.history-open').innerText(),'Previous chat');
 await search.fill('not-in-a-title-or-message');assert.equal(await page.locator('.history-row').count(),0);
 await search.fill('');await page.getByRole('button',{name:'گفتگوی آزمایشی',exact:true}).click();await page.getByText('Synthetic saved answer',{exact:true}).waitFor();await page.locator('#manage-memory').click();await page.getByText('Synthetic preference',{exact:false}).waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 await rail();await page.locator('#clear').click();
 assert.equal(await page.getByText('Synthetic saved answer',{exact:true}).count(),0);
 const greeting='سلام، حالت چطوره؟ فقط یک جملهٔ کوتاه فارسی بگو.';
 await page.locator('#message').fill(greeting);await page.locator('#send').click();
 await page.getByText('Synthetic saved answer',{exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelector('#conversation').getAttribute('aria-busy')==='false');
 await page.locator('#save-state').filter({hasText:'Saved to your account'}).waitFor();
 const latestChat=()=>stores.get(token).chats.find(c=>c.messages[0]?.text===greeting);
 assert.equal(latestChat()?.title,'');
 await rail();await page.getByRole('button',{name:'New chat',exact:true}).waitFor();
 if(await page.locator('.navigation-dismiss').isVisible())await page.locator('.navigation-dismiss').click();
 await page.locator('#message').fill('احتمال برداشتن توپ آبی چقدر است؟');await page.locator('#send').click();
 await page.waitForFunction(()=>document.querySelectorAll('#conversation article').length===2&&document.querySelector('#conversation').getAttribute('aria-busy')==='false');
 await page.locator('#save-state').filter({hasText:'Saved to your account'}).waitFor();
 assert.equal(latestChat()?.title,'احتمال برداشتن توپ آبی چقدر است');
 assert.equal(stores.get(token).chats.length,originals.length+2);assert.deepEqual(stores.get(token).chats.slice(0,originals.length),originals);
 if(await page.locator('.navigation-dismiss').isVisible())await page.locator('.navigation-dismiss').click();
 await page.locator('#top-settings').click();
 await page.locator('#pro-tab-account').click();await page.getByRole('button',{name:'Manage account',exact:true}).click();
 await page.getByRole('button',{name:'Sign out on this page',exact:true}).click();assert.equal(await page.locator('.history-row').count(),0);await login(`b-${width}@example.com`);await rail();assert.equal(await page.locator('.history-row').count(),0);assert.deepEqual(errors,[]);await mkdir('test-results',{recursive:true});await page.screenshot({path:`test-results/ai-sidebar-${width}.png`,fullPage:true});await context.close();console.log(`PASS navigation, English default, delayed history load, failed-write retry, placeholder, topic title, full-text search, rename, 30-chat cap upgrade with archived history, reload and account isolation at ${width}px`);
}}finally{await browser.close();server.close();}

