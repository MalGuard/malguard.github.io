import { createHash } from 'node:crypto';
import workspace from '../../assets/unified-web/workspace.js';
import links from '../../assets/unified-web/link-check.js';

const paths={
  links:'M10 14l4-4m-6 0 4-4a4.25 4.25 0 1 1 6 6l-2 2m0 0-4 4a4.25 4.25 0 1 1-6-6l2-2',
  files:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
  mods:'M7 6h10q3 0 4 8t-6 2H9q-7 6-6-2t4-8zM6 11h4m-2-2v4m7-1h.3m2-2h.3',
  assistant:'M11 3q0 8-8 9 8 0 8 9 1-9 9-9-8-1-9-9zM19 2v5m-2.5-2.5h5',
  'agent-guard':'M4 5l8-3 8 3v6q0 6-8 11-8-5-8-11zM9 12l2 2 4-5',
  arrow:'M5 12h14m-6-6 6 6-6 6',zoom:'M5 10V5h5m4 0h5v5m0 4v5h-5m-4 0H5v-5'
};
function icon(key){
  return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>';
}
const link=links.inspect('http://example.org');
const hex=createHash('sha256').update(workspace.SAMPLE).digest('hex');
const reports=[
  ['link','Address inspection',link.heading,link.summary,
    'The sample uses HTTP. MalGuard reads the address without contacting the destination. This check cannot tell you what the page contains.',
    'The link checker marks HTTP for review and passes the domain and credential checks.'],
  ['file','File fingerprint',Buffer.byteLength(workspace.SAMPLE)+' bytes. One fingerprint.',hex,
    'The workspace calculates SHA-256 in your browser. Compare it with a trusted copy to catch changes. A match alone cannot establish safety.',
    'A sample file in the workspace with its full SHA-256 value and a chart of all 32 bytes.']
];

function results(){
  return `<section class="one-results a-wrap" id="results" aria-labelledby="results-title">
    <header><p class="eyebrow">Workspace / Sample results</p><h2 id="results-title">Results you can reproduce.</h2></header>
    ${reports.map(([key,name,title,metric,text,alt])=>`<article class="one-report">
      <a class="one-photo" href="/assets/atlas/result-${key}.webp" aria-label="Enlarge screenshot of ${name.toLowerCase()}" aria-haspopup="dialog">
        <img src="/assets/atlas/result-${key}.webp" alt="${alt}" width="2080" height="${key==='link'?1274:1290}"  loading="lazy">
        <span>${icon('zoom')}</span></a>
      <div><p class="eyebrow">${name}</p><h3>${title}</h3>
        <samp>${metric}</samp><p>${text}</p>
        <a class="one-run" href="/workspace/#example-${key}">Repeat this check ${icon('arrow')}</a></div>
      </article>`).join('')}
    <div class="one-notes"><span>Captured in MalGuard Workspace with fixed samples.</span>
      <a href="/security-evidence.html">Public evidence ↗</a><a href="/trust.html#limitations">What results mean ↗</a></div>
    <dialog class="one-view" aria-label="Workspace screenshot"><form method="dialog"><button aria-label="Close screenshot">×</button><button type="button" class="one-zoom" aria-pressed="false">Zoom</button></form><div tabindex="0" role="region" aria-label="Screenshot"><img alt=""></div></dialog>
  </section>`;
}

function launch(){
  return `<nav aria-label="Open a workspace tool" class="one-dock">${['links','files','mods','assistant'].map((key,i)=>
    '<a '+(i===3?'data-ask aria-haspopup="dialog" href="/ai/"':'href="/workspace/#'+key+'"')+'>'+icon(key)+['Links','Files','Mods','Ask AI'][i]+'</a>'
  ).join('')}</nav>`;
}
function home($){
  const print=$('.a-print').remove(),digest=$('.a-digest').remove();
  $('.a-hero').prepend('<img class="one-art" width="2560" height="1280" fetchpriority="high" alt="" src="/assets/atlas/ridge-2560.webp" srcset="/assets/atlas/ridge-1200.webp 1200w, /assets/atlas/ridge-2560.webp 2560w" sizes="100vw">');
  $('.a-title em').before(' ');
  $('.a-story .lede').text('Check links, fingerprint files and inspect game mods before you play.');
  $('.a-story .main').text('Open workspace');
  $('.a-story').after(launch());
  $('.a-hero').after(results());
  $('#results').after($('<div class="one-proof a-wrap"></div>').append(print,digest));
  $('.a-sample').before('<div class="one-heading a-wrap"><p class="eyebrow">Interactive demo</p><h2>Try a scan.</h2><p>Explore each decision with built-in samples, then open the reports to see why.</p></div>');
  $('.a-products h2').text('One workspace. More ways to check.');
}
function workbench($){
  const panel=$('.mg-workspace');
  panel.addClass('one-work');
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
  if(['trust.html','tools.html','docs.html','security-evidence.html','products.html','gta-guard.html','game-scam-guard.html','download.html'].includes(page)){
    const slot=page==='products.html' ? $('.a-collection') :
      page==='trust.html'||page==='security-evidence.html' ? $('#release-record') :
      $('main .a-intro,main .a-app-spread,main h1').first();
    slot.after('<aside class="one-discover"><a href="/#results"><img src="/assets/atlas/result-link.webp" alt="" width="208" height="127" loading="lazy"><span>Sample results<strong>See how MalGuard checks a link and a file.</strong></span>'+icon('arrow')+'</a></aside>');
  }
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
      <a href="/release/malguard-current-release.json">View source data ↗</a>
    </div>
    <div><dl>${tests}</dl>
      <details><summary>Windows installer · ${authenticodeSigned?'Signed':'Unsigned preview'}</summary>
      <p>The site build checked the installer size (${size.toLocaleString('en-US')} bytes) and SHA-256 against the release record. A matching hash confirms file integrity, not publisher identity.</p>
      <code>${sha256}</code><a href="/trust.html#compare-digests">Compare fingerprints →</a>
      </details>
    </div></section>`;
}
