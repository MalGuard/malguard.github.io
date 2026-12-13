/** Run against the built site on a local static server. See tools/atlas/DESIGN.md. */
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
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
async function open(path, width, dark = false, reduced = true, capture = false) {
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
  await page.waitForURL('**/#fingerprint-details');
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
  await page.waitForURL('**/#sample-art');
  await check(1);
  await controls.first().click();
  await check(0);
  await page.locator('.a-try').click();
  await page.waitForURL('**/#product-demo');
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
    await page.locator('#product-demo [data-scan]').click();
    await page.waitForSelector('[data-link-result]:visible');
    assert.equal(await page.locator('.demo-verdict h2').innerText(), verdict);
    await page.locator('[data-check-expand]').click();
    await page.waitForSelector('#demo-check-list:visible');
    const actual = await page.locator('[data-trace-segments] i').evaluateAll(nodes => nodes.map(n=>n.dataset.ok));
    const graph = await choices.nth(i).locator('i').evaluateAll(nodes => nodes.map(n=>n.dataset.pass));
    assert.deepEqual(actual,graph);
    assert.equal(await page.locator('[data-link-checks] li').count(),graph.length);
    await page.locator('[data-check-expand]').click();
  }
  await page.locator('.a-expand').click();
  await page.waitForSelector('.a-theater[open] #product-demo');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.a-window .a-expand:focus');
  await page.locator('[aria-controls=view-history]').click();
  await page.locator('[data-demo-reports]').click();
  assert.equal(await page.locator('[data-demo-content] .demo-row').count(),4);
  await page.locator('[aria-controls=view-policy]').click();
  await page.locator('#view-policy .a-more').click();
  assert.equal(await page.locator('[data-mode][aria-pressed=true]').getAttribute('data-mode'),'Agent');
  assert(await page.locator('[data-scan]').isVisible());
}

async function gallery(page) {
  const items = page.locator('.a-tour-index button');
  assert.equal(await items.count(),6);
  const positions = [];
  for (let i=0; i<6; i++) {
    await items.nth(i).click();
    const frame = page.locator('.a-frame[aria-hidden=false]');
    assert.equal(await frame.getAttribute('id'), await items.nth(i).getAttribute('aria-controls'));
    await frame.locator('img').evaluate(img=>img.decode());
    const pos = await page.locator('.a-transport').evaluate(el=>el.offsetTop);
    positions.push(pos);
    await frame.locator('.a-photo').click();
    await page.waitForSelector('.a-zoom[open] img');
    await page.locator('.a-magnify').click();
    assert(await page.locator('.a-zoom > div').evaluate(el=>el.scrollWidth>el.clientWidth));
    await page.keyboard.press('Escape');
    await page.waitForSelector('.a-photo:focus');
  }
  assert(Math.max(...positions)-Math.min(...positions) <= 1, 'Playback controls shifted');
  await page.locator('.a-next').click();
  assert.equal(await items.first().getAttribute('aria-pressed'),'true');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await items.last().getAttribute('aria-pressed'),'true');
  const hashes = [];
  for (const label of ['Original','Without line break']) {
    await page.locator('.a-versions label').filter({hasText:label}).click();
    const data = hashes.length ? workspace.SAMPLE.slice(0,-1) : workspace.SAMPLE;
    const hex = await page.locator('.a-digests code:visible').innerText();
    assert.equal(hex,createHash('sha256').update(data).digest('hex'));
    assert.equal(await page.locator('.a-digests svg:visible rect').count(),32);
    hashes.push(hex);
  }
  assert.notEqual(...hashes);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
}

async function timing() {
  const page = await open('/',1280,false,false);
  // Reverse a live transition and verify that the cancelled frame can't overwrite it.
  await page.locator('.a-switch button').last().click();
  await page.waitForFunction(()=>document.querySelector('.a-sculpture').classList.contains('is-split'));
  await page.locator('.a-switch button').first().click();
  await page.waitForFunction(()=>document.querySelector('.a-sculpture').style.getPropertyValue('--split')==='0%');
  assert.equal(await page.locator('.a-impression').getAttribute('aria-pressed'),'false');
  const play = page.locator('.a-play');
  await play.click();
  const state = type => page.waitForFunction(t=>document.querySelector('.a-track i').getAnimations()[0]?.playState===t,type);
  await state('running');
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await state('paused');
  await play.scrollIntoViewIfNeeded();
  await state('running');
  await play.click();
  await state('paused');
  await play.click();
  await state('running');
  await page.locator('.a-tour-index button').first().click();
  assert.equal(await play.getAttribute('aria-pressed'),'false');
  await page.locator('.a-slides').evaluate(el=>el.scrollIntoView({block:'center'}));
  await play.click();
  const started = Date.now();
  await page.waitForSelector('#view-hash[aria-hidden=false]',{timeout:10500});
  const elapsed = Date.now()-started;
  assert(elapsed>7640 && elapsed<10000,'Unexpected first transition in '+elapsed+' ms');
  // Pass --full to watch all six intervals in real time.
  for (let i=1;i<6;i++) {
    if (!process.argv.includes('--full')) await page.locator('.a-track i').evaluate(el=>el.getAnimations()[0].finish());
    await page.waitForFunction(n => document.querySelectorAll('.a-tour-index button')[n].ariaPressed==='true',Math.min(i+1,5),{timeout:10500});
  }
  await page.waitForSelector('.a-play[aria-pressed=false]',{timeout:10500});
  if (process.argv.includes('--full')) {
    const total = Date.now()-started;
    assert(total>47600 && total<50000, 'Total playback time '+total+' ms');
    console.log('Six slides in',total,'ms');
  }
  assert.equal(await play.getAttribute('aria-label'),'Replay walkthrough');
  await play.click();
  await page.waitForSelector('#view-address[aria-hidden=false]');
  await page.close();
  console.log('Walkthrough, offscreen pause, manual override and replay passed. First advance in',elapsed,'ms');
}


