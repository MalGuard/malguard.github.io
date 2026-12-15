/** Compose the page families at build time. Keep forms, controls and anchor IDs intact. */
const images = {
  'docs':'pages','labs':'orbit','about':'orbit','tools':'lens','trust':'agent',
  'security-evidence':'lens','privacy':'agent','support':'pages','press':'pages',
  'scan-mods':'mods','scan-url':'links','app':'mods','download':'mods',
  'game-scam-guard':'links','malware-ai-windows':'orbit','ai-product':'orbit',
  'gta-guard':'mods','sandbox-help':'agent','404':'lens'
};
const localProducts = ['gta-guard','gta6-security','report','ai-product','threat-radar',
  'gamescam-guard-android','game-scam-guard'];
const common = [
  'site-pages.css','experience.css','malguard-unified.css','shared-pages.css',
  'product-identities.css','deep-space-global.css','calm.css','mg-theme.css','profile-pages.css',
  'public-release.css','site.css'
];

function illustration($, name) {
  return $('<div class="a-illustration" aria-hidden="true">').append(
    $('<img alt="" width="680" height="680" decoding="async">').attr('src','/assets/atlas/'+name+'.webp')
  );
}

function readingGuide($, article) {
  const links = $('<nav class="a-contents" aria-label="On this page">');
  const sections = article.children('h3').length > 1 ? article.children('h3') : article.children('h2');
  sections.each((i,element) => {
    const title = $(element);
    const id = title.attr('id') || 'document-section-'+i;
    title.attr('id',id);
    links.append($('<a>').attr('href','#'+id).text(title.text()));
  });
  if (sections.length) {
    article.addClass('a-document').before(links);
    article.parent().addClass('a-reader');
  }
}

function products($) {
  $('#preview-document section > div > div:has(> #gta-guard)').addClass('a-collection');
  $('.a-collection > article').each((i, article) => {
    const card = $(article);
    const art = ['mods','links','orbit','agent'][i];
    if (art) card.prepend(illustration($,art));
    card.children('div:has(>span)').addClass('a-index');
    card.children('span').addClass('a-label');
  });
  $('#compare-heading').parent().addClass('a-compare');
  $('#preview-document > section:first-child > div').addClass('a-reference-lead');
}

function spread($, name) {
  const hero = $('main > section').first();
  const inside = hero.children('.container').first();
  const layout = inside.length ? inside : hero;
  if (!hero.find('h1').length || hero.find('form').length) return;
  if (hero.is('.hero,.hub-hero,.release-hero,.help-hero')) {
    hero.addClass('a-intro');
    layout.addClass('a-spread').wrapInner('<div class="a-lead"></div>');
    if (images[name]) layout.addClass('a-with-object').append(illustration($,images[name]));
  }
}

export function interior($, page) {
  const name = page.replace(/\.html$/,'');
  const main = $('main').first();
  const app = localProducts.includes(name);
  $('body').addClass(app?'a-product-page':'a-page');
  const theme = $('head script[src*="/mg-theme.js"]');
  if (theme.length === 0 && !$('script[src*="/mg-theme.js"]').length) {
    $('head').append('<script defer src="/assets/precision/mg-theme.js?v=20261105"></script>');
  }
  $('head link[rel=preload][as=image]').filter((_,e) =>
    /\/(stars\.svg|obsidian-space\.webp)/.test($(e).attr('href'))).remove();
  // Legacy global skins used to cascade into controls on every route.
  // Keep the leaf stylesheets for functional components only.
  const retired = new Set([...common, 'product-hero-backdrops.css','gta-guard-flat.css',
    'secure-cinematic.css','original-navigation.css','contact.css']);
  if ($('.policy-reader').length) retired.add('secure-forms.css');
  $('link[rel=stylesheet]').each((_,e) => {
    const file = $(e).attr('href').split('?')[0].split('/').pop();
    if (retired.has(file)) $(e).remove();
  });
  const guide = name.startsWith('game-scam-guard/learn/') || name==='ai/help/index';
  if (guide) {
    main.addClass('a-guide');
    if (!main.attr('id')) main.attr('id','main');
  }
  if (guide || ['game-scam-guard','start','contribute','scan-mods','scan-url','malware-ai-windows',
      'release/sandbox-help-historical'].includes(name)) $('head style').remove();
  if (name==='research/security-motion') {
    // The animation and step keyboard controls belong to the original page.
    // Keep its Persian copy right-to-left even when the global UI is English.
    $('head style,.vignette').remove();
    $('body').removeClass('a-page').addClass('a-motion');
    main.addClass('a-wrap').attr({lang:'fa',dir:'rtl'});
    const hero = main.find('.hero');
    const drawing = $('<figure class="a-motion-art"></figure>');
    drawing.append($('#universe'),hero.find('.orbit-label'),$('#motion').removeClass('mg-motion-toggle'));
    const scroll = hero.find('.hero-bottom').remove();
    hero.wrapInner('<div></div>').append(drawing,scroll);
    main.find('.eyebrow,.orbit-label,.steps small,#stage').attr({lang:'en',dir:'ltr'});
    main.find('.steps').attr('aria-orientation','vertical');
    main.find('.button').addClass('a-action').filter('.primary').addClass('main');
    return;
  }
  if (app) {
    // These pages own their local scanners, forms, and app-specific states.
    if (name==='gta6-security') {
      $('body').removeClass('a-product-page');
      $('head link[href*="/gta6-security.css"],head link[href*="/fusion/fonts.css"]').remove();
      main.addClass('a-wrap');
      return;
    }
    if (name==='ai-product') {
      const art = $('.product-eclipse');
      const caption = art.children('figcaption').remove();
      art.replaceWith($('<figure class="a-orbit">').append(illustration($,'orbit'),caption));
    }
    if (name==='game-scam-guard' || name==='gta-guard') {
      const holder = main.find('.mg-card-hero > .container,.gta-stage').first();
      if (holder.hasClass('container')) holder.wrapInner('<div class="a-lead"></div>');
      holder.addClass('a-app-spread').append(illustration($,images[name]));
    }
    return;
  }
  if (name === 'contact') main.find('.contact-help-links a').addClass('a-action');
  if (name==='products') products($);
  if (main.find('.policy-reader').length) readingGuide($, main.find('.policy-reader'));
  if (name.startsWith('research/')) main.addClass('a-article');
  if (main.find('.workspace-grid').length || name === 'tools') {
    main.addClass('a-work');
    main.find('.grid:has(.tool),.workspace-grid').addClass('a-tools');
  }
  spread($,name);
  main.find('.actions a.btn, .actions button.btn, a.btn, button.btn, a.button').addClass('a-action');
  main.find('.btn.primary,.button.primary,.btn.main').addClass('main');
  main.find('.grid:not(.a-tools),.hub-grid').addClass('a-list');
  main.find('.timeline').addClass('a-process');
}
