import {createHash} from 'node:crypto';
import links from '../../assets/unified-web/link-check.js';
import workspace from '../../assets/unified-web/workspace.js';
import {icon} from './icons.mjs';
import {ask} from './concierge.mjs';
import {capture} from './capture.mjs';
import {agentIntro, agentDemo} from './agent.mjs';
import {checker} from './check.mjs';
import {fileImprint} from './imprint.mjs';
import {scanner, assistant} from './studio.mjs';
import {evidence, fingerprintChart, samples} from './evidence.mjs';

const reports = [
  {
    key:'link', name:'Link inspection', heading:'See where a link leads.',
    description:'A familiar name can hide an unfamiliar domain. Check the hostname, protocol and embedded credentials without opening the site.',
    action:'Try the link check', more:'More checks', href:'/tools.html#link-inspector',
    label:'Sample result', value:links.inspect('http://example.org').summary,
    alt:'MalGuard flags HTTP for review on example.org. Its hostname and credentials checks pass.'
  },
  {
    key:'file', name:'File fingerprints', heading:'Spot a one-byte change.',
    description:'Remove the final line break from a sample file and compare its SHA-256 fingerprint. A match tells you the bytes agree. It can’t prove a file is safe.',
    action:'Try both files', more:'Compare hashes', href:'/trust.html#compare-digests',
    label:'Sample SHA-256', value:createHash('sha256').update(workspace.SAMPLE).digest('hex'),
    alt:'The workspace calculates a SHA-256 fingerprint from the original 49-byte file in the browser.'
  }
];

function results() {
  return `<section class="one-results a-wrap" id="results" aria-labelledby="results-title">
    <h2 class="a-sr" id="results-title">Sample results</h2>
    ${reports.map(item=>`<article class="one-report">
      <div>
        <p class="signal-label">${item.name}</p>
        <h3>${item.heading}</h3><p>${item.description}</p>
        <div class="sample-actions">
          <a class="one-run" href="/workspace/#example-${item.key}">${item.action} ${icon('arrow')}</a>
          <a href="${item.href}">${item.more}</a>
        </div>
        <details><summary>${item.label}</summary><samp>${item.value}</samp></details>
      </div>
      <figure class="one-photo">${capture(item.key,item.alt)}</figure>
    </article>`).join('')}
    <div class="one-notes">
      <span>Captured in MalGuard Workspace using sample data.</span>
      <a href="/trust.html#limitations">What the results mean</a>
      <a href="/gallery.html">View all examples ${icon('arrow')}</a>
    </div>
  </section>`;
}

function references($) {
  const list = $('<dl class="a-references"></dl>');
  $('.ticker-group').first().children().each((_, node) => {
    const item = $(node);
    if (item.hasClass('ticker-kicker')) list.append($('<dt>').text(item.text()),$('<dd>'));
    else list.children('dd').last().append(item);
  });
  return $('<details class="a-index"><summary>Tools and project references</summary></details>')
    .append(list,$('.ticker .ticker-sources'),$('.home-intro .ctas a[href^="https://github.com/"]'));
}



export function landing($) {
  const title='MalGuard — Security for AI agents';
  const description='Try a permission check for an AI agent. MalGuard is in development. Local link checks, file fingerprints and gaming tools remain available.';
  $('title').text(title);
  $('script[type="application/ld+json"]').each((_,node)=>{
    const data=JSON.parse($(node).text());
    for(const entry of data['@graph']||[]) {
      if(entry['@type']==='WebSite')entry.description=description;
    }
    $(node).text(JSON.stringify(data));
  });
  $('meta[property="og:title"],meta[name="twitter:title"]').attr('content',title);
  $('meta[property="og:description"],meta[name="twitter:description"]').attr('content',description);
  $('meta[name=description]').attr('content',description);
  $('script[src*="ai-build-preview"]').remove();
  const tools = $(`<section class="ways a-wrap" id="products" aria-labelledby="products-title">
    <div><p class="signal-label">Beyond the browser</p>
      <h2 id="products-title">More from MalGuard</h2>
      <a href="/products.html">All tools ${icon('arrow')}</a></div>
    <div>
      <a href="/gta-guard.html"><span>GTA V mod inspection</span><small>Windows x64 · Unsigned preview</small>${icon('arrow')}</a>
      <a href="/game-scam-guard.html"><span>Game Scam Guard</span><small>Web and Android</small>${icon('arrow')}</a>
      <a href="#agent-demo"><span>MalGuard for AI agents</span><small>Simulation · In development</small>${icon('arrow')}</a>
    </div>
  </section>`);
  tools.children().last().append(references($));
  tools.find('.ticker-item').filter((_,e)=>$(e).text().trim()==='Agent Guard').text('Agent simulation');
  const help = `<aside class="ask-band a-wrap" aria-label="MalGuard site guide">
    <div><h2>Unsure about a result?</h2>
      <p>Ask the guest guide in English or Persian. No account needed.</p></div>
    ${ask}
  </aside>`;
  $('main').empty().append(agentIntro($),agentDemo(),checker($),tools,help);
}

