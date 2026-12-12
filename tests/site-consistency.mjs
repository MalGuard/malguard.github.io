import assert from 'node:assert/strict';import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';import {chromium,launchOptions} from './browser-runtime.mjs';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:8790',files=[];const routes=[];for(const dir of ['.','ai','ios-preview','research','release'])for(const entry of await readdir(dir,{withFileTypes:true}))if(entry.isFile()&&entry.name.endsWith('.html'))files.push((dir==='.'?'':dir+'/')+entry.name);
for(const file of files){if(/^(services|tools|code-preview|qa-benchmark|\.github)\//.test(file))continue;const source=await readFile(file,'utf8');if(source.includes('http-equiv="refresh"'))continue;routes.push(file);}
const browser=await chromium.launch(launchOptions('chromium')),results=[];
try{for(const width of [390,1280]){const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',ignoreHTTPSErrors:base==='https://127.0.0.1:8443'});await context.addInitScript(()=>{if(window===window.top)localStorage.setItem('malguard.ai.welcome.v3','seen');});await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());const page=await context.newPage();
for(const route of routes){console.log('Checking',width,route);const errors=[];const onError=e=>errors.push(e.message);page.on('pageerror',onError);try{assert.equal((await page.goto(base+'/'+route,{waitUntil:'domcontentloaded',timeout:20000})).status(),200);if(route==='ai/index.html'){assert.equal(await page.locator('#mg-report-launcher').count(),0,'Standalone MalGuard AI must not have a floating report overlay');assert.equal(await page.locator('.header-actions a[href="/ai/help/"]').count(),1,'MalGuard AI offers Help Center in its header');}else{if(route==='index.html'&&width<=740){
 const demo=page.locator('#product-demo');
 const launcher=page.locator('#mg-report-launcher');
 await launcher.waitFor({state:'attached',timeout:8000});
 await demo.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await demo.locator('xpath=self::*[@data-demo-in-view]').waitFor();
 await launcher.waitFor({state:'hidden',timeout:8000});
 const menu=page.locator('.home-menu summary');
 await menu.click();
 const report=page.locator('.home-menu nav a[href="/report.html"]');
 await report.waitFor({state:'visible'});
 await page.keyboard.press('Escape');
 await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
 }await page.locator('#mg-report-launcher').waitFor({state:'visible',timeout:8000});assert.equal(await page.locator('#mg-report-launcher a').getAttribute('href'),'/report.html?kind=bug');}assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');if(route==='ai/index.html')assert.equal(await page.locator('#thinking-toggle').count(),1,'Standalone AI must expose its own Thinking toggle');assert.deepEqual(errors,[]);results.push({route,width,passed:true});}catch(e){results.push({route,width,passed:false,error:e.message});}page.off('pageerror',onError);if(results.length%10===0)console.log('Checked',results.length,'page profiles');}
await page.goto(base+'/report.html');await page.locator('#mg-report-launcher button').click();assert.equal(await page.locator('#mg-report-launcher a').isVisible(),false);await page.goto(base+'/about.html');assert.equal(await page.locator('#mg-report-launcher a').isVisible(),false);await page.locator('#mg-report-launcher button').click();assert.equal(await page.locator('#mg-report-launcher a').isVisible(),true);await context.close();}}
finally{await browser.close();}
await mkdir('test-results',{recursive:true});await writeFile('test-results/site-consistency.json',JSON.stringify(results,null,2));console.log(JSON.stringify({pages:routes.length,checks:results.length,failures:results.filter(r=>!r.passed)}));assert.ok(results.every(r=>r.passed));
