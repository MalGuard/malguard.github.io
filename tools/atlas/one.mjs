import {readFileSync} from 'node:fs';
import { createHash } from 'node:crypto';
import workspace from '../../assets/unified-web/workspace.js';
import links from '../../assets/unified-web/link-check.js';

const paths={
  example:'M9 3h6M10 3v6l-6 10q-.6 2 2 2h12q2.6 0 2-2L14 9V3M7 14h10',
  links:'M10 14l4-4m-6 0 4-4a4.25 4.25 0 1 1 6 6l-2 2m0 0-4 4a4.25 4.25 0 1 1-6-6l2-2',
  files:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
  mods:'M7 6h10q3 0 4 8t-6 2H9q-7 6-6-2t4-8zM6 11h4m-2-2v4m7-1h.3m2-2h.3',
  assistant:'M11 3q0 8-8 9 8 0 8 9 1-9 9-9-8-1-9-9zM19 2v5m-2.5-2.5h5',
  'agent-guard':'M4 5l8-3 8 3v6q0 6-8 11-8-5-8-11zM9 12l2 2 4-5',
  arrow:'M5 12h14m-6-6 6 6-6 6'
};
function icon(key){
  return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>';
}
const reports=[
  ['link','Address inspection',links.inspect('http://example.org').summary,
    'This example uses HTTP. Inspect the protocol, hostname and embedded credentials without opening the page. Its contents remain unknown.',
    'The link checker marks HTTP for review and passes the domain and credential checks.'],
  ['file','File fingerprint',createHash('sha256').update(workspace.SAMPLE).digest('hex'),
    'Remove the last line break from a sample file and watch its SHA-256 change. Compare your own file with a trusted copy, right in your browser.',
    'A sample file in the workspace with its full SHA-256 value and a chart of all 32 bytes.']
];

function results(){
  return `<section class="one-results a-wrap" id="results" aria-labelledby="results-title">
    <header><h2 class="a-sr" id="results-title">Sample results</h2></header>
    ${reports.map(([key,name,metric,text,alt])=>`<article class="one-report">
      <figure class="one-photo">
        ${capture(key,alt)}
      </figure>
      <div><p class="signal-label">${name}</p><h3>${key==='link'?'See why a link needs review':'One byte changes the fingerprint'}</h3>
        <p>${text}</p>
        <div class="sample-actions"><a class="one-run" href="/workspace/#example-${key}">${key==='link'?'Run the link check':'Compare files'} ${icon('arrow')}</a><a href="${key==='link'?'/tools.html#link-inspector':'/trust.html#compare-digests'}">${key==='link'?'More checks':'Verify a hash'}</a></div>
        <details><summary>${key==='link'?'Sample result':'Sample SHA-256'}</summary><samp>${metric}</samp></details></div>
      </article>`).join('')}
    <div class="one-notes"><span>Captured in MalGuard Workspace with fixed samples.</span>
      <a href="/security-evidence.html">Public evidence</a><a href="/trust.html#limitations">What results mean</a></div>
  </section>`;
}

