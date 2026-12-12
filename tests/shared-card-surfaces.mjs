import assert from 'node:assert/strict';
import {chromium,launchOptions} from './browser-runtime.mjs';
import {stat} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const origin='https://malguard-card-fixture.test', root=resolve('_site');
const browser=await chromium.launch(launchOptions('chromium'));
const routes=[
 ['/game-scam-guard.html','.platform-option','.platform-art'],
 ['/gta-guard.html','.platform-option','.platform-art'],
 ['/ai-product.html','.ai-platform-card','.ai-platform-art'],
 ['/gamescam-guard-android.html#install','.android-card,#install,.android-steps li'],
 ['/ai/help/','main details'],
 ['/download.html','.release-card,.release-steps li'],
 ['/products.html','#preview-document'],
 ['/workspace/','.mg-workspace .card']
];
try{
 for(const width of (process.env.CARD_FOCUS?[390]:[390,1280]))for(const theme of ['light','dark']){
  const light=theme==='light';
  const base=light?'rgb(237, 243, 230)':'rgb(29, 36, 24)';
  const accent=light?'rgb(102, 140, 39)':'rgb(120, 169, 44)';
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(t=>localStorage.setItem('malguard-theme',t),theme);
  await context.route('**/*',async r=>{
   const req=r.request(),url=new URL(req.url());
   if(url.origin!==origin||req.method()!=='GET'||['image','media'].includes(req.resourceType()))return r.abort();
   let file=resolve(root,'.'+decodeURIComponent(url.pathname));
   if(file!==root&&!file.startsWith(root+sep))return r.abort();
   try{
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    return await r.fulfill({path:file});
   }catch{return r.fulfill({status:404,body:'Not in public build'});}
  });
  const page=await context.newPage();
  for(const [path,cards,art] of routes){
   assert.equal((await page.goto(origin+path,{waitUntil:'domcontentloaded'})).status(),200,path);
   await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
   const collection=page.locator(cards);assert.ok(await collection.count(),path);
   for(const loc of await collection.all()){
    const s=await loc.evaluate(el=>{const x=getComputedStyle(el);return {background:x.backgroundColor,image:x.backgroundImage,shadow:x.boxShadow};});
    assert.equal(s.background,base,path+' card background should be phosphor-tinted');
    assert.match(s.image,/linear-gradient/,path+' has a tinted surface gradient');
    assert.notEqual(s.shadow,'none',path+' has a shadow');
   }
   if(art)for(const loc of await page.locator(art).all()){
    const gradient=await loc.evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.ok(gradient.includes(accent),path+' artwork has the phosphor glow: '+gradient);
   }
   if(path==='/ai/help/'){
    const summary=page.getByText('Install MalGuard AI on iPhone or iPad',{exact:true});
    await summary.click();
    assert.equal(await summary.locator('..').getAttribute('open'),'');
   }
   if(path.startsWith('/gamescam-guard-android'))assert.ok(await page.locator('a[href*=".apk"]').count(),'Signed APK link remains available');
  }
  console.log(`PASS ${theme} ${width}px: ${routes.length} public routes, device art, install/download guidance and card surfaces`);
  await context.close();
 }
}finally{await browser.close()}
