/** Run against the built site on a local static server. See tools/atlas/DESIGN.md. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium, webkit } from 'playwright';
import workspace from '../assets/unified-web/workspace.js';

const url = new URL(process.env.ATLAS_URL || 'http://localhost:8112');
assert(['localhost','127.0.0.1','[::1]'].includes(url.hostname), 'Use a local build');
const executablePath = process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = process.argv.includes('--webkit')
  ? await webkit.launch({executablePath:webkit.executablePath()})
  : await chromium.launch({executablePath});
const errors = [];
async function open(path, width, dark = false, reduced = true, {redirect, capture = false} = {}) {
  const page = await browser.newPage({
    // Optional short-lived, self-signed certificate for local WebKit testing only.
    ignoreHTTPSErrors:url.protocol === 'https:' && process.env.ATLAS_LOCAL_TLS === '1',
    viewport:{width,height:capture?1300:900},
    reducedMotion:reduced?'reduce':'no-preference'
  });
  page.setDefaultTimeout(6500);
  page.on('pageerror', e => errors.push(path+' '+e.message));
  page.on('response', r => {
    if (r.status() >= 400 && new URL(r.url()).origin === url.origin) errors.push(r.url()+' '+r.status());
  });
  await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ?
    route.continue() : route.abort());
  await page.addInitScript(theme => {
    if (window === top) localStorage.setItem('malguard-theme',theme);
  }, dark?'dark':'light');
  await page.goto(new URL(path,url).href, {waitUntil:'domcontentloaded'});
  // Wait for legacy bookmarks to replace the document before querying its fonts.
  if (redirect) await page.waitForURL(new URL(redirect,url).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector('.atlas');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),path+' overflow');
  return page;
}

async function navigation(page) {
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  assert(['light','dark'].includes(theme));
  if (theme === 'light') {
    await page.locator('#mgThemeToggle').click();
    await page.waitForSelector('html[data-theme=dark]');
  }
  await page.locator('#navbar [aria-label="Search MalGuard"]').first().click();
  const search = page.locator('#site-query, #siteSearchInput').first();
  await search.fill('MalGuard');
  await page.locator('.search-links a:visible,.site-search-results button:visible').first().waitFor();
  await page.keyboard.press('Escape');
  await search.waitFor({state:'hidden'});
  const toggle = page.locator('.a-mast summary, #menuBtn').first();
  await toggle.click();
  const items = page.locator('.home-menu nav a:visible,#navLinks a:visible');
  await items.first().waitFor();
  assert(await items.count() > 5);
  await toggle.click();
  await items.first().waitFor({state:'hidden'});
}

async function fingerprint(page) {
  const shape = page.locator('.a-impression');
  const controls = page.locator('.a-switch button');
  const radio = page.locator('.a-versions input');
  const digest = page.locator('.a-digests code:visible');
  const picker = page.locator('#digest-byte');
  const samples = [workspace.SAMPLE,workspace.SAMPLE.slice(0,-1)];
  const hashes = samples.map(text => createHash('sha256').update(text).digest('hex'));
  async function check(i) {
    const hash = hashes[i];
    assert.equal(await shape.getAttribute('aria-pressed'),String(Boolean(i)));
    assert.equal(await controls.nth(i).getAttribute('aria-pressed'),'true');
    assert(await radio.nth(i).isChecked());
    assert.equal(await digest.innerText(),hash);
    assert.equal(await page.locator('.a-readout code').innerText(),hash.slice(0,7)+'…'+hash.slice(-6));
    assert.equal(await page.locator('.a-file-size').innerText(),Buffer.byteLength(samples[i])+' bytes');
    assert.equal(await shape.locator('img').nth(i).getAttribute('src'),'/assets/atlas/imprint-'+hash.slice(0,8)+'.webp');
    // With reduced motion, there should be no intermediate state.
    assert.equal(await page.locator('.a-sculpture').evaluate(el=>el.style.getPropertyValue('--split')),i?'100%':'0%');
  }
  await check(0);
  await shape.click();
  await check(1);
  await shape.press('Space');
  await check(0);
  await shape.evaluate(el => el.scrollIntoView({block:'center'}));
  const rect = await shape.boundingBox();
  const point = x => page.mouse.move(rect.x+rect.width*x, rect.y+rect.height*.5);
  await point(.29);
  await page.mouse.down();
  await point(.5);
  await page.waitForSelector('.a-sculpture.is-split');
  await point(.73);
  await page.mouse.up();
  await check(1);
  await page.locator('.a-readout').click();
  await page.waitForURL('**/examples.html#fingerprint-details');
  for (const [i,hex] of hashes.entries()) {
    await page.locator('.a-versions label').nth(i).click();
    await check(i);
    const bytes = Array.from(Buffer.from(hex, 'hex'));
    const bars = await page.locator('.a-digests svg:visible rect').evaluateAll(nodes =>
      nodes.map(rect=>Math.round(Number(rect.getAttribute('height'))*255/90)));
    assert.deepEqual(bars,bytes);
    // Inspect all byte labels, including leading zeroes, in the actual page.
    const values = await picker.evaluate(el => Array.from({length:32},(_,n) => {
      el.value = n+1;
      el.dispatchEvent(new Event('input',{bubbles:true}));
      return Array.from(document.querySelectorAll('.a-byte b'),item => item.textContent);
    }));
    assert.deepEqual(values,bytes.map((b,n) => [
      String(n+1).padStart(2,'0'), b.toString(16).toUpperCase().padStart(2,'0'), String(b)
    ]));
    await picker.press('Home');
    await picker.press('ArrowRight');
    assert.equal(await picker.inputValue(),'2');
    assert.equal(await digest.locator('mark').innerText(),hex.slice(2,4));
    const box = await picker.boundingBox();
    await picker.click({position:{x:box.width*20.5/32,y:30}});
    assert.equal(await picker.inputValue(),'21');
    assert.equal(await digest.innerText(),hex);
  }
  await page.locator('.a-return').click();
  await page.waitForURL('**/examples.html#sample-art');
  await check(1);
  await controls.first().click();
  await check(0);
  await page.locator('.a-try').click();
  await page.waitForURL('**/examples.html#product-demo');
  await page.waitForFunction(()=> {
    const box = document.querySelector('#product-demo [data-scan]').getBoundingClientRect();
    return box.top>0 && box.bottom<innerHeight;
  });
}

