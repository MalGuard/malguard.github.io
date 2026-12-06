import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import express from 'express';
import {chromium,launchOptions} from './browser-runtime.mjs';

const root=resolve(process.env.MG_SPEED_ROOT||'_site'), baseline=process.env.MG_SPEED_BASELINE;
const app=express();
app.get('/api/game-scam-guard/auth/status',(_,res)=>res.json({configured:true,persistentAccounts:true}));
app.use(express.static(root,{maxAge:60000}));
const server=app.listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch(launchOptions('chromium'));
let prior;
try {
 if(baseline) {
  prior=express().use(express.static(baseline)).listen(0,'127.0.0.1');
  await new Promise(r=>prior.once('listening',r));
 }
 const warm=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await warm.newPage(), requests=[];
 page.on('request',req=>requests.push(req.url()));
 await page.goto(origin+'/');
 assert.equal(requests.filter(x=>x.endsWith('/workspace/')).length,0);
 const link=page.locator('a[href="/workspace/"]:visible').first();
 await link.hover();
 await page.locator('link[rel="prefetch"][href$="/workspace/"]').waitFor({state:'attached'});
 await link.click();
 await page.waitForURL(origin+'/workspace/');
 assert.ok(await page.locator('main h1').first().isVisible());
 await warm.close();
 for(const light of ['light','dark']){
  const phones=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,colorScheme:light});
  await phones.addInitScript(()=>localStorage.setItem('malguard.ai.welcome.v3','seen'));
  const phone=await phones.newPage();
  const skip=/\/assets\/precision\/(preflight\.js|stars\.svg|obsidian-space\.webp)(\?|$)/;
  const paths=['/download.html','/about.html','/scan-url.html','/products.html','/ai/','/'];
  for(const path of paths){
   const requests=[];
   const onRequest=r=>requests.push(r.url());
   phone.on('request',onRequest);
   const response=await phone.goto(origin+path,{waitUntil:'load'});
   assert.equal(response.status(),200,path);
   await phone.locator(path==='/ai/'?'#entry-title':'main h1').first().waitFor({state:'visible',timeout:7000});
   const bg=await phone.evaluate(()=>getComputedStyle(document.body).backgroundImage);
   const count=requests.filter(u=>skip.test(u)).length;
   if(['/download.html','/about.html','/scan-url.html'].includes(path)) {
    assert.equal(count,0);
    if(prior){
     const old=await phones.newPage(),before=[];
     old.on('request',r=>before.push(r.url()));
     await old.goto('http://127.0.0.1:'+prior.address().port+path);
     assert.equal(await old.evaluate(()=>getComputedStyle(document.body).backgroundImage),bg);
     console.log(light,path,before.filter(u=>skip.test(u)).length+' → '+count+' legacy startup requests');
     await old.close();
    }
   }
   phone.off('request',onRequest);
  }
  await phone.locator('a[href="/workspace/"]:visible').first().tap();
  await phone.waitForURL(origin+'/workspace/');
  assert.ok(await phone.locator('main h1').first().isVisible());
  await phones.close();
 }
 const simple=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
 const plain=await simple.newPage();
 await plain.goto(origin+'/download.html');
 assert.ok(await plain.locator('main h1').first().isVisible());
 assert.notEqual(await plain.locator('main h1').first().evaluate(h=>getComputedStyle(h).color),'rgba(0, 0, 0, 0)');
 await simple.close();
 console.log('PASS safe public prefetch, native navigation, signup gate, visible content without JS, mobile in day and night');
} finally {await browser.close();server.close();prior?.close();}
