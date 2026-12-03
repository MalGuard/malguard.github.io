import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--no-sandbox']});
const origin=process.env.MALGUARD_TEST_ORIGIN || 'http://127.0.0.1:4823';
try {
  for (const width of [320,390,1440]){
    const context=await browser.newContext({viewport:{width,height:850}, reducedMotion:'reduce'});
    await context.addInitScript(()=>{if(!localStorage.getItem('malguard-theme'))localStorage.setItem('malguard-theme','light')});
    const page=await context.newPage(), errors=[];
    page.setDefaultTimeout(7500);
    if(!process.env.MALGUARD_TEST_ORIGIN) await page.route('**/api/game-scam-guard/auth/status',r=>r.fulfill({json:{configured:true,persistentAccounts:true}}));
    if(!process.env.MALGUARD_TEST_ORIGIN) await page.route('**/api/malguard-ai/status',r=>r.fulfill({json:{enabled:true,tools:{},model:{state:'configured',defaultModel:'auto',models:[]}}}));
    page.on('pageerror', e=>errors.push(e.message));
    page.on('response', r=>{if(r.status()>=400 && r.url().startsWith(origin)) errors.push(r.status()+' '+r.url());});
    const pin=async(path)=>assert.equal((await page.goto(origin+path)).status(), 200,path);
    await pin('/');
    assert.ok(await page.locator('#hero-title').isVisible());
    const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+page.url());
    await noOverflow();
    for(const mode of ['Link','File','AI Action','Agent']){
      await page.locator('[data-mode='+JSON.stringify(mode)+']').click();
      await page.locator('[data-scan]').click();
      await page.waitForSelector('#product-demo[data-scan-state=complete]');
      await page.locator('[data-check-expand]').click();
      assert.ok(await page.locator('#demo-check-list li').count()>0,mode);
    }
    await page.locator('#mgThemeToggle').click();
    assert.equal(await page.locator('html').getAttribute('data-tone'),'night');
    await page.getByRole('link',{name:'Open MalGuard',exact:true}).click();
    assert.equal(new URL(page.url()).pathname,'/workspace/');
    await page.waitForFunction(()=>document.documentElement.dataset.tone==='night');
    assert.equal(await page.locator('html').getAttribute('data-tone'),'night');
    await noOverflow();
    await page.locator('#workspace-link-input').fill('https://malguard.site');
    await page.getByRole('button',{name:'Check address'}).click();
    assert.equal(await page.locator('#workspace-check-list li').count(),3);
    await page.getByRole('button',{name:'Try a sample'}).click();
    await page.waitForFunction(()=>document.querySelector('#workspace-file-result').textContent.includes('4954f2573ecff4a9c3526dd888a21802bab7e48d6ee31a3bfb5eb352c5e1c179'));
    await pin('/products.html#agent-guard');
    assert.ok(await page.locator('#agent-guard').isVisible());
    await noOverflow();
    await pin('/game-scam-guard/');
    await pin('/ai/');
    for (const [id,label,formInputs] of [['#entry-signup','Create your MalGuard account',5],['#entry-signin','Welcome back',2]]){
      await page.locator(id).click();
      const dialog=page.locator('dialog.ai-account[open]');
      assert.equal((await dialog.locator('h2',{hasText:label}).textContent()).trim(),label);
      assert.ok(await dialog.locator('form input').count()>=formInputs);
      assert.ok(await dialog.evaluate(el=>el.getBoundingClientRect().width<=innerWidth));
      await dialog.locator('button.account-close').click();
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(`PASS ${width}px: 4 demo modes, theme, workspace, product anchor, online handoffs, sign-in and signup forms (no submission)`);
  }
} finally { await browser.close(); }