export function sampleReports($, record) {
  $('title').text('Sample results · MalGuard');
  $('meta[property^="og:"],script[type="application/ld+json"],meta[name^="twitter:"],script[src*="ai-build-preview"]').remove();
  $('link[rel=canonical]').attr('href','https://malguard.site/results.html');
  $('meta[name=description]').attr('content','Check an HTTP address, compare two file hashes and review the published build record.');
  const guide = `<aside class="vi-feature a-wrap" aria-labelledby="research-title">
    <div><p>GTA VI Security</p>
      <h2 id="research-title">Is that download official?</h2>
      <p>Check a GTA VI offer against Rockstar’s announcement and see how fake download pages borrow a trusted name.</p>
      <a href="/gta6-security.html">Open the guide ${icon('arrow')}</a>
    </div>
    <div class="vi-insignia" aria-hidden="true">VI</div>
  </aside>`;
  const reports=$(results());
  reports.find('#results-title').replaceWith(`<header><p class="signal-label">Browser tools</p>
    <h1 id="results-title">Sample results.</h1>
    <p>Repeat each check with the same data and compare the result in your browser.</p></header>`);
  reports.find('h3').each((_,h)=>$(h).replaceWith($('<h2>').text($(h).text())));
  $('main').empty().append(reports,guide,$(record).addClass('a-wrap'));
}

// The original sample handlers, tests and device preview share a dedicated
// document. No demo bundles, hidden phone or sandbox frames on the homepage.
export async function examples($) {
  $('title').text('Interactive examples · MalGuard');
  $('meta[property^="og:"],script[type="application/ld+json"],meta[name^="twitter:"]').remove();
  $('link[rel=canonical]').attr('href','https://malguard.site/examples.html');
  $('meta[name=description]').attr('content','Try local link and file checks, compare fingerprints and explore policy simulations using public sample data.');
  $('body').addClass('examples-page');
  $('[data-demo-view="agents"]').text('Agent policy');
  const pair = await samples();
  const sample = scanner($, 'Run a sample check');
  const ai = assistant($,$('#malguard-ai-preview').remove());
  const compare = $('<div class="one-proof a-wrap"></div>').append(fileImprint($,pair),fingerprintChart($,pair));
  const heading = `<div class="example-intro a-wrap">
    <p class="signal-label">Interactive examples</p>
    <h1>Inside a check.</h1>
    <p>Run a sample and open its checks. Link and file checks run locally. AI draft and Agent show simulated policy decisions. MalGuard for AI agents is in development.</p>
    <nav aria-label="Jump to a demo">
      <a class="a-try" href="#product-demo">Sample checks</a>
      <a href="#sample-art">File comparison</a>
      <a href="#malguard-ai-preview">Device preview</a>
      <a href="#outcome-title">Sample reports</a>
    </nav>
  </div>`;
  const method = $('#technology').addClass('a-method a-wrap');
  method.prepend($('<div class="a-method-copy"></div>').append(method.children(':not(ol,.section-note)')));
  method.find('h2').text('How to read a scan');
  method.find('.eyebrow').text('Security and technology');
  method.find('.live-section-summary').text('Check what the tool inspected and what it could not read.');
  $('main').empty().append(heading,sample,compare,ai,await evidence($),method);
  $('.a-introduction h2').text('Ask about your result.');
  $('.a-introduction .a-ai-label').text('Guest guide');
  $('.a-introduction .a-scene-lead').text('Try a local check in this browser preview, then ask a follow-up question in English or Persian.');
  $('.a-toolbar .demo-brand span').text('Sample checks');
  $('.a-console .chiprow').after('<small class="policy-label" hidden>Policy simulation · no action runs</small>');
}