function launch(){
  return `<nav aria-label="Open a workspace tool" class="one-dock">${['links','files','mods','assistant'].map((key,i)=>
    '<a '+(i===3?'data-ask aria-haspopup="dialog" href="/ai/"':'href="/workspace/#'+key+'"')+'>'+icon(key)+['Links','Files','Mods','Ask AI'][i]+'</a>'
  ).join('')}</nav>`;
}
function home($){
  const print=$('.a-print').remove(),digest=$('.a-digest').remove();
  $('title').text('MalGuard — Check gaming links and file fingerprints');
  $('.a-title').html('Check a link<br>before you <em>click.</em>').before('<p class="signal-label">Local link checker</p>');
  $('.a-story .lede').text('Inspect a game or mod link in your browser without opening the destination.');
  $('.a-story .ctas').replaceWith(`
    <form class="quick-check" novalidate>
      <label class="a-sr" for="quick-url">Domain or web address</label>
      <div>${icon('links')}<input id="quick-url" dir="ltr" inputmode="url" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="Paste a link or domain" aria-describedby="quick-hint">
      <button type="submit">Check link ${icon('arrow')}</button></div>
      <small id="quick-hint" class="a-sr">Only the address is checked, in your browser.</small>
      <div class="quick-options"><button type="button" id="quick-sample">${icon('example')}Try a sample link</button><a href="/workspace/#files">${icon('files')}Check a file</a></div>
      <section id="quick-output" aria-live="polite" aria-label="Address result" hidden>
        <h2></h2><p></p><ul></ul>
        <p>Page contents, redirects and reputation are unknown. Confirm the domain with the publisher before downloading.</p>
        <a href="/trust.html#limitations">How to interpret this result</a>
      </section>
    </form>`);
  $('.a-story').after(`<figure class="terrain" aria-label="Interactive address checks" aria-describedby="terrain-key">
    <div class="peaks">
      <canvas width="1360" height="988" aria-hidden="true"></canvas>
      ${['Protocol','Hostname','Credentials'].map(name=>'<button type="button" aria-pressed="false" data-peak>'+name+'<span></span></button>').join('')}
    </div>
    <figcaption>
      <div class="terrain-steps">
      <button type="button" aria-label="Previous example" data-step="-1">${icon('arrow')}</button>
      <output aria-live="polite"></output>
      <button type="button" aria-label="Next example" data-step="1">${icon('arrow')}</button>
      </div>
      <small id="terrain-key">Select a peak for details. Height doesn’t measure risk.</small>
    </figcaption>
  </figure>`);
  $('head').append('<script defer src="/assets/atlas/terrain.js"></script>');
  $('.a-hero').after('<nav class="check-index a-wrap" aria-label="Explore checks"><a href="#results">Sample results</a><a href="#sample-art">File comparison</a><a class="a-try" href="#product-demo">Interactive demo</a><a href="/gta6-security.html">GTA VI Security</a></nav>');
  $('.check-index a').append(icon('arrow'));
  $('.check-index').after(results());
  $('#results').after($('<div class="one-proof a-wrap"></div>').append(print,digest));
  $('.a-sample').before('<div class="one-heading a-wrap"><p class="eyebrow">Interactive demo</p><h2>See how each check works.</h2><p>Run a sample and select “View checks” to read the rules. AI draft and Agent simulate policies. Agent Guard is in development.</p></div>');
  $('.a-products h2').text('More ways to check.');
  $('.a-method h2').text('How to read a scan.');
  $('.a-method .live-section-summary').text('Check what the tool inspected and what it could not read.');
  $('.a-research .eyebrow').text('Game security');
  $('.a-research h2').text('Check a GTA VI download claim.');
  $('.a-introduction h2').text('Ask about your result.');
  $('.a-introduction .a-ai-label').text('Guest guide');
  $('.a-introduction .a-scene-lead').text('Review an address in this device preview. The site guide explains the rules in English or Persian.');
  $('.a-toolbar .demo-brand span').text('Sample checks');
  $('.a-console .chiprow').after('<small class="policy-label" hidden>Policy simulation · no action runs</small>');
  $('.search-links').prepend('<a href="/gallery.html" data-search-terms="gallery screenshots تصاویر"><strong>Product gallery</strong><span>Link and file examples</span></a><a href="/#results" data-search-terms="sample results نتایج"><strong>Sample results</strong><span>Repeat a local check</span></a>');
  $('.one-notes').append('<a href="/gallery.html">Product gallery</a>');
}
function workbench($){
  const panel=$('.mg-workspace');
  panel.addClass('one-work');
  $('#workspace-link-form').attr('novalidate','');
  $('#workspace-link-input').attr({placeholder:'example.org or a full link','aria-describedby':'workspace-link-result'});
  $('#workspace-sample').text('Sample · 49 bytes').after('<button type="button" class="btn a-action" id="workspace-short">Remove line break · 48 bytes</button>');
  $('#workspace-file-result').attr('aria-live','polite');
  $('#files .mg-hex').after('<p class="file-note">Compare both samples. Removing the last line break changes the hash. For your own file, compare with a trusted source.</p><a class="workspace-deep" href="/trust.html#compare-digests">Compare two fingerprints</a>');
  panel.find('> .eyebrow,> .lede').remove();
  panel.find('h1').text('Workspace');
  const grid=panel.find('.workspace-grid');
  grid.append($('#agent-guard').addClass('workspace-pane'));
  const nav=panel.find('.workspace-jumps');
  nav.find('a').each((_,a)=>{
    const key=$(a).attr('href').slice(1);
    $(a).prepend(icon(key)).attr('aria-controls',key);
    $('#'+key).attr({'aria-labelledby':key+'-heading',tabindex:'-1'}).find('h2').attr('id',key+'-heading');
  });
  nav.find('[href="#assistant"]').html(icon('assistant')+'Ask AI');
  nav.find('[href="#agent-guard"]').html(icon('agent-guard')+'Agent Guard');
  nav.add(grid).wrapAll('<div class="one-console"></div>');
  $('#workspace-link-form').after('<a class="one-example" href="#example-link">Try a sample address</a>');
  panel.find('h1').wrap('<div class="one-top"></div>').after('<a href="/#results">Sample results '+icon('arrow')+'</a>');
}
export function compose($,page,record){
  if (page==='trust.html') $('.mg-verify').attr('id','compare-digests');
  $('body').addClass('one');
  const headings={
    'about.html':'About MalGuard.',
    'app.html':'Get the Windows scanner.',
    'security-evidence.html':'Security evidence.',
    'privacy.html':'What stays on your device?',
    'download.html':'Before you install.',
    'support.html':'Get help with MalGuard.',
    'labs.html':'Gaming security research.',
    'press.html':'MalGuard press kit.',
    'start.html':'Start with a security check.'
  };
  if(headings[page]) $('main h1').first().text(headings[page]);
  if(page==='security-evidence.html') $('.a-lead > p').first().text('Compare published project records with independent checks. Each section explains what the evidence covers and where it stops.');
  if(page==='about.html') $('.a-lead > p').first().text('MalGuard is an open-source security project for players. Check links and compare files in your browser, or inspect GTA V mods with the Windows preview.');

  if(page==='index.html'){
    home($);
    $('.one-proof').before($(record).addClass('a-wrap'));
  }
  if(page==='trust.html' || page==='security-evidence.html') $('.a-intro').after(record);
  if(page==='workspace/index.html') workbench($);
  $('.a-mast .home-menu nav a[href="/trust.html"],.a-mast .nav-links a[href="/trust.html"]').first().before('<a href="/#results">Sample results</a>');
  $('.a-footer nav a[href="/trust.html"]').first().after('<a href="/#results">Sample results</a>');
  $('.a-footer nav a[href="/tools.html"]').slice(1).remove();
  if(page==='products.html'){
    $('main h1').first().text('Inside MalGuard.').after(launch());
  }
  $('.a-footer nav a[href="/trust.html"]').first().after('<a href="/gallery.html">Product gallery</a>');
  $('.a-mast .home-menu nav,.a-mast #navLinks').first().append('<a href="/gallery.html">Product gallery</a>');
  if (page==='docs.html'){
    $('.a-lead h1').text('Find a guide.');
    $('.a-lead > p').first().text('Search by task, tool or warning. Start with a link, a file or a scan result.');
    $('#mg-filter').attr('placeholder','Search guides');
  }
  if(page==='tools.html'){
    $('.a-lead h1').text('Inspect a link or file.');
    $('.a-lead > p').first().text('Review domain names, ports and brand lookalikes, or calculate a file fingerprint. Both tools run in this browser.');
    $('.a-lead').append('<div class="ctas"><a class="btn main" href="#link-inspector">Inspect a link</a><a class="btn" href="#file-fingerprint">Fingerprint a file</a></div>');
    $('#inspectButton').after('<button type="button" class="btn a-action" id="tools-example">Try a sample</button>');
    $('#urlInput').attr('placeholder','example.org or a full link');
    $('#urlResult,#hashResult').attr('aria-live','polite');
  }
  if (page==='trust.html'){
    $('.a-lead h1').text('Verify a download.');
    $('.a-lead > p').first().text('Review the release record and compare the published SHA-256 with the fingerprint of your copy.');
    $('.a-lead').append('<div class="ctas"><a class="btn main" href="#compare-digests">Compare fingerprints</a></div>');
  }
  if (page==='gta6-security.html') gameGuide($);
  finishShell($,page);
  // A diagonal arrow can fall back to a colored emoji or a missing glyph.
  $('a,button').find('*').addBack().not('svg,path,script,style').contents().each((_,node)=>{
    if(node.type!=='text' || !node.data.includes('↗'))return;
    node.data=node.data.replaceAll('↗','').trimEnd();
    $(node).after('<svg class="out-arrow" aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 13 13 3M4 3h9v9"/></svg>');
  });

}

