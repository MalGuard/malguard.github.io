import assert from 'node:assert/strict';
import {chromium,launchOptions} from './browser-runtime.mjs';
import {mkdir} from 'node:fs/promises';
const origin=new URL(process.argv[2]||'http://127.0.0.1:4833').origin;
assert.equal(new URL(origin).hostname,'127.0.0.1');
const browser=await chromium.launch(launchOptions('chromium'));
const capture=process.env.MALGUARD_PALETTE_SCREENSHOTS;
if(capture)await mkdir(capture,{recursive:true});
try{
 for(const width of [390,1280])for(const theme of ['light','dark']){
  const light=theme==='light';
  const action=light?'rgb(181, 245, 45)':'rgb(181, 245, 45)';
  const surface=light?'rgb(252, 254, 249)':'rgb(24, 27, 22)';
  const shadow=light?/rgba\(89, 119, 43,/:/rgba\(47, 66, 20,/;
  const context=await browser.newContext({viewport:{width,height:900},ignoreHTTPSErrors:true,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(t=>localStorage.setItem('malguard-theme',t),theme);
  await context.route('**/*',r=>{
   const req=r.request(),u=new URL(req.url());
   if(req.method()!=='GET')return r.abort();
   if(u.pathname.endsWith('/auth/status'))return r.fulfill({json:{configured:true,persistentAccounts:true}});
   if(u.pathname.endsWith('/api/malguard-ai/status'))return r.fulfill({json:{enabled:true,tools:{},model:{state:'configured',defaultModel:'auto',models:[]}}});
   return u.origin===origin?r.continue():r.abort();
  });
  const page=await context.newPage();
  const go=async path=>{
   assert.equal((await page.goto(origin+path,{waitUntil:'domcontentloaded'})).status(),200);
   await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
  };
  const styles=x=>x.evaluate(e=>{const s=getComputedStyle(e);return {background:s.backgroundColor,shadow:s.boxShadow};});
  const save=async name=>{if(capture)await page.screenshot({path:`${capture}/${name}-${theme}-${width}.png`});};
  await go('/products.html');
  assert.equal(await page.locator('#product-demo').count(),0,'previous products experiment is deferred');
  assert.equal(await page.locator('#agent-guard').count(),1);
  await save('products');
  await go('/ai/');
  await page.locator('#entry-signup').click();
  const dialog=page.locator('dialog.ai-account[open]');
  await dialog.getByRole('heading',{name:'Create your MalGuard account',exact:true}).waitFor();
  assert.ok(await dialog.locator('form input').count()>=5);
  assert.equal((await styles(dialog)).background,surface);
  assert.match((await styles(dialog)).shadow,shadow);
  assert.equal((await styles(dialog.locator('.account-submit'))).background,action);
  await save('signup');
  await dialog.locator('button.account-close').click();
  await page.locator('#entry-signin').click();
  await dialog.getByRole('heading',{name:'Welcome back',exact:true}).waitFor();
  await go('/scan-url.html');
  await page.locator('#urlInput').fill('https://malguard.site');
  await page.waitForFunction(color=>getComputedStyle(document.querySelector('#scanUrl')).backgroundColor===color,action);
  await page.locator('#scanUrl').click();
  await page.waitForFunction(()=>document.querySelector('#urlResult')?.textContent.includes('malguard.site'));
  await go('/game-scam-guard/');
  const scan=page.locator('.g-scan-card');
  assert.equal((await styles(scan)).background,surface);
  assert.match((await styles(scan)).shadow,shadow);
  const tabs=scan.getByRole('tab');
  await tabs.nth(1).click();
  assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
  assert.equal(await tabs.nth(1).evaluate(el=>getComputedStyle(el,'::after').backgroundColor),light?'rgb(66, 103, 19)':'rgb(210, 236, 172)');
  await tabs.nth(0).click();
  await scan.locator('#site-url').fill('https://malguard.site');
  assert.equal((await styles(scan.locator('.primary-button'))).background,action);
  await save('scanner');
  console.log(`PASS ${theme} ${width}px: products preserved; registration/sign-in; local URL check; online scanner controls (no live submission)`);
  await context.close();
 }
}finally{await browser.close()}
