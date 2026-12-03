import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser = await chromium.launch({executablePath: process.env.TEST_CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox']});
const origin = process.env.MALGUARD_TEST_ORIGIN || 'http://127.0.0.1:4827';
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('malguard-theme', 'light'));
    assert.equal((await page.goto(origin+'/')).status(), 200);
    const home = await page.locator('#product-demo').innerHTML();
    assert.equal((await page.goto(origin+'/products.html')).status(), 200);
    const heading = page.locator('h1 .products-highlight');
    assert.equal(await heading.count(), 1, 'Products should lead with a live accent-colored heading');
    assert.equal(await page.locator('.home-nav .brand').evaluate(brand => {
      const range = document.createRange();
      range.selectNodeContents(brand);
      const content = range.getBoundingClientRect();
      const actions = document.querySelector('.home-nav .home-actions').getBoundingClientRect();
      return content.right <= actions.left + 1 || content.bottom <= actions.top + 1;
    }), true, 'Brand text must not overlap the header actions');
    const panel = page.locator('#product-demo');
    assert.equal(await panel.innerHTML(), home, 'The same dashboard belongs on both pages');
    const color = x => x.evaluate(el => getComputedStyle(el).color);
    assert.notEqual(await color(heading), await color(page.locator('h1')));
    for (const tone of ['day', 'night']) {
      if (tone === 'night') await page.locator('#mgThemeToggle').click();
      await page.waitForFunction(t => document.documentElement.dataset.tone === t, tone);
      assert.notEqual(await color(heading), await color(page.locator('h1')));
      for (const mode of ['Link', 'File', 'AI Action', 'Agent']) {
        await panel.getByRole('button', {name: mode, exact: true}).click();
        await panel.locator('[data-scan]').click();
        await page.waitForSelector('#product-demo[data-scan-state="complete"]');
        const expand = panel.locator('[data-check-expand]');
        await expand.click();
        assert.equal(await expand.getAttribute('aria-expanded'), 'true');
        assert.ok(await panel.locator('#demo-check-list li').count());
        await expand.click();
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'no page overflow');
    }
    await panel.getByRole('button', {name: 'Reports', exact: true}).click();
    assert.equal(await panel.locator('[data-demo-title]').textContent(), 'Reports');
    await page.getByRole('link',{name:'Explore capabilities',exact:true}).click();
    assert.equal(new URL(page.url()).hash, '#preview-document');
    for (const id of ['gta-guard', 'game-scam-guard', 'malguard-ai', 'agent-guard']) assert.equal(await page.locator('#'+id).count(), 1);
    assert.equal(await page.getByRole('link',{name:'Open MalGuard',exact:true}).getAttribute('href'), '/workspace/');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`Products demo PASS at ${width}px, light and dark`);
  }
} finally { await browser.close(); }
