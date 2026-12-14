import { existsSync } from 'node:fs';

/** Each render is keyed by the workspace sample that seeded its ridges. */
export function fileImprint($,pair) {
  const view = $(`<figure class="a-print" id="sample-art" aria-label="Sample file fingerprint">
    <div class="a-sculpture">
      <button type="button" class="a-impression" aria-label="Compare the file with its last byte removed" aria-pressed="false" aria-describedby="sample-explanation" disabled></button>
      <span class="a-front" aria-hidden="true"></span>
    </div>
    <figcaption class="a-comparison">
      <p class="a-sr" id="sample-explanation">The artwork is generated from a sample file’s SHA-256 digest. Switch between the original and a copy without the final line break. A fingerprint identifies bytes and cannot tell you if a file is safe.</p>
      <div class="a-switch" role="group" aria-label="Compare sample files">
        <button type="button" aria-pressed="true" disabled>Original</button>
        <button type="button" aria-pressed="false" disabled>−1 byte</button>
      </div>
      <a href="#fingerprint-details" class="a-readout">
        <span class="a-sr">Compare full fingerprints for </span>
        <span class="a-file-caption">Sample file · <span class="a-file-size"></span></span>
        <span class="a-sha">SHA-256 <code></code></span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 4v15m-6-6 6 6 6-6"/></svg>
      </a>
      <output class="a-sr"></output>
    </figcaption>
  </figure>`);
  for (const [i,{art,hex,size}] of pair.entries()) {
    if (!existsSync(new URL('../..'+art,import.meta.url))) throw Error('Render the new sample '+art);
    const img = $('<img alt="" width="1620" height="1320" decoding="async" draggable="false">');
    img.attr('src',art).attr({fetchpriority:'low',loading:'lazy'});
    const short = hex.slice(0,7)+'…'+hex.slice(-6);
    view.find('.a-impression').append(img);
    view.find('.a-switch button').eq(i).attr({'data-summary':short,'data-bytes':size});
    if (i===0) {
      view.find('code').text(short);
      view.find('.a-file-size').text(size+' bytes');
    }
  }
  return view;
}
