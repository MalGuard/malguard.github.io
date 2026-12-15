import {icon} from './icons.mjs';
import {capture} from './capture.mjs';

export function docs($) {
  const page=$('main').addClass('guidebook');
  const top=page.find('.a-intro');
  const index=top.find('.mg-jump');
  const finder=page.find('.mg-finder');
  finder.find('label').text('Search documentation').addClass('a-sr');
  finder.find('#mg-filter').attr({placeholder:'Search guides', 'aria-describedby':'topic-count'})
    .wrap('<div class="topic-field"></div>').before(icon('search'));
  finder.find('output').attr({id:'topic-count','aria-live':'polite'});
  top.empty().append(`
    <img width="112" height="112" alt="" src="/assets/atlas/pages.webp">
    <h1>Find a guide.</h1>
    <p>Search MalGuard documentation by tool, task or warning.</p>`,finder,index);
  const articles=page.find('#getting-started article');
  const [install,browser,mods]=articles.get().map(node=>$(node));
  browser.insertBefore(install);
  const topics=page.find('#getting-started article');
  const entries=[
    ['Browser tools','Inspect a link without visiting it, or calculate a file’s SHA-256 in this browser.','links'],
    ['Windows setup','Check the release details and system requirements before installing the Windows scanner.','files'],
    ['GTA Guard','Find out which GTA V mods the Windows scanner can inspect and how its static analysis works.','mods']
  ];
  topics.each((i,node)=>{
    const [title,text,key]=entries[i];
    const item=$(node);
    item.find('h3').replaceWith('<h2>'+icon(key)+title+'</h2>');
    item.find('p').first().text(text);
  });
  // Preserve the download, isolation and troubleshooting routes, without
  // making them compete with the primary GTA Guard guide.
  mods.find('p').last().wrap('<details></details>').before('<summary>More resources</summary>');
  page.find('[data-topic] p').removeAttr('style');
  page.find('[data-topic] a').each((_,a)=>{
    const link=$(a);
    link.text(link.text().replace(/\s*→$/,'')).append(icon('arrow'));
  });
  page.find('.a-process>*').attr('data-topic','');
  page.find('#contributors .container').attr('data-topic','');
  finder.after('<div class="topic-empty" hidden><h2>No matching guide</h2><p>Try “link”, “Windows” or “privacy”.</p><button type="button">Show all guides</button></div>');
}

export function trust($, record, release) {
  const page=$('main').addClass('trust-center');
  const lead=page.find('.a-lead');
  const current=page.find('.a-intro');
  const sources=lead.find('.actions');
  sources.find('a').removeClass('btn primary main secondary a-action');
  sources.addClass('reference-links');
  const index=lead.find('.mg-jump');
  index.find('nav').prepend('<a href="#release-record">Build verification</a>');
  const summary=$(`<div class="trust-summary">
    <span class="trust-label">${icon('lock')}Trust Center</span>
    <h1>Verify a download.</h1>
    <p>Compare the SHA-256 of your file with the value published by a source you trust. Both values stay in this browser.</p>
    <a class="a-action main" href="/tools.html#file-fingerprint">Get a file fingerprint ${icon('arrow')}</a>
  </div>`);
  summary.append(sources,index);
  current.empty().append(summary,`
    <section class="mg-verify" id="compare-digests" aria-labelledby="compare-heading">
      <h2 id="compare-heading">Compare fingerprints</h2>
      <div class="hash-reference">
        <label for="published">Published SHA-256</label>
        <button data-release type="button">Use v${release.version}</button>
      </div>
      <input id="published" placeholder="Paste a trusted hash" dir="ltr" aria-describedby="compare-status" spellcheck="false" autocomplete="off" autocapitalize="off">
      <label for="own-hash">Your file’s SHA-256</label>
      <input id="own-hash" placeholder="Paste your file’s hash" dir="ltr" aria-describedby="compare-status" spellcheck="false" autocomplete="off" autocapitalize="off">
      <div class="compare-footer">
        <output id="compare-status" for="published own-hash" aria-live="polite">Enter both values to compare.</output>
        <button type="button" class="clear-hash" hidden>Clear</button>
      </div>
      <p>v${release.version} is the ${release.authenticodeSigned?'signed':'unsigned'} Windows installer. Matching hashes alone cannot prove a file is safe.</p>
    </section>`);
  current.after(record);
  // Source the visible fields and the one-click comparison from the same
  // manifest whose size and digest were verified by the build.
  $('#trustReleaseVersion').text('v'+release.version+' · Windows x64');
  $('#trustReleaseSource').text(release.sourceCommit);
  $('#trustReleaseSha').text(release.sha256);
  page.find('.one-ledger details a').attr('href','#compare-digests');
  // Link to the current status. Loading a remote badge for every reader
  // discloses a visit and risks leaving a broken image when offline.
  page.find('img[src^="https://www.bestpractices.dev/"]').parent('a')
    .removeAttr('aria-label').addClass('badge-link').text('OpenSSF project record');
}

export function gallery($) {
  $('title').text('Product gallery · MalGuard');
  $('meta[property^="og:"],script[type="application/ld+json"],meta[name^="twitter:"]').remove();
  $('link[rel=canonical]').attr('href','https://malguard.site/gallery.html');
  $('meta[name=description]').attr('content','See and repeat local link and file checks using MalGuard sample data.');
  $('a[aria-current]').removeAttr('aria-current');
  $('.a-mast a[href="/gallery.html"]').attr('aria-current','page');
  const items=[
    ['link','HTTP warning','Read the hostname','This sample uses HTTP. The hostname and username checks passed. The destination was never opened.','/workspace/#example-link','Repeat the link check'],
    ['file','Original file','Fingerprint 49 bytes','The browser calculates SHA-256 from a short line of text. Copy the result to compare it with the next sample.','/workspace/#example-file','Calculate the fingerprint'],
    ['short','Edited file','Remove one line break','The edited file is one byte shorter. Its different hash tells you the content changed. It cannot tell you if the file is safe.','/workspace/#example-short','Check the edited file'],
    ['offer','GTA VI offer','Check the domain name','A game name appears in the address, but the host is outside rockstargames.com. Check the offer with the publisher before downloading.','/gta6-security.html#sample-offer','Review the offer']
  ];
  $('main').removeClass('guidebook directory edition').addClass('gallery-page').html(`
    <header class="gallery-top">
      <span class="eyebrow">Product gallery</span><h1>Inside a check.</h1>
      <p>Four screenshots from MalGuard. Use the same sample data to try each check in your browser.</p>
      <nav aria-label="Jump to a screenshot">${items.map(([key,name])=>'<a href="#photo-'+key+'">'+name+'</a>').join('')}</nav>
    </header>
    ${items.map(([key,name,title,desc,href,label],i)=>`<figure id="photo-${key}" class="gallery-shot">
      <figcaption>
        <span class="eyebrow">0${i+1} / ${name}</span>
        <h2>${title}</h2><p>${desc}</p>
        <a href="${href}">${label} ${icon('arrow')}</a>
      </figcaption>
      ${capture(key,name+' in MalGuard')}
    </figure>`).join('')}`);
}
