import assert from 'node:assert/strict';
import express from 'express';
import {fileURLToPath} from 'node:url';
import {chromium,launchOptions} from './browser-runtime.mjs';
import {closeSettings} from './ai-navigation-helpers.mjs';
import {locationModeKey} from '../ai/local-context.mjs';

const web=express(),root=fileURLToPath(new URL('../',import.meta.url));
const weather=[];
web.get('/api/game-scam-guard/auth/status',(_,res)=>res.json({configured:true,persistentAccounts:true}));
web.post('/api/game-scam-guard/auth/session',(_,res)=>res.json({
 email:'fixture@example.com',username:'fixture',expiresAt:Date.now()+600000
}));
web.post('/api/local-weather',express.json(),(req,res)=>{
 weather.push(req.body);
 res.json({temperature:12,humidity:43,wind:2,validAt:'2026-12-05T12:00Z'});
});
web.use(express.static(root));
const server=web.listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
const base=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
 browser=await chromium.launch(launchOptions('chromium'));
 for(const width of [390,1280]){
  weather.length=0;
  const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await context.addInitScript(()=>{
   localStorage.setItem('malguard.ai.welcome.v3','seen');
   localStorage.setItem('malguard.ai.session.v1','synthetic-session');
   window.qaGeo=0;
   Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(done){
    window.qaGeo++;
    done({coords:{latitude:35.689214,longitude:51.389017}});
   }}});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(7500);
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
  assert.equal(await locates(),0);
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
  assert.equal(await consent.isVisible(),false);
  assert.equal(await locates(),2);
  await page.locator('#top-settings').click();
  await page.locator('#pro-tab-data').click();
  await page.locator('#location-mode').selectOption('off');
  await closeSettings(page);
  await ask('الان ساعت چنده؟',true);
  await expected(/دستگاه/);
  assert.equal(await key(),'off');
  assert.equal(await locates(),2);
  assert.equal(weather.length,2);
  await context.close();
  console.log(`PASS location consent end-to-end at ${width}px`);
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