// Counts are reported by the versioned project manifest. Only the file size
// and checksum are verified again by this build. No scanner is executed here.
export function releaseRecord(release, bytes){
  const {version, verification, sha256, size, authenticodeSigned} = release;
  if (!/^\d+(\.\d+){2}$/.test(version) || typeof authenticodeSigned!=='boolean'
      || bytes.length !== size || createHash('sha256').update(bytes).digest('hex') !== sha256)
    throw Error('Cannot publish an inconsistent release record');
  const tests = ['Linux','Windows'].map(platform=>{
    const {passed, skipped}=verification[platform.toLowerCase()];
    if (![passed,skipped].every(n=>Number.isSafeInteger(n) && n>=0)) throw Error('Invalid release test counts');
    return `<div><dt>${platform}</dt><dd><b>${passed.toLocaleString('en-US')}</b> passed<span>${skipped} skipped</span></dd></div>`;
  }).join('');
  return `<section class="one-ledger" id="release-record" aria-labelledby="record-heading">
    <div><p class="eyebrow">Project report / v${version}</p>
      <h2 id="record-heading">Release checks.</h2>
      <p>MalGuard’s engineering tests cover the software build. They do not measure malware detection accuracy.</p>
      <a href="/release/malguard-current-release.json">View source data</a>
    </div>
    <div><dl>${tests}</dl>
      <details><summary>Windows installer · ${authenticodeSigned?'Signed':'Unsigned preview'}</summary>
      <p>The site build checked the installer size (${size.toLocaleString('en-US')} bytes) and SHA-256 against the release record. A matching hash confirms file integrity, not publisher identity.</p>
      <code>${sha256}</code><a href="/trust.html#compare-digests">Compare fingerprints →</a>
      </details>
    </div></section>`;
}

