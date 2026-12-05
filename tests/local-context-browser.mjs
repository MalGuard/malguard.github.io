import assert from 'node:assert/strict';
import express from 'express';
import {fileURLToPath} from 'node:url';
import {chromium,launchOptions} from './browser-runtime.mjs';
import {closeSettings} from './ai-navigation-helpers.mjs';
import {locationModeKey} from '../ai/local-context.mjs';

const web=express(),root=fileURLToPath(new URL(process.env.MG_QA_BUILT==='1'?'../_site/':'../',import.meta.url));
const weather=[];
web.get('/api/game-scam-guard/auth/status',(_,res)=>res.json({configured:true,persistentAccounts:true}));
web.post('/api/game-scam-guard/auth/session',(_,res)=>res.json({
 email:'fixture@example.com',username:'fixture',expiresAt:Date.parse('2026-12-06T00:00Z')
}));
web.post('/api/local-weather',express.json(),(req,res)=>{
 weather.push(req.body);
 const current={temperature:12,humidity:43,wind:2,validAt:'2026-12-05T20:00Z',condition:'clear'};
 res.json({...current,hours:[current,{temperature:6,humidity:60,wind:4,validAt:'2026-12-05T21:00Z',condition:'rain',rainMm:1.2,periodHours:1},{temperature:15,humidity:70,wind:5,validAt:'2026-12-06T09:00Z',condition:'clear'}]});
});
web.use(express.static(root));
const server=web.listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
const base=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
 browser=await chromium.launch(launchOptions('chromium'));
 for(const width of [390,834,1280]){
  weather.length=0;
  const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const uiFa=width<1000;
  await context.addInitScript(({fa,theme})=>{
   localStorage.setItem('malguard.ai.welcome.v3','seen');
   localStorage.setItem('malguard.ai.session.v1','synthetic-session');
   if(fa)localStorage.setItem('malguard.ai.locale.v1','fa');
   localStorage.setItem('malguard-theme',theme);
   window.qaGeo=0;
   Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(done,fail){
    window.qaGeo++;
    if(window.qaBlockGeo){fail({code:Number(window.qaBlockGeo)});return;}
    done({coords:{latitude:35.689214,longitude:51.389017}});
   }}});
  },{fa:uiFa,theme:width===834?'light':'dark'});
  const page=await context.newPage();
  const scripts=new Set();
  page.on('request',req=>{if(req.resourceType()==='script'&&new URL(req.url()).origin===base)scripts.add(req.url());});
  page.setDefaultTimeout(7500);
  await page.clock.setFixedTime(new Date('2026-12-05T20:20Z'));
  const localReply=page.locator('.local-context-card').last();
  const consent=page.locator('#location-consent');
  const ask=async(msg,reply=false)=>{
   const count=await page.locator('.local-context-card').count();
   await page.locator('#message').fill(msg);
   await page.locator('#composer').evaluate(form=>form.requestSubmit());
   if(reply)await page.waitForFunction(count=>document.querySelectorAll('.local-context-card').length===count+1,count);
   else await consent.waitFor({state:'visible'});
  };
  const expected=async re=>{
   await page.waitForFunction(()=>document.querySelector('#conversation').getAttribute('aria-busy')==='false');
   await localReply.waitFor();
   assert.match(await localReply.innerText(),re);
  };
  const key=()=>page.evaluate(k=>localStorage.getItem(k),locationModeKey);
  const locates=()=>page.evaluate(()=>window.qaGeo);
  const start=async()=>{
   await page.goto(base+'/ai/',{waitUntil:'domcontentloaded'});
   await page.locator('#message').waitFor();
   await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
  };
  await start();
  if(process.env.MG_QA_COUNT==='1'){
   const data={scriptResources:scripts.size,appBundles:[...scripts].filter(u=>u.includes('/app-entry-')).length};
   assert.equal(data.appBundles,process.env.MG_QA_BUILT==='1'?1:0);
   assert.ok(scripts.size>0);
   console.log(`Startup scripts at ${width}px: ${JSON.stringify(data)}`);
  }
  assert.equal(await locates(),0);
  await page.locator('#top-settings').click();
  await page.getByRole('tab',{name:uiFa?'گزارش‌ها':'Reports',exact:true}).click();
  assert.equal(await page.locator('#pro-pane-reports .feedback-card').count(),3);
  assert.match(await page.locator('#pro-pane-reports').innerText(),uiFa?/۳۵ به ۸/:/35 to 8/);
  assert.match(await page.locator('#pro-pane-reports').innerText(),uiFa?/قوی‌تر/:/choose|stronger model/i);
  await page.locator('#feedback-try-weather').click();
  await page.waitForFunction(text=>document.querySelector('#message').value===text,uiFa?'فردا بارون میاد؟':'Will it rain tomorrow?');
  assert.equal(await locates(),0);
  assert.equal(await consent.isVisible(),false);
  assert.equal(weather.length,0);
  await page.locator('#open-downloads').click();
  assert.match(await page.locator('#model-download-tip-title').innerText(),uiFa?/جواب دقیق‌تر/:/Need a stronger answer/);
  assert.equal(await page.locator('#download-hub a[href="/ai/help/#choosing-model"]').count(),1);
  await page.locator('#download-hub button[value=close]').click();
  await ask('سلام میشه ببینی ساعت چنده الان');
  assert.equal(await locates(),0);
  await consent.locator('#location-allow').click();
  await expected(/Asia\/Tehran/);
  assert.equal(await key(),null);
  await ask('الان ساعت چنده؟');
  await consent.locator('#location-decline').click();
  await expected(/دستگاه/);
  assert.equal(await locates(),1);
  await ask('آب و هوای اینجا الان');
  await consent.locator('#location-always').click();
  await expected(/MET Norway/);
  assert.equal(await key(),'always');
  assert.deepEqual(weather,[{lat:35.7,lon:51.4}]);
  await start();
  assert.equal(await locates(),0);
  await ask('الان ساعت چنده؟',true);
  await expected(/Asia\/Tehran/);
  await ask('هوا اینجا چطوره؟',true);
  await expected(/MET Norway/);
  await ask('فردا بارون میاد ؟',true);
  await expected(/فردا[\s\S]*باران پیش‌بینی می‌شود[\s\S]*۰۰:۳۰/u);
  await ask('پیش‌بینی هوای سه روز آینده رو بگو',true);
  await expected(/فردا[\s\S]*۶ تا ۱۵[\s\S]*درجهٔ سانتی‌گراد/u);
  await ask('آلودگی هوا اینجا چقدره؟',true);
  await expected(/شاخص کیفیت هوا نمی‌دهد/u);
  assert.equal(await consent.isVisible(),false);
  assert.equal(await locates(),4);
  await page.locator('#top-settings').click();
  await page.locator('#pro-tab-permissions').click();
  await page.locator('#location-mode').selectOption('off');
  await closeSettings(page);
  await ask('الان ساعت چنده؟',true);
  await expected(/دستگاه/);
  assert.equal(await key(),'off');
  assert.equal(await locates(),4);
  assert.equal(weather.length,4);
  await page.locator('#top-settings').click();
  await page.locator('#pro-tab-permissions').click();
  assert.equal(await page.locator('#location-browser-test').isDisabled(),true);
  await page.locator('#location-mode').selectOption('always');
  await page.evaluate(()=>{window.qaBlockGeo=true;});
  await page.locator('#location-browser-test').click();
  assert.match(await page.locator('#location-browser-status').innerText(),uiFa?/مرورگر اجازه/:/browser blocked/i);
  assert.equal(await key(),'ask');
  await page.evaluate(()=>{window.qaBlockGeo=false;});
  await page.locator('#location-browser-test').click();
  assert.match(await page.locator('#location-browser-status').innerText(),uiFa?/مرورگر اجازه داد/:/Browser access worked/i);
  assert.equal(weather.length,4);
  await closeSettings(page);
  await ask('من کجام؟');
  await consent.locator('#location-decline').click();
  await expected(/اجازهٔ موقعیت ندادی/);
  await ask('من کجام؟');
  await consent.locator('#location-allow').click();
  await expected(/Asia\/Tehran/);
  assert.equal(await key(),'ask');
  await page.evaluate(()=>{window.qaBlockGeo=2;});
  await ask('هوای فردا چطوره');
  await consent.locator('#location-allow').click();
  await expected(/موقعیت دستگاه در دسترس نبود/);
  const positionCalls=await locates();
  await ask('تهران',true);
  await expected(/پیش‌بینی هوا[\s\S]*تهران/);
  assert.match(await localReply.innerText(),/فردا[\s\S]*۶ تا ۱۵[\s\S]*درجهٔ سانتی‌گراد/u);
  assert.equal(await locates(),positionCalls);
  assert.equal(await consent.isVisible(),false);
  assert.deepEqual(weather.at(-1),{lat:35.7,lon:51.4});
  const card=localReply.locator('.wx-card');
  assert.equal(await card.getAttribute('dir'),'rtl');
  assert.equal(await card.getAttribute('lang'),'fa');
  assert.deepEqual(await card.locator('.wx-sources a bdi').allTextContents(),['MET Norway','GeoNames']);
  assert.match(await card.locator('.wx-primary .wx-number').innerText(),/۶ تا ۱۵/u);
  assert.match(await card.locator('.wx-signal-copy strong').innerText(),/باران پیش‌بینی می‌شود/u);
  assert.match(await card.locator('.wx-signal-copy p').innerText(),/۰۰:۳۰/u);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.equal(await card.evaluate(node=>node.scrollWidth>node.clientWidth),false);
  if(process.env.MG_QA_SCREENSHOTS){
   await page.setViewportSize({width,height:1100});
   await start();
   await ask('هوای فردای تهران چطوره؟',true);
   await expected(/پیش‌بینی هوا[\s\S]*تهران/);
   assert.equal(await card.locator('svg').count(),1);
   const path=process.env.MG_QA_SCREENSHOTS+'/MalGuard-Weather-'+width+'.png';
   await card.screenshot({path,animations:'disabled',scale:'css'});
  }
  await context.close();
  console.log(`PASS location consent end-to-end at ${width}px`);
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
