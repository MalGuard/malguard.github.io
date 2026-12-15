// Exercise the real public UI. Model transport is stubbed only on the test loopback origin.
import { chromium, webkit } from 'playwright';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const url = new URL(process.env.ATLAS_URL || 'http://localhost:8112');
assert(['localhost','127.0.0.1','[::1]'].includes(url.hostname));
const browser = process.argv.includes('--webkit')
  ? await webkit.launch({executablePath:webkit.executablePath()})
  : await chromium.launch({executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)});
const errors=[];
try {
  for (const width of [1440,820,390,320]) {
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',
      ignoreHTTPSErrors:url.protocol==='https:' && process.env.ATLAS_LOCAL_TLS==='1'});
    page.setDefaultTimeout(5200);
    page.on('pageerror',e=>errors.push(e.message));
    const calls=[];
    let offline=false;
    await page.route('**/*',async r=>{
      const target=new URL(r.request().url());
      if(target.origin!==url.origin) return r.abort();
      if(target.pathname.startsWith('/api/malguard-ai/')){
        calls.push(r.request());
        if (offline) return r.fulfill({status:503,body:''});
        if(target.pathname.endsWith('status')) return r.fulfill({json:{model:{state:'configured'}}});
        return r.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({result:{generated:{text:'Test model response'}}})+'\n'});
      }
      return r.continue();
    });
    const go=async path=>{await page.goto(new URL(path,url).href);};
    const get=selector=>page.locator(selector).first();
    const click=async selector=>get(selector).click();
    const ask=async question=>{
      await get('.ask-panel textarea').fill(question);
      await get('.ask-panel textarea').press('Enter');
      await page.waitForSelector('.ask-panel textarea:not([readonly])');
    };
    await go('/');
    await click('.mg-ask');
    await get('.ask-panel textarea').fill('ایجنت گارد');
    assert.equal(await get('.ask-box button').textContent(),'ارسال');
    await ask('ایجنت گارد');
    assert.match(await get('.ask-answer').textContent(),/در دست توسعه/);
    await click('.ask-answer a[href="/#agent-demo"]');
    await page.waitForURL('**/#agent-demo');
    await page.locator('.ask-panel').waitFor({state:'hidden'});
    await click('.mg-ask');
    await click('.ask-reset');
    await ask('چطور یک ماد را بررسی کنم؟');
    assert.equal(await get('.ask-answer a').getAttribute('href'),'/gta-guard.html');
    assert.equal(await get('.ask-answer').getAttribute('dir'),'rtl');
    assert.equal(calls.length,0);
    await click('.ask-reset');
    await ask('What does SHA-256 tell me?');
    assert.equal(await get('.ask-answer a').getAttribute('href'),'/workspace/#files');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.ask-panel',{state:'hidden'});
    await go('/examples.html#malguard-ai-preview');
    await click('[data-device=pad]');
    for (const mode of ['pad','phone']) {
      await click('[data-device='+mode+']');
      const box=await get('.a-handset').boundingBox();
      assert(Math.abs(box.width/box.height-(mode==='pad'?215.5/281.6:78/163.4))<.002);
      await get('#device-url').fill('http://example.test/private?token=redacted');
      await click('.a-test-address button');
      assert.equal(await get('.a-message bdi').textContent(),'http://example.test');
      assert.equal(await page.locator('.a-reading [data-passed=false]').count(),1);
      await get('#device-url').fill('invalid');await click('.a-test-address button');
      assert.match(await get('.a-test-address output').textContent(),/full HTTP/);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    await get('.ask-inline input').fill('How do I check a link?');
    await click('.ask-inline button');
    await page.waitForFunction(()=>document.querySelector('.ask-answer:last-child a')?.getAttribute('href')==='/workspace/#links');
    assert.equal(calls.length,0);
    await ask('Explain my last check');
    assert.match(await page.locator('.ask-answer').last().textContent(),/flagged HTTPS/);
    assert.doesNotMatch(await get('.ask-panel').textContent(),/redacted|example.test/);
    await get('.ask-panel select').selectOption('cloud');
    await ask('A general question');
    assert.equal(calls.length,2);
    assert.deepEqual(calls[1].postDataJSON(),{message:'A general question',locale:'en',mode:'chat',tool:'auto',input:{},model:'auto',consent:{modelShare:true}});
    assert.equal(await page.locator('.ask-answer').last().textContent(),'Test model response');
    offline=true;
    await ask('Keep my question');
    assert.equal(await get('.ask-panel textarea').inputValue(),'Keep my question');
    await go('/trust.html#ask-ai');
    await page.waitForSelector('dialog.ask-panel[open]');
    await click('.ask-exit');
    await page.waitForFunction(()=>!location.hash);
    const inputs=page.locator('.mg-verify input');
    await inputs.first().fill('9'.repeat(64));await inputs.last().fill('8'.repeat(64));
    assert.match(await get('.mg-verify output').textContent(),/differ/);
    await inputs.last().fill('9'.repeat(64));
    assert.match(await get('.mg-verify output').textContent(),/match/);
    await go('/docs.html');await get('#mg-filter').fill('ZZZ-No-Match');
    assert.equal(await page.locator('[data-topic]:visible').count(),0);
    await get('#mg-filter').fill('Browser tools');
    assert(await page.locator('[data-topic]:visible').count()>0);
    await go('/workspace/');
    await click('.one-example');
    await page.waitForSelector('#workspace-check-list [data-outcome=review]');
    assert.equal(await page.locator('#workspace-check-list [data-outcome=pass]').count(),2);
    await click('.workspace-jumps a[href="#files"]');
    await click('#workspace-sample');
    await page.waitForSelector('.mg-hex:visible');
    assert.equal(await page.locator('.mg-hex i').count(),32);
    await click('.mg-hex summary');
    await get('.mg-hex input').press('End');
    assert.match(await get('.mg-hex span').textContent(),/Byte 32/);
    await page.close();
    console.log('Guest, device, model boundary, guides and evidence passed at',width);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