async function demo(page) {
  const modes = ['Link','File','AI Action','Agent'];
  const choices = page.locator('.a-bars button');
  const trace = page.locator('.a-trace[aria-hidden=false]');
  for (const [i,mode] of modes.entries()) {
    await choices.nth(i).click();
    const verdict = await trace.locator('h3').innerText();
    await trace.locator('a').click();
    assert.equal(await page.locator('[data-mode][aria-pressed=true]').getAttribute('data-mode'), mode);
    const action = page.locator('#product-demo [data-scan]');
    const pageY = locator => locator.evaluate(el=>scrollY+el.getBoundingClientRect().top);
    const top = await pageY(action);
    await action.click();
    await page.waitForSelector('[data-link-result]:visible');
    assert.equal(await page.locator('.demo-verdict h2').innerText(), verdict);
    const displacement = Math.abs(await pageY(page.locator('.a-explain')) - top);
    assert(displacement < 8,mode+' action moved by '+displacement+' px');
    await page.locator('[data-check-expand]').click();
    await page.waitForSelector('#demo-check-list:visible');
    const actual = await page.locator('[data-trace-segments] i').evaluateAll(nodes => nodes.map(n=>n.dataset.ok));
    const graph = await choices.nth(i).locator('i').evaluateAll(nodes => nodes.map(n=>n.dataset.pass));
    assert.deepEqual(actual,graph);
    assert.deepEqual(await page.locator('.a-reading > span').evaluateAll(nodes=>nodes.map(el=>el.dataset.passed)),graph);
    const object = page.locator('.a-specimen [data-object]:visible');
    assert.equal(await object.getAttribute('data-object'),mode);
    await object.evaluate(img=>img.decode());
    assert.equal(await page.locator('.a-attachment img').getAttribute('src'),await object.getAttribute('src'));
    assert.equal(await page.locator('.a-attachment bdi').textContent(),await page.locator('[data-sample]').inputValue());
    assert.equal(await page.locator('.a-tour,[aria-label="Play walkthrough"]').count(),0);
    assert.equal(await page.locator('[data-link-checks] li').count(),graph.length);
    await page.locator('[data-check-expand]').click();
  }
  await page.locator('.a-expand').click();
  await page.waitForSelector('.a-theater[open] #product-demo');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.a-window .a-expand:focus');
}

