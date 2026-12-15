import {icon} from './icons.mjs';

// All the addresses are reserved for documentation. No query string or form
// submission should ever carry a visitor's address, even without JavaScript.
const examples = [
  ['HTTP', 'http://example.org'],
  ['HTTPS', 'https://example.org'],
  ['Username', 'https://player@example.org'],
  ['IP address', 'https://192.0.2.1']
];

export function checker($) {
  $('head').append('<script defer src="/assets/atlas/check.js"></script>');
  return $(`<section class="a-hero" aria-labelledby="hero-title">
    <div class="a-story">
      <h1 class="a-title" id="hero-title">Check before <br>you click.</h1>
      <p class="lede">Inspect gaming links and compare file fingerprints right in your browser. No uploads or sign-up.</p>
      <form class="quick-check" novalidate>
        <label class="a-sr" for="quick-url">Domain or web address</label>
        <div class="quick-field">
          ${icon('links')}
          <input id="quick-url" dir="ltr" inputmode="url" enterkeyhint="go" autocomplete="off" spellcheck="false"
            autocapitalize="off" placeholder="Paste a link or domain" aria-describedby="quick-hint">
          <button type="button" id="quick-clear" aria-label="Clear address" hidden>${icon('close')}</button>
          <button type="submit" disabled>Check link ${icon('arrow')}</button>
        </div>
        <small id="quick-hint" class="a-sr">Checks the address on your device without opening the page.</small>
        <div class="quick-options">
          <button type="button" id="quick-sample" data-sample="${examples[0][1]}" disabled>${icon('example')}Try a sample link</button>
          <a href="/workspace/#files">${icon('files')}Check a file</a>
        </div>
        <noscript>JavaScript is required to check links locally. <a href="/docs.html">Read the guides</a></noscript>
        <p role="status" class="a-sr" id="quick-status"></p>
        <section id="quick-output" aria-label="Address result" hidden>
          <h2></h2>
          <p id="quick-summary"></p>
          <div class="quick-details">
            <ul></ul>
            <p>Only the address was checked. Page contents, redirects and reputation are unknown. Confirm the domain with the publisher before downloading.</p>
            <a href="/trust.html#limitations">How to read this result ${icon('arrow')}</a>
            <fieldset hidden><legend>Compare a sample</legend>
              ${examples.map(([label, value])=>`<button type="button" data-sample="${value}" aria-pressed="false">${label}</button>`).join('')}
            </fieldset>
          </div>
        </section>
      </form>
    </div>
  </section>
  <nav class="check-index a-wrap" aria-label="Explore checks">
    <a href="#results">${icon('receipt')}Sample results</a>
    <a href="/examples.html#sample-art">${icon('files')}File comparison</a>
    <a class="a-try" href="/examples.html#product-demo">${icon('workspace')}Interactive demo</a>
    <a href="/gta6-security.html">${icon('agent-guard')}GTA VI Security</a>
  </nav>`);
}