// Opt in to refreshing the static WebP assets from real, deterministic local interactions.
// Capture everything before replacing files so a failing interaction leaves them intact.
async function screenshots() {
  assert.equal(browser.browserType(),chromium,'Refresh screenshots in Chromium');
  const images = new Map();
  async function capture(page, name, selector) {
    await page.mouse.move(2,2);
    const clip = await page.locator(selector).evaluate(el=>{
      const {x,y,width,height} = el.getBoundingClientRect();
      return {x:x+window.scrollX,y:y+window.scrollY,width,height,scale:1.5};
    });
    const client = await page.context().newCDPSession(page);
    const {data} = await client.send('Page.captureScreenshot',{
      format:'webp',quality:94,captureBeyondViewport:true,clip
    });
    images.set(name,Buffer.from(data,'base64'));
    await client.detach();
  }
  const address = await open('/workspace/',940,false,true,true);
  await address.locator('#workspace-link-input').fill('https://malguard.site');
  await address.locator('#workspace-link-form button').click();
  assert.equal(await address.locator('#workspace-check-list li').count(),3);
  await capture(address,'address','#links');
  await address.close();

  const file = await open('/workspace/',790,true,true,true);
  await file.locator('#workspace-sample').click();
  await file.locator('#workspace-file-result').filter({hasText:'SHA-256:'}).waitFor();
  await capture(file,'hash','#files');
  await file.close();

  const gta = await open('/gta-guard.html',1200,true,true,true);
  await gta.locator('#scan-button').click();
  await gta.locator('#trace-progress').filter({hasText:'Finished'}).waitFor();
  await capture(gta,'scanner','#scanner-app');
  await gta.close();

  const link = await open('/tools.html',788,false,true,true);
  await link.locator('#urlInput').fill('http://example.invalid:8080/download');
  await link.locator('#inspectButton').click();
  await link.locator('#urlResult').filter({hasText:'example.invalid'}).waitFor();
  await capture(link,'signals','#link-inspector');
  await link.close();

  const home = await open('/',1690,false,true,true);
  for (const mode of await home.locator('#product-demo [data-mode]').all()) {
    await mode.click();
    await home.locator('[data-scan]').click();
    await home.waitForSelector('[data-link-result]:visible');
  }
  await home.locator('[data-check-expand]').click();
  await home.waitForSelector('#demo-check-list:visible');
  await capture(home,'policy','#product-demo');
  await home.locator('[data-demo-view=reports]:visible').first().click();
  assert.equal(await home.locator('[data-demo-content] .demo-row').count(),4);
  await capture(home,'history','#product-demo');
  await home.close();
  assert.deepEqual(errors,[]);
  for (const [name,data] of images) {
    writeFileSync(new URL('../assets/atlas/screens/'+name+'.webp',import.meta.url),data);
  }
  console.log('Six example screenshots refreshed. Build again to include them in the site.');
}

async function verify() {
  for (const width of [1440,820,390,320]) {
    const page = await open('/',width,width===820||width===320);
    await navigation(page);
    await fingerprint(page);
    await demo(page);
    await gallery(page);
    await page.close();
    console.log('Fingerprint, demo, gallery, charts and shell passed at',width);
  }
  for (const path of ['/docs.html','/game-scam-guard/learn/fa.html']) {
    const page = await open(path,390);
    await navigation(page);
    await page.close();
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
  await work.locator('#workspace-sample').click();
  await work.locator('#workspace-file-result').filter({hasText:createHash('sha256').update(workspace.SAMPLE).digest('hex')}).waitFor();
  await work.close();
  await timing();
  assert.deepEqual(errors,[]);
  console.log('UI verification passed.');
}

try {
  if (process.argv.includes('--refresh-screens')) await screenshots();
  else await verify();
} finally {
  await browser.close();
}
