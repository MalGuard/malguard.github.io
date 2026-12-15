/** Build static components from reviewed page fragments. No rendering dependency in the browser. */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'cheerio';
import { collect, connect, loadAssistant } from './concierge.mjs';
import { editorial } from './editorial.mjs';
import { gallery } from './reference.mjs';
import { compose, releaseRecord } from './one.mjs';
import { landing, examples, sampleReports } from './home.mjs';
import { interior } from './pages.mjs';

const root = process.argv[2];
if (!root || !readFileSync(join(root, 'index.html'), 'utf8').includes('data-shared-header')) {
  throw Error('Run after the public header build');
}
const release = JSON.parse(readFileSync(join(root,'release/malguard-current-release.json'),'utf8'));
const record = releaseRecord(
  release,
  readFileSync(join(root,'release/MalGuard-Setup-x64.exe'))
);
const css = name => '<link rel="stylesheet" href="/assets/atlas/'+name+'.css">';
const icon = (path) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'+path+'</svg>';

function shell($, page) {
  const bar = $('#navbar');
  const homeNav = bar.hasClass('home-nav');
  if (homeNav) bar.wrapInner('<div class="a-bar"></div>');
  else bar.children('.nav-inner').addClass('a-bar');
  bar.addClass('a-mast');
  bar.find('.brand,.mg-brand').addClass('a-brand');
  bar.find('.nav-actions,.home-actions').addClass('a-actions');
  bar.find('.nav-actions').attr('data-theme-controls','');
  bar.find('#searchButton,[data-site-search]').html(icon('<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>'));
  bar.find('#menuBtn,.home-menu summary').html(icon('<path d="M3 9h18M3 15h18"/>'));
  bar.find('.primary-live [href="/about.html"]').remove();
  bar.find('.primary-live').prepend('<a href="/#agent-demo">Agent demo</a>');
  bar.find('.primary-live [href="/trust.html"]').before('<a href="/results.html">Results</a>');
  bar.find('.primary-live a').each((i, a) => {
    if ($(a).attr('href') === '/'+page.replace(/index\.html$/, '')) $(a).attr('aria-current','page');
  });
  // Keep the contextual link accessible in the menu without crowding the masthead.
  bar.find('.nav-download').addClass('a-context');
  if (page.startsWith('game-scam-guard/learn/')) {
    $('main').before(bar);
    $('main').after($('main > footer'));
  }
  const foot = $('body > footer').first();
  if (foot.length) {
    foot.addClass('a-footer');
    if (!foot.find('.mg-footer-grid').length) foot.wrapInner('<div class="mg-footer-grid"></div>');
    const grid = foot.children('.mg-footer-grid').addClass('a-wrap');
    if (!grid.find('.mg-footer-brand,.brand').length) grid.addClass('a-compact-footer');
    foot.find('.mg-footer-brand,.brand').addClass('a-brand');
    foot.find('.mg-footer-brand:not(:has(img))').prepend('<img alt="" src="/assets/unified-web/malguard.svg" width="36" height="36">');
    const top = $('html').attr('lang') === 'fa' ? 'بازگشت به بالا' : 'Back to top';
    foot.append(`<div class="a-tail a-wrap"><a href="#navbar" aria-label="${top}">↑</a></div>`);
  }
}

const library = [];
let count = 0;
// The derived routes use the reviewed original homepage as input. Render examples
// before replacing that input with the much lighter landing page.
const routes = readdirSync(root, {recursive:true}).filter(p => p.endsWith('.html'));
const derived=['examples.html','results.html'];
if (routes.some(route=>derived.includes(route))) throw Error('Conflicting public route');
for (const page of [...derived, ...routes]) {
  const file = join(root, page);
  const lab = page === 'examples.html';
  const html = readFileSync(derived.includes(page) ? join(root,'index.html') : file, 'utf8');
  // Standalone app roots keep their own navigation and authentication controls.
  if (page === 'ai/index.html' || page === 'game-scam-guard/index.html') {
    writeFileSync(file,html.replace('</head>',css('foundation')+css('apps')+loadAssistant+'</head>'));
    continue;
  }
  if (!html.includes('data-shared-header=')) continue;
  const $ = load(html);
  if ($('body').hasClass('atlas')) throw Error('Duplicate render: '+page);
  $('body').addClass('atlas');
  shell($, page);
  const home = page === 'index.html';
  const front = derived.includes(page) || home;
  if (!front) interior($, page);
  $('link[rel=stylesheet]').each((i, node) => {
    const file = $(node).attr('href').split('?')[0].split('/').pop();
    if (['shared-header.css','home-phosphor-header.css'].includes(file) ||
        (front && ['home-phosphor.css','home-phosphor-demo.css','claude-style.css','product-cards.css','sitewide.css'].includes(file))) $(node).remove();
  });
  if (front) {
    if (lab) await examples($);
    else if (home) landing($);
    else sampleReports($,record);
    $('script[src^="/assets/unified-web/site.js"]').attr('src','/assets/unified-web/site.js?v=studio1');
  }
  $('head title').first().after('<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/fonts/geist-latin.woff2">');
  $('head').append(css('foundation'),css('system'),css(front?'home':$('body').hasClass('a-motion')?'motion':'pages'));
  if (home) $('head').append(css('check'));
  if (page==='gta6-security.html') $('head').append(css('guide'));
  if (lab) $('head').append(css('imprint'),css('studio'),css('evidence'),'<script defer src="/assets/atlas/imprint.js"></script>','<script defer src="/assets/atlas/studio.js"></script>');
  if ($('body').hasClass('a-product-page')) $('head').append(css('product'));
  $('head').append('<script defer src="/assets/atlas/interface.js"></script>');

  connect($, page);
  editorial($, page);
  $('head').append(css('edition'));
  compose($,page,record,release);
  collect($, page, library);
  $('head').append(css('one'),'<script defer src="/assets/atlas/one.js"></script>');
  if (['docs.html','trust.html'].includes(page)) $('head').append(css('reference'));
  if (['tools.html','workspace/index.html'].includes(page)) {
    $('head').append(css('workbench'),'<script defer src="/assets/atlas/workbench.js"></script>');
  }
  writeFileSync(file,$.html());
  if(page==='docs.html'){
    gallery($);
    count++;
    writeFileSync(join(root,'gallery.html'),$.html());
  }
  count++;
}
console.log('Public design system:',count,'pages');

writeFileSync(join(root,'assets/atlas/library.json'), JSON.stringify(library));
