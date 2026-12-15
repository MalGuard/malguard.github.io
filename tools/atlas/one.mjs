import {workbench, tools} from './workbench.mjs';
import { createHash } from 'node:crypto';
import {docs,trust} from './reference.mjs';
import {navigation} from './navigation.mjs';
import {icon} from './icons.mjs';

function launch(){
  return `<nav aria-label="Open a workspace tool" class="one-dock">${['links','files','mods','assistant'].map((key,i)=>
    '<a '+(i===3?'data-ask aria-haspopup="dialog" href="/ai/"':'href="/workspace/#'+key+'"')+'>'+icon(key)+['Links','Files','Mods','Ask AI'][i]+'</a>'
  ).join('')}</nav>`;
}
export function compose($,page,record,release){
  $('body').addClass('one');
  // The retired iOS prototype is excluded from all public builds.
  $('main a[href="/ios-preview/"]').attr('href','/examples.html#malguard-ai-preview')
    .text('View the device demo');
  if (page==='trust.html') $('#limitations li').filter((_,item)=>$(item).text().includes('iPhone browser preview'))
    .text('The browser demo does not include Windows isolation features.');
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
  if(page==='about.html') $('.a-lead > p').first().text('MalGuard is developing permission controls for AI agents. Try a simulated request, check a link or compare files in your browser. A separate Windows preview inspects GTA V mods.');

  if(page==='security-evidence.html') $('.a-intro').after(record);
  if(page==='workspace/index.html') workbench($);
  if(page==='tools.html') tools($);
  if(page==='products.html'){
    $('main h1').first().text('Inside MalGuard.').after(launch());
    $('.a-reference-lead > p').last().text('Check links and files now, or try the simulation for AI agent permissions. The Windows scanner is an unsigned preview.');
    const concept=$('.a-collection article').filter((_,e)=>$(e).find('h2').text()==='Agent Guard');
    concept.find('h2').text('MalGuard for AI agents');
    concept.find('.a-illustration img').attr('src','/assets/atlas/agent-stack-small.webp');
    concept.find('p').text('Try the permission simulator. Change a proposed action and see which rules pass. No agent is connected.');
    concept.find('a').first().attr('href','/#agent-demo').text('Try the demo');
    $('#agent-guard-title').text('Agent permissions in MalGuard');
    $('#agent-guard-title+p').text('MalGuard, previously called Agent Guard, is in development. Planned controls include limiting file access, requiring approval for sensitive actions and revoking access.');
    $('#agent-guard-title+p+p').text('The interactive simulation checks a sample request. Approval alone cannot authorize a read outside the allowed folder.');
    $('#agent-guard a').before('<a class="a-action main" href="/#agent-demo">Try the demo</a> ');
    $('.mg-jump a').each((_,a)=>{
      const target=$(a).attr('href');
      if([concept.find('h2').attr('id'),'agent-guard-title'].includes(target.slice(1)))$(a).text($(target).text());
    });
  }
  if (page==='docs.html') docs($);
  if (page==='trust.html') trust($,record,release);
  if (page==='gta6-security.html') gameGuide($);
  navigation($);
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
    <div><p class="eyebrow">Release v${version}</p>
      <h2 id="record-heading">Build verification</h2>
      <p>These are the project’s software test results. They don’t measure malware detection accuracy.</p>
      <a href="/release/malguard-current-release.json">View release record</a>
    </div>
    <div><dl>${tests}</dl>
      <details><summary>Windows installer · ${authenticodeSigned?'Signed':'Unsigned preview'}</summary>
      <p>The site build checked the installer size (${size.toLocaleString('en-US')} bytes) and SHA-256 against the release record. A matching hash confirms file integrity, not publisher identity.</p>
      <code>${sha256}</code><a href="/trust.html#compare-digests">Compare fingerprints</a>
      </details>
    </div></section>`;
}

function gameGuide($){
  const copy=$('.gta6-hero-copy');
  $('.gta6-breadcrumb,.gta6-center-caption,.gta6-visual-foot').remove();
  copy.find('.gta6-eyebrow').text('Game security guide');
  copy.find('h1').text('GTA VI Security');
  $('.gta6-hero-visual').attr('aria-hidden','true');
  $('.gta6-tool-footer span').text('A separate service with its own coverage and account requirements.');
  copy.find('.gta6-lead').text('Check the link behind a download offer, then compare the claim with Rockstar’s official listing.');
  copy.find('.primary').text('Check a link');
  copy.find('.secondary').text('Read the research');
  $('.gta6-review').insertAfter('.gta6-hero');
  $('.gta6-review-heading .gta6-section-kicker').text('01 / Link check');
  $('#url-review-title').text('Inspect an offer');
  $('.gta6-review-heading p:not(.gta6-section-kicker)').text('Inspect the hostname, protocol and wording for signs of impersonation.');
  $('#gta6-url-form label').text('Domain or web address');
  $('#gta6-url-input').attr({placeholder:'example.org or a full link',dir:'ltr','aria-errormessage':'gta6-url-result'});
  $('.gta6-review-heading .gta6-tool-tag').remove();
  $('#gta6-url-form button').text('Check link');
  $('#gta6-url-help').text('The address stays in this browser. The page and its files are not scanned.');
  $('#gta6-url-help').after('<button type="button" id="gta-example">Try a sample offer</button>');
  $('#gta6-url-result').attr({'aria-live':'polite',role:'status'});
  const release=$('.gta6-release');
  release.find('.gta6-section-kicker').text('02 / Publisher information');
  release.find('h2').text('What Rockstar announced');
  release.find('> div:first-child > p:last-child').html('Rockstar announced launch availability for PlayStation 5 and Xbox Series X|S on <time datetime="2026-11-19">19 November 2026</time>. Check the current listing for any changes. Sources reviewed <time datetime="2026-12-15">15 December 2026</time>.');
  release.find('.gta6-release-facts').html('<div><span>Release date</span><strong>19 Nov 2026</strong></div><div><span>Platforms in the notice</span><strong>PS5 · Xbox Series X|S</strong></div><div><span>PC or demo offers</span><strong>Verify separately</strong></div>');
  release.find('.gta6-inline-note').html('<a href="https://www.rockstargames.com/VI/out-now">Launch notice</a> · <a href="https://www.rockstargames.com/newswire/article/39akk424a9oo53/grand-theft-auto-vi-now-available">Rockstar Newswire</a> · <a href="https://www.rockstargames.com/VI">Current official listing</a>');
  $('.gta6-incidents .gta6-section-kicker').text('03 / Documented incidents');
  $('#incidents-title').text('Reported download scams');
  $('#research-title').text('How fake offers earn trust');
  $('#checklist-title').text('Before you download');
  $('#roadmap-title').text('Available tools and planned work');
  $('.gta6-checklist .gta6-section-kicker').text('04 / Checklist');
  $('.gta6-roadmap .gta6-section-kicker').text('05 / Coverage');
  $('.gta6-research .gta6-section-kicker').text('Research advisory');
  $('.gta6-research .primary').text('Open the reader');
  $('.gta6-research .secondary').text('Read the PDF');
  $('.gta6-research p:not(.gta6-section-kicker)').text('Read the MalGuard advisory on impersonation, wallet scams and fake downloads. It includes the sources and limits of the investigation.');
  $('.gta6-steps li').each((i,el)=>{
    const row=$(el);
    const id='gta-step-'+i;
    const title=row.find('strong');
    const label=$('<label>').attr('for',id).text(title.text());
    title.replaceWith(label);
    row.prepend($('<input type="checkbox">').attr('id',id));
    row.children('span').attr('aria-hidden','true');
  });
  $('.gta6-steps').wrap('<div class="guide-list"></div>').after(
    '<div class="guide-progress"><output aria-live="polite"></output><button type="button" disabled>Reset checklist</button></div>');
  $('.gta6-main .mg-jump nav').empty().append($('.gta6-main section h2[id]').map((_,el)=>$('<a>').attr('href','#'+el.attribs.id).text($(el).text())[0]).get());
}

// Capture the complete control at both breakpoints, keeping the pixels and
// aspect ratio of each real session. The text equivalent stays on the page.
function finishShell($,page){
  if(page==='examples.html'){
    $('.a-dusk').remove();
    $('.a-platforms > p').text('The guest guide uses public MalGuard pages. Model options depend on your device or an available service.');
    $('.a-device-label').prepend('Browser preview · ');
  }
  if(page==='ai-product.html'){
    $('.ai-product-hero-copy p:not(.eyebrow)').text('Ask about a warning or find the right tool. The guest guide uses public MalGuard pages, in English or Persian.');
    $('.a-orbit figcaption').remove();
    $('.ai-product-note > a').text('Review security and privacy');
    $('.ai-section-title h2').first().text('Where can I use it?');
  }
}