async function followUp(page) {
  const panel = page.locator('#product-demo');
  const dialog = page.locator('.a-theater');
  const chat = page.locator('.a-glass');
  const sample = panel.locator('[data-phone-sample]');
  const checkLink = async protocol => {
    await panel.locator('[data-compare]').click();
    await panel.locator('[data-link-result]:visible').waitFor();
    assert.equal(await sample.innerText(),protocol+'://malguard.site');
    assert.equal(await panel.locator('i[data-ok=false]').count(),Number(protocol==='http'));
    assert.equal(await chat.locator('.a-reading [data-passed=false]').count(),Number(protocol==='http'));
    assert.equal(await chat.locator('bdi').innerText(),await sample.innerText());
  };
  await panel.locator('[data-demo-view=reports]').click();
  assert.equal(await panel.locator('[data-demo-content] .demo-row').count(),4);
  await panel.locator('[data-demo-view=scan]').click();
  await panel.locator('[data-mode=Link]').click();
  await checkLink('http');
  await panel.locator('.a-expand').click();
  await dialog.locator('.a-explain').click();
  await page.waitForURL('**/examples.html#malguard-ai-preview');
  await dialog.waitFor({state:'hidden'});
  await page.waitForSelector('.a-glass:focus');
  assert.match(await chat.locator('.a-reply p').textContent(),/unencrypted/);
  const old = await chat.locator('.a-question').textContent();
  const first = chat.locator('.a-follow-ups button').first();
  const next = await first.textContent();
  await first.press('Enter');
  assert.equal(await chat.locator('.a-question').textContent(),next);
  assert.notEqual(old,next);
  await chat.locator('.a-language').click();
  assert.equal(await chat.getAttribute('dir'),'rtl');
  assert.match(await chat.locator('.a-question').innerText(),/[؀-ۿ]/u);
  assert.equal(await chat.locator('bdi').innerText(),'http://malguard.site');
  await chat.locator('.a-language').click();
  assert.equal(await chat.getAttribute('dir'),'ltr');
  assert.equal(await chat.locator('.a-question').textContent(),next);
  await chat.locator('.a-back').click();
  await page.waitForURL('**/examples.html#product-demo');
  await panel.locator('[data-mode=Link]:focus').waitFor();
  await checkLink('https');
  assert.equal(await panel.locator('[data-report-count]').innerText(),'6');

  await panel.locator('[data-demo-more-toggle]').click();
  await panel.locator('[data-demo-view=agents]').click();
  await panel.locator('[data-demo-action=review-agent]').click();
  assert.equal(await panel.locator('[data-mode][aria-pressed=true]').getAttribute('data-mode'),'Agent');
  await panel.locator('[data-demo-view=reports]').click();
  await panel.locator('[data-demo-action=clear-reports]').click();
  assert.equal(await panel.locator('[data-report-count]').isVisible(),false);
  await panel.locator('[data-demo-more-toggle]').click();
  await panel.locator('[data-demo-view=settings]').click();
  await panel.locator('[data-demo-action=reset]').click();
  assert.equal(await panel.locator('[data-mode][aria-pressed=true]').getAttribute('data-mode'),'Link');
  assert.equal(await chat.locator('bdi').innerText(),'https://malguard.site');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));

  // The separate, user-initiated coding demo must stay in the fixed sandbox.
  const frame = page.locator('[data-build-frame]');
  assert.equal(await frame.getAttribute('src'),null);
  await page.locator('.a-build-open').click();
  await page.waitForSelector('.a-example[open] [data-build-frame]:visible');
  assert.equal(await frame.getAttribute('src'),'/assets/demos/apex-cyber-cup/index.html');
  assert.equal(await frame.getAttribute('sandbox'),'allow-scripts allow-forms');
  await page.frameLocator('[data-build-frame]').locator('main').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.a-example').waitFor({state:'hidden'});
}

async function timing() {
  const page = await open('/examples.html',1280,false,false);
  // Reverse a live transition and verify that the cancelled frame can't overwrite it.
  await page.locator('.a-switch button').last().click();
  await page.waitForFunction(()=>document.querySelector('.a-sculpture').classList.contains('is-split'));
  await page.locator('.a-switch button').first().click();
  await page.waitForFunction(()=>document.querySelector('.a-sculpture').style.getPropertyValue('--split')==='0%');
  assert.equal(await page.locator('.a-impression').getAttribute('aria-pressed'),'false');
  const scan = page.locator('[data-scan]');
  await scan.click();
  await page.waitForSelector('[data-scan-state=running]');
  await page.locator('[data-mode=Agent]').click();
  // Record the actual phase transitions. Slow selector polling can skip a
  // whole 360 ms phase, especially when both engines run on a small machine.
  await page.evaluate(()=>{
    const panel = document.querySelector('#product-demo');
    const stage = panel.querySelector('[data-scan-stage]');
    window.testPhases = [];
    const observer = new MutationObserver(()=>{
      if (panel.dataset.scanState==='complete') { observer.disconnect(); return; }
      window.testPhases.push([panel.dataset.scanPhase,stage.offsetWidth>0]);
    });
    observer.observe(panel,{attributes:true,attributeFilter:['data-scan-state','data-scan-phase']});
  });
  const start = Date.now();
  await scan.click();
  await page.waitForSelector('[data-link-result]:visible');
  assert(Date.now()-start>=980,'The local check skipped its inspection phases');
  assert.deepEqual(await page.evaluate(()=>window.testPhases),[['1',true],['2',true],['3',true]]);
  assert.equal(await page.locator('[data-report-count]').innerText(),'1');
  assert.equal(await page.locator('[data-object]:visible').getAttribute('data-object'),'Agent');
  assert.equal(await page.locator('.a-reading > [data-passed=false]').count(),2);
  assert.equal(await page.locator('[data-build-frame]').getAttribute('src'),null);
  await page.close();
  console.log('Motion, cancelled checks and report integrity passed.');
}

