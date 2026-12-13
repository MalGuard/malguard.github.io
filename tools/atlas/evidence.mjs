import {createRequire} from 'node:module';

// Run the same fixed local examples used by the home scanner. Never infer field
// effectiveness from these counts. There is no network or user input at build time.
const {review} = createRequire(import.meta.url)('../../assets/unified-web/link-check.js');

const tour = [
  ['address','Address checks','Read a link before opening it.',
    'Inspect the text of a sample address in the workspace. A structural check cannot tell you what the destination serves.', '/workspace/#links','Inspect a link'],
  ['hash','File fingerprint','Identify the exact file.',
    'The workspace computes a SHA-256 fingerprint for a built-in sample. Compare the digest with a trusted source. A match alone does not establish safety.', '/workspace/#files','Try the sample'],
  ['scanner','GTA Guard','Read a sample finding.',
    'The GTA Guard walkthrough uses a demonstration file. It shows how to read a finding before installing a mod.', '/gta-guard.html#scanner','Open the walkthrough'],
  ['signals','URL signals','Look at the hostname.',
    'The local Link Inspector highlights visible warning signs in the address. It does not open the link or check the site’s reputation.', '/tools.html#link-inspector','Open Link Inspector'],
  ['policy','Agent policy','See why an action stops.',
    'The demonstration proposes reading outside the preview. The action fails the scope and approval checks. Agent Guard is in development.', '#product-demo','Open the demo'],
  ['history','Reports','Revisit the evidence.',
    'These four entries come from a single demo session. The report list records the sample results for this visit only.', '#product-demo','Open the demo'],
];

export function walkthrough($) {
  const root = $(`<section class="a-tour" aria-label="Product walkthrough">
    <div class="a-tour-index" role="group" aria-label="Choose a product view"></div>
    <div class="a-slides"></div>
    <div class="a-transport">
      <button type="button" class="a-play" aria-pressed="false" aria-label="Play walkthrough"><span>Play walkthrough</span></button>
      <div class="a-track" aria-hidden="true"><i></i></div>
      <span class="a-counter" aria-live="polite"></span>
      <button type="button" class="a-prev" aria-label="Previous screenshot">←</button>
      <button type="button" class="a-next" aria-label="Next screenshot">→</button>
    </div>
    <dialog class="a-zoom" aria-label="Enlarged product screenshot">
      <form method="dialog"><button aria-label="Close screenshot" autofocus>×</button></form>
      <div></div>
    </dialog>
  </section>`);
  for (const [id,label,heading,copy,path,cta] of tour) {
    const index = root.find('.a-tour-index');
    index.append($('<button type="button">').attr('aria-controls','view-'+id).text(label));
    const figure = $(`<figure class="a-frame" id="view-${id}">
       <figcaption>
        <span class="a-label"></span><h3></h3><p></p><a class="a-more"></a>
       </figcaption>
       <button class="a-photo" type="button" aria-label="Enlarge ${label} screenshot">
         <img width="1120" height="800" loading="lazy" decoding="async" src="/assets/atlas/screens/${id}.webp" alt="">
       </button>
    </figure>`);
    figure.find('.a-label').text(label);
    figure.find('h3').text(heading);
    figure.find('p').text(copy);
    figure.find('a').attr('href',path).text(cta);
    figure.find('img').attr('alt',label+' in MalGuard. '+copy);
    root.find('.a-slides').append(figure);
  }
  return root;
}

export async function evidence($) {
  const output = $(`<section class="a-evidence" aria-labelledby="outcome-title">
    <div class="a-wrap">
      <div class="a-outcome">
        <p class="eyebrow">Demo / Check results</p>
        <h2 id="outcome-title">What passed.<br>What stopped.</h2>
        <p>Each row shows the individual checks for one fixed sample. These counts describe the simulation only. They do not measure real-world detection accuracy.</p>
        <div class="a-legend"><span>Passed</span><span>Failed</span></div>
        <div class="a-bars" role="group" aria-label="Select a sample to see its checks"></div>
      </div>
      <div class="a-traces"></div>
      <nav class="a-sources" aria-label="Evidence and documentation">
        <h3>Verify the details.</h3>
        <div>
          <a href="/security-evidence.html#evidence">Public evidence</a>
          <a href="/research/scan-result-limits.html">Scan result limits</a>
          <a href="/core-guide.html">Core guide</a>
          <a href="/code-signing.html">Code signing</a>
          <a href="/privacy-policy.html">Privacy policy</a>
          <a href="/security-policy.html">Security policy</a>
        </div>
      </nav>
    </div>
  </section>`);
  for (const [i,mode] of ['Link','File','AI Action','Agent'].entries()) {
    const example = await review(mode,'https://malguard.site');
    const passed = example.checks.filter(row => row.ok).length;
    const total = example.checks.length;
    const button = $('<button type="button"><b></b><span></span><small></small></button>');
    button.attr('aria-controls','trace-'+i);
    button.find('b').text(mode);
    button.find('small').text(passed+' / '+total+' passed');
    const trace = $(`<article id="trace-${i}" class="a-trace">
      <p class="a-label"></p><h3></h3><ul></ul><p class="a-scope"></p>
      <a class="a-more" href="#product-demo">Try this sample</a>
    </article>`);
    trace.find('.a-label').text(mode+' / Sample');
    trace.find('h3').text(example.heading);
    trace.find('.a-scope').text(example.scope);
    trace.find('a').attr('data-sample-mode',mode);
    for (const item of example.checks) {
      button.find('span').append($('<i aria-hidden="true">').attr('data-pass',String(item.ok)));
      const li = $('<li><span><b></b><small></small></span><em></em></li>');
      li.find('b').text(item.label);
      li.find('small').text(item.detail);
      li.find('em').attr('data-pass',String(item.ok)).text(item.ok?'Pass':'Fail');
      trace.find('ul').append(li);
    }
    output.find('.a-bars').append(button);
    output.find('.a-traces').append(trace);
  }
  return output;
}