function gameGuide($){
  const copy=$('.gta6-hero-copy');
  copy.find('h1').html('<span class="gta6-type-line">GTA VI.</span> <span class="gta6-type-line">Check the source.</span>');
  copy.find('.gta6-lead').text('Check the link behind a download offer, then compare the claim with Rockstar’s official listing.');
  copy.find('.primary').text('Check a link');
  copy.find('.secondary').text('Read the research');
  $('.gta6-review').insertAfter('.gta6-hero');
  $('.gta6-review-heading .gta6-section-kicker').text('01 / Link check');
  $('#url-review-title').text('What does the address reveal?');
  $('.gta6-review-heading p:not(.gta6-section-kicker)').text('Inspect the hostname, protocol and wording for signs of impersonation.');
  $('#gta6-url-form label').text('Domain or web address');
  $('#gta6-url-form button').text('Check link');
  $('#gta6-url-help').text('The address stays in this browser. MalGuard does not visit the page.');
  $('#gta6-url-help').after('<button type="button" id="gta-example">Try a sample offer</button>');
  $('#gta6-url-result').attr({'aria-live':'polite',role:'status'});
  const release=$('.gta6-release');
  release.find('.gta6-section-kicker').text('02 / Publisher information');
  release.find('h2').text('Check the platform and release.');
  release.find('> div:first-child > p:last-child').html('Reviewed 14 December 2026. Rockstar’s launch notice is dated <time datetime="2026-11-19">19 November 2026</time>. Check the publisher for changes since that notice.');
  release.find('.gta6-release-facts').html('<div><span>Release date</span><strong>19 Nov 2026</strong></div><div><span>Platforms in the notice</span><strong>PS5 · Xbox Series X|S</strong></div><div><span>PC or demo offers</span><strong>Verify separately</strong></div>');
  release.find('.gta6-inline-note').html('<a href="https://www.rockstargames.com/VI/out-now">Launch notice</a> · <a href="https://www.rockstargames.com/newswire/article/39akk424a9oo53/grand-theft-auto-vi-now-available">Rockstar Newswire</a> · <a href="https://www.rockstargames.com/VI">Current official listing</a>');
  $('.gta6-incidents .gta6-section-kicker').text('03 / Documented incidents');
  $('#incidents-title').text('Reported download scams');
  $('#research-title').text('How fake offers earn trust');
  $('#checklist-title').text('Before you download');
  $('#roadmap-title').text('Available tools and planned work');
  $('.gta6-main .mg-jump nav').empty().append($('.gta6-main section h2[id]').map((_,el)=>$('<a>').attr('href','#'+el.attribs.id).text($(el).text())[0]).get());
}

