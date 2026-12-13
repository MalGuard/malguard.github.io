import {createRequire} from 'node:module';
import {webcrypto} from 'node:crypto';

// Run the same fixed local examples used by the home scanner. Never infer field
// effectiveness from these counts. There is no network or user input at build time.
const require = createRequire(import.meta.url);
const {review} = require('../../assets/unified-web/link-check.js');
const {fingerprint,SAMPLE} = require('../../assets/unified-web/workspace.js');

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
          <a href="/tools.html#link-inspector">Link Inspector</a>
          <a href="/gta-guard.html#scanner">GTA Guard walkthrough</a>
          <a href="/workspace/#files">File fingerprints</a>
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

// Both states use the public Workspace sample, with a single, explicit change.
// The diagram is baked into the document and does not read a visitor's files.
export async function samples() {
  if (!SAMPLE.endsWith('\n')) throw Error('Review the sample fingerprint illustration');
  return Promise.all([SAMPLE,SAMPLE.slice(0,-1)].map(async text => {
    const bytes = new TextEncoder().encode(text);
    const hex = await fingerprint(bytes,webcrypto);
    return {hex,size:bytes.length,art:'/assets/atlas/imprint-'+hex.slice(0,8)+'.webp'};
  }));
}

export function fingerprintChart($,pair) {
  const chart = $(`<section class="a-digest" id="fingerprint-details" aria-labelledby="digest-title">
    <div>
      <h3 id="digest-title">One line break changes the fingerprint.</h3>
      <p>Compare the workspace sample with a copy missing its final line break. Each bar shows one SHA-256 byte, from 0 to 255.</p>
      <fieldset class="a-versions">
        <legend class="a-sr">Sample file</legend>
        <label><input type="radio" name="digest" value="original" checked>Original</label>
        <label><input type="radio" name="digest" value="shorter">Without line break</label>
      </fieldset>
      <samp><span></span><b><span class="a-sr">Line feed </span>LF</b></samp>
      <a class="a-return" href="#sample-art">View fingerprint <span aria-hidden="true">↑</span></a>
    </div>
    <div class="a-inspector">
      <div class="a-byte" hidden>
        <label for="digest-byte">Byte <b></b> / 32</label>
        <span>Hex <b></b></span><span>Decimal <b></b></span>
      </div>
      <div class="a-plot">
        <div class="a-digests"></div>
        <input hidden id="digest-byte" type="range" min="1" max="32" value="1" aria-describedby="probe-help">
      </div>
      <small id="probe-help" hidden>Drag across the bars or use the arrow keys to inspect a byte.</small>
    </div>
  </section>`);
  chart.find('samp > span').text(SAMPLE.slice(0,-1));
  for (const {hex} of pair) {
    const group = $('<div><svg aria-hidden="true" viewBox="0 0 382 90" preserveAspectRatio="none"></svg><code></code></div>');
    group.find('code').text(hex);
    const bars = Array.from(Buffer.from(hex, 'hex'), (value,i) => {
      const height = Math.round(value/255*900)/10;
      return `<rect x="${i*12}" y="${(90-height).toFixed(1)}" width="10" height="${height}" rx="1.5"/>`;
    });
    group.find('svg').html(bars.join(''));
    chart.find('.a-digests').append(group);
  }
  return chart;
}
