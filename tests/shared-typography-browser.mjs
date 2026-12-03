import assert from 'node:assert/strict';
import {chromium,launchOptions} from './browser-runtime.mjs';
import {readdir,readFile,stat} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const origin=new URL(process.argv[2]||'http://127.0.0.1:4840').origin;
assert.equal(new URL(origin).hostname,'127.0.0.1');
const browser=await chromium.launch(launchOptions('chromium'));
const built=resolve('_site');
const top=await readdir(built,{recursive:true});
const published=[];
for(const f of top){if(!f.endsWith('.html')||f==='code-preview/index.html')continue;if(/http-equiv=["']refresh/i.test(await readFile('_site/'+f,'utf8')))continue;published.push('/'+f)}
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:900},ignoreHTTPSErrors:true,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(()=>localStorage.setItem('malguard-theme','light'));
  await context.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());
   if(req.method()!=='GET'||['image','media'].includes(req.resourceType()))return r.abort();
   if(u.pathname.endsWith('/auth/status'))return r.fulfill({json:{configured:true,persistentAccounts:true}});
   if(u.pathname.endsWith('/api/malguard-ai/status'))return r.fulfill({json:{enabled:true,tools:{},model:{state:'configured',defaultModel:'auto',models:[]}}});
   if(u.origin!==origin)return r.abort();
   // Serve the immutable build directly: this isolates browser assertions
   // from transient loopback socket failures across the full route inventory.
   let file=resolve(built,'.'+decodeURIComponent(u.pathname));
   if(file!==built&&!file.startsWith(built+sep))return r.abort();
   try{
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    return await r.fulfill({path:file});
   }catch{return r.fulfill({status:404,body:'Not in public build'});}
  });
  const page=await context.newPage();
  const go=async path=>assert.equal((await page.goto(origin+path,{waitUntil:'domcontentloaded'})).status(),200,path);
  const css=loc=>loc.evaluate(el=>{const s=getComputedStyle(el);return {size:parseFloat(s.fontSize),line:parseFloat(s.lineHeight),track:s.letterSpacing,wrap:s.textWrapStyle,lang:el.closest('[lang]')?.lang};});
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'page must not overflow: '+page.url());
  await go('/');
  const home=await css(page.locator('#hero-title'));
  assert.ok(home.track!=='normal'&&Math.abs(parseFloat(home.track)/home.size)<=.05,'English hero tracking must not be excessively tight');
  await noOverflow();
  const headerFits=()=>page.locator('.home-nav .brand').evaluate(brand=>{
   const range=document.createRange();range.selectNodeContents(brand);
   const name=range.getBoundingClientRect();
   const actions=document.querySelector('.home-nav .home-actions').getBoundingClientRect();
   return name.right<=actions.left+1||name.bottom<=actions.top+1;
  });
  assert.equal(await headerFits(),true,'Brand text must not overlap the homepage controls');
  await go('/products.html');
  assert.equal((await css(page.locator('main h1').first())).wrap,'balance');
  assert.equal(await headerFits(),true,'Brand text must not overlap the products controls');
  await noOverflow();
  await go('/research/gta-mod-security-fa.html');
  const rtl=await css(page.locator('main h1').first());
  assert.equal(rtl.lang,'fa');
  assert.equal(rtl.track,'normal','Do not letter-space connected Persian script');
  assert.ok(rtl.line/rtl.size>=1.33,'Persian headings need vertical room');
  await noOverflow();
  await go('/ai/');
  await page.locator('#entry-signup').click();
  const dialog=page.locator('dialog.ai-account[open]');
  await dialog.getByRole('heading',{name:'Create your MalGuard account',exact:true}).waitFor();
  const signupLabel=dialog.locator('form label').first();
  try{await page.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('dialog.ai-account[open] form label')).fontSize)>=14,null,{timeout:4500});}
  catch(error){throw new Error('Unreadable signup label '+JSON.stringify(await css(signupLabel)),{cause:error});}
  assert.ok((await css(dialog.locator('form input:not([type=hidden])').first())).size>=16,'Prevent mobile auto-zoom');
  await noOverflow();
  await go('/game-scam-guard/');
  const label=await css(page.locator('.g-scan-form label').first());
  assert.ok(label.size>=14,'Readable scanner label');
  const input=await css(page.locator('#site-url'));
  assert.ok(input.size>=16,'Readable URL field at all widths');
  await page.locator('[role=tab]').nth(1).click();
  assert.equal(await page.locator('[role=tab]').nth(1).getAttribute('aria-selected'),'true');
  await noOverflow();
  if(!process.env.TYPOGRAPHY_FOCUS)for(const path of published){
   await go(path);
   try{await page.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--site-type-ready').trim()==='1',null,{timeout:10000});}
   catch(error){throw new Error('Public typography stylesheet not loaded: '+path,{cause:error});}
  }
  console.log(`PASS ${width}px: home, products, Persian article, signup, online scanner shell${process.env.TYPOGRAPHY_FOCUS?'':'; typography loaded on '+published.length+' public pages'}`);
  await context.close();
 }
}finally{await browser.close()}