// Capture the complete control at both breakpoints, keeping the pixels and
// aspect ratio of each real session. The text equivalent stays on the page.
export function gallery($) {
  $('title').text('Product gallery · MalGuard');
  $('meta[property^="og:"],script[type="application/ld+json"],meta[name^="twitter:"]').remove();
  $('link[rel=canonical]').attr('href','https://malguard.site/gallery.html');
  $('meta[name=description]').attr('content','See and repeat local checks in MalGuard.');
  $('a[aria-current]').removeAttr('aria-current');
  $('main').removeClass('directory').html(`<div class="gallery-page a-wrap">
    <p class="eyebrow">Product gallery</p><h1>Inside a check.</h1>
    <p>These screenshots show local checks on sample data. Follow each link to try the same tool.</p>
    ${[
      ['link','Read an HTTP warning','The address uses HTTP. Two other checks passed, but the destination was never opened.','/workspace/#example-link','Repeat the link check'],
      ['file','Fingerprint 49 bytes','The browser calculates a SHA-256 digest and plots its 32 bytes.','/workspace/#example-file','Calculate the fingerprint'],
      ['short','Remove the last line break','The 48-byte version has a different hash. This shows a change in content, not whether the file is safe.','/workspace/#files','Compare both samples'],
      ['offer','Question a download offer','The sample uses HTTP and puts a game name in an unrelated domain. Verify the offer with the publisher.','/gta6-security.html#url-review','Review a sample offer']
    ].map(([key,title,desc,href,label])=>`<figure class="gallery-shot"><h2>${title}</h2>
      ${capture(key,title)}<figcaption>${desc} <a href="${href}">${label}</a></figcaption></figure>`).join('')}
  </div>`);
}
function capture(key,alt){
  const size=src=>{
    const data=readFileSync(new URL('../../assets/atlas/'+src,import.meta.url));
    if(data.toString('ascii',12,16)!=='VP8 ') throw Error('Expected lossy WebP capture '+src);
    return 'width="'+(data.readUInt16LE(26)&16383)+'" height="'+(data.readUInt16LE(28)&16383)+'"';
  };
  const full='result-'+key+'.webp', mobile='result-'+key+'-mobile.webp';
  return `<picture><source media="(max-width:760px)" srcset="/assets/atlas/${mobile}" ${size(mobile)}>
    <img alt="${alt}" loading="lazy" src="/assets/atlas/${full}" ${size(full)}></picture>`;
}

// Keep route-specific footer links while giving compact pages a usable site map.
function finishShell($,page){
  const grid=$('.a-footer .mg-footer-grid');
  const fa=$('html').attr('lang')==='fa';
  const ask='<a href="/ai/" data-ask aria-haspopup="dialog">Ask AI</a>';
  if(grid.is('.a-compact-footer')){
    const context=$('<div class="foot-context"></div>').append(grid.contents());
    grid.removeClass('a-compact-footer').addClass('site-index').append(
      '<div><a class="a-brand" href="/"><img src="/assets/unified-web/malguard.svg" width="36" height="36" alt="">MalGuard</a><p>'+
      (fa?'راهنمای بررسی لینک‌ها و فایل‌های بازی':'Link and file checks for players.')+'</p></div>',
      '<nav><strong>'+(fa?'ابزارها':'Checks')+'</strong><a href="/workspace/">'+(fa?'فضای کار':'Workspace')+'</a><a href="/tools.html">'+(fa?'ابزارهای محلی':'Local tools')+'</a><a href="/#results">'+(fa?'نتایج نمونه':'Sample results')+'</a>'+ask+'</nav>',
      '<nav><strong>'+(fa?'راهنما':'Learn')+'</strong><a href="/docs.html">'+(fa?'مستندات':'Documentation')+'</a><a href="/gallery.html">'+(fa?'گالری':'Product gallery')+'</a><a href="/support.html">'+(fa?'پشتیبانی':'Support')+'</a></nav>',context);
    context.find('a[href="/gallery.html"],a[href="/#results"]').remove();
  }else if(!grid.find('nav').length){
    grid.find('a[href="/tools.html"]').first().before('<a href="/workspace/">Workspace</a>');
    grid.find('a[href="/trust.html"]').first().after('<a href="/#results">Sample results</a>');
    grid.find('a[href="/docs.html"]').first().after('<a href="/gallery.html">Product gallery</a>');
    grid.children().first().find('p').slice(1).text('Review the evidence before downloading.').slice(1).remove();
  }
  if(page==='index.html'){
    $('.a-poster').html(capture('offer','Sample review of an HTTP link that uses a game name on an unrelated domain.'));
    $('.a-research .btn').text('Open GTA VI Security');
    $('.a-dusk').remove();
    $('.a-platforms > p').text('The guest guide uses public MalGuard pages. Model options depend on your device or an available service.');
    $('.a-device-label').prepend('Browser preview · ');
  }
  if(page==='trust.html'){
    const links=$('.a-lead > .actions');
    links.find('a').removeClass('btn primary main secondary a-action');
    links.addClass('reference-links').appendTo('.a-lead');
  }
  if(page==='docs.html'){
    $('.a-lead .mg-jump').before($('.mg-finder'));
  }
  if(page==='ai-product.html'){
    $('.ai-product-hero-copy p:not(.eyebrow)').text('Ask about a warning or find the right tool. The guest guide uses public MalGuard pages, in English or Persian.');
    $('.a-orbit figcaption').remove();
    $('.ai-product-note > a').text('Review security and privacy');
    $('.ai-section-title h2').first().text('Where can I use it?');
  }
}