async function verify() {
  for (const width of [1440,820,390,320]) {
    const page = await open('/examples.html',width,width===820||width===320);
    await navigation(page);
    await fingerprint(page);
    await demo(page);
    await followUp(page);
    await page.close();
    console.log('Fingerprint, scanner, linked answers, coding example, charts and shell passed at',width);
  }
  for (const path of ['/docs.html','/game-scam-guard/learn/fa.html']) {
    const page = await open(path,390);
    await navigation(page);
    await page.close();
  }
  const home = await open('/',390);
  await navigation(home);
  assert.equal(await home.locator('.a-hero canvas,#product-demo,.a-digest,.a-assistant').count(),0);
  await home.locator('[data-site-search]').click();
  await home.locator('#site-query').fill('Agent Guard');
  await home.locator('#site-query').press('Enter');
  await home.waitForURL('**/#agent-demo');
  await home.locator('#site-search').waitFor({state:'hidden'});
  await home.locator('.check-index .a-try').click();
  await home.waitForURL('**/examples.html#product-demo');
  for(const id of ['sample-art','product-demo','malguard-ai-preview','technology']) {
    await home.goto(new URL('/#'+id,url).href);
    await home.waitForURL('**/examples.html#'+id);
    assert(await home.locator('#'+id).isVisible());
  }
  await home.close();
  for(const id of ['results','release-record']){
    const bookmark=await open('/#'+id,390,false,true,{redirect:'/results.html#'+id});
    assert(await bookmark.locator('#'+id).isVisible());
    await bookmark.close();
  }
  const motion = await open('/research/security-motion.html',390);
  await motion.locator('#tab-0').focus();
  await motion.keyboard.press('ArrowDown');
  assert.equal(await motion.locator('#panel').getAttribute('aria-labelledby'),'tab-1');
  await motion.close();
  const work = await open('/workspace/',1100);
  await work.locator('#workspace-link-input').fill('https://malguard.site');
  await work.locator('#workspace-link-form button').click();
  assert.equal(await work.locator('#workspace-check-list li').count(),3);
  await work.locator('.workspace-jumps a[href="#files"]').click();
  await work.locator('#workspace-sample').click();
  await work.locator('#workspace-file-result').filter({hasText:createHash('sha256').update(workspace.SAMPLE).digest('hex')}).waitFor();
  await work.locator('.one-top a').click();
  assert.equal(await work.locator('.one-photo img').count(),2);
  assert.equal(await work.locator('.one-zoom, a.one-photo').count(),0);
  await work.locator('.one-photo').first().scrollIntoViewIfNeeded();
  await work.waitForFunction(()=>document.querySelector('.one-photo img').naturalWidth>0);
  const report = await work.evaluate(async()=> (await fetch('/release/malguard-current-release.json')).json());
  const ledger = work.locator('#release-record');
  await ledger.locator('summary').click();
  assert.equal(await ledger.locator('code').innerText(),report.sha256);
  assert.deepEqual(await ledger.locator('dd b').allInnerTexts(),['linux','windows'].map(os=>report.verification[os].passed.toLocaleString('en-US')));
  const sampleHash = await work.locator('.one-report samp').last().innerText();
  await work.locator('.one-run').last().click();
  await work.locator('#workspace-file-result').filter({hasText:sampleHash}).waitFor();
  await work.goBack();
  await work.locator('.one-run').first().click();
  await work.locator('#workspace-link-result').filter({hasText:'2 of 3'}).waitFor();
  await work.close();
  await timing();
  assert.deepEqual(errors,[]);
  console.log('UI verification passed.');
}

try {
  await verify();
} finally {
  await browser.close();
}
