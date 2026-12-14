// Display the existing local simulation at reading size. Sample selection and
// report generation still run in unified-web/site.js, using the same DOM nodes.
const mark = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

const objects = [
  ['Link', 'link', 'Where does it lead?', 'Read the address without opening the page.', 'Check link', '/workspace/#links', 'Use your own link'],
  ['File', 'file', 'What’s in the file?', 'Read a sample note and find its SHA‑256 fingerprint.', 'Inspect file', '/workspace/#files', 'Workspace'],
  ['AI Action', 'pen', 'Draft or send?', 'Check whether the sample policy allows this draft.', 'Check draft', '/ai/', 'Open web app'],
  ['Agent', 'key', 'Who gave it access?', 'Check a file request against the limits of the preview.', 'Check access', '/workspace/#agent-guard', 'Agent Guard']
];

export function scanner($, title) {
  const panel = $('#product-demo').attr({
    role:'region','aria-label':'MalGuard interactive demo','data-studio':'','data-scan-state':'idle'
  });
  const more = panel.find('[data-demo-more]');
  const back = panel.find('.demo-nav-btn[data-demo-view=scan]').text('Scanner');
  const reports = panel.find('.demo-nav-btn[data-demo-view=reports]').text('Reports');
  reports.append('<span data-report-count hidden></span>');
  more.find('[data-demo-view=reports]').remove();
  const nav = $('<div class="a-toolbar"><nav aria-label="Demo tools"></nav></div>');
  const brand = panel.find('.demo-brand').attr('aria-label','Interactive demo home');
  brand.contents().filter((i,n)=>n.type==='text').remove();
  brand.append('<span>Interactive demo</span>');
  nav.prepend(brand);
  nav.find('nav').append(back,reports,more,`<button class="a-expand" type="button" aria-label="Expand demo" aria-haspopup="dialog">
    ${mark('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/>')}</button>`);
  const root = $('<section class="a-sample" aria-labelledby="sample-title"><div class="a-wrap"><h2 class="a-sr" id="sample-title"></h2><div class="a-window"></div><dialog class="a-theater" aria-label="Interactive demo"></dialog></div></section>');
  root.find('h2').text(title);
  const home = panel.find('[data-demo-home]');
  const main = panel.find('.dashboard-main').attr('aria-label','Sample checks');
  const modes = home.find('.chiprow').attr({role:'group','aria-label':'Choose a sample'});
  const art = $('<div class="a-specimen" aria-hidden="true"></div>');
  const sample = home.find('.sample-line');
  const sampleText = sample.find('[data-phone-sample]').attr('dir','ltr');
  const scan = sample.find('[data-scan]');
  const compare = $('<button type="button" class="a-compare" data-compare>Try HTTP</button>');
  const action = $('<div class="a-check-actions"></div>').append(scan);
  const external = $('<a class="a-next-tool a-external" hidden></a>');
  const idle = home.find('[data-idle-shield]').empty().attr('class','a-still');
  const stage = home.find('[data-scan-stage]').empty().attr('aria-hidden','true');
  for(const [i,[mode,image,heading,detail,actionLabel,path,cta]] of objects.entries()) {
    const button = modes.find('button').eq(i);
    if(button.attr('data-mode') !== mode) throw Error('Review the scanner sample order');
    button.attr({'data-heading':heading,'data-detail':detail,'data-label':actionLabel,'data-path':path,'data-tool':cta});
    button.text(mode === 'AI Action' ? 'AI draft' : mode);
    art.append(`<img width="1120" height="1008" alt="" decoding="async" loading="lazy"
      data-object="${mode}" ${i ? 'hidden' : ''} src="/assets/atlas/studio/${image}.webp">`);
  }
  art.append(idle,stage);
  const verdict = panel.find('.demo-verdict');
  verdict.find('.eyebrow').remove();
  verdict.find('[data-result]').text(objects[0][2]);
  verdict.find('[data-status]').text(objects[0][3]);
  scan.text(objects[0][4]);
  sample.find('input').attr('type','hidden');
  sample.append(sampleText,compare);
  action.append(external);
  const result = home.find('[data-link-result]');
  const details = result.find('[data-check-scroll]').attr('aria-label','Individual checks');
  result.find('.link-result-heading').remove();
  result.find('[data-check-expand]').append(mark('<path d="M6 9l6 6 6-6"/>'));
  const explain = $('<a class="a-explain" href="#malguard-ai-preview" hidden>Explain result</a>');
  action.prepend(explain);
  const note = $('<div class="a-demo-notes"><span>Local sample only</span><a class="a-external" href="/research/scan-result-limits.html">Scan limits</a></div>');
  const summary = $('<div class="a-demo-summary"></div>').append(note,result);
  const section = $('<div class="a-console"></div>').append(modes,verdict,sample,action,summary);
  home.empty().append(art,section,details);
  main.children().not('[data-demo-home],[data-demo-pane]').remove();
  panel.empty().append(nav,main);
  root.find('.a-window').append(panel);
  return root;
}

// Keep the optional coding walkthrough out of the scan → explanation flow.
// It stays in the reviewed sandbox, unloaded until the visitor opens the dialog.
export function assistant($, ai) {
  const scene = $(`<section id="malguard-ai-preview" class="a-assistant" aria-labelledby="ai-title">
    <img class="a-dusk" src="/assets/atlas/studio/ridges.webp" alt="" width="1962" height="802" loading="lazy" decoding="async">
    <div class="a-wrap">
      <div class="a-introduction">
        <p class="a-ai-label"><img width="30" height="30" src="/assets/unified-web/malguard.svg" alt="">MalGuard AI</p>
        <h2 id="ai-title">One question.<br><em>A closer look.</em></h2>
        <p class="a-scene-lead">Check a link here, then ask about the result. The address stays in your browser.</p>
        <div class="a-device-choice" role="group" aria-label="Screen preview">
          <button type="button" data-device="phone" aria-pressed="true">iPhone</button>
          <button type="button" data-device="pad" aria-pressed="false">iPad</button>
        </div><div class="a-ai-actions"></div>
        <details class="a-platforms"><summary>About MalGuard AI</summary></details>
        <button type="button" class="a-build-open a-external" aria-haspopup="dialog">Explore the coding demo</button>
      </div>
      <div class="a-display">
        <div class="a-handset">
        <div class="a-rail" aria-hidden="true"></div>
        <div class="a-glass" role="region" aria-label="Sample conversation" tabindex="-1">
          <div class="a-camera" aria-hidden="true"></div>
          <div class="a-chat-bar">
            <a href="#product-demo" class="a-back" aria-label="Return to scanner">
              ${mark('<path d="M15 5l-7 7 7 7"/>')}
            </a>
            <span dir="ltr">MalGuard AI</span>
            <button type="button" class="a-language" lang="fa">فارسی</button>
          </div>
          <div class="a-conversation" role="region" aria-label="Address check and explanation" tabindex="0">
          <form class="a-test-address" autocomplete="off">
            <label for="device-url">Check a different address</label>
            <div><input id="device-url" type="text" inputmode="url" autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="2048" placeholder="https://example.com" dir="ltr" required>
              <button type="submit">Check</button></div>
            <output aria-live="polite"></output>
          </form>
          <div class="a-thread" aria-live="polite" aria-atomic="true">
            <div class="a-message">
              <div class="a-attachment"><img alt="" width="40" height="36" loading="lazy" src="/assets/atlas/studio/link.webp"><bdi dir="ltr"></bdi></div>
              <p class="a-question"></p>
            </div>
            <div class="a-reading"></div>
            <div class="a-reply">
              <img alt="" width="24" height="24" src="/assets/unified-web/malguard.svg">
              <div><p></p><a class="a-external" href="/research/scan-result-limits.html"></a></div>
            </div>
          </div>
          <div class="a-follow-ups" role="group">
            <button type="button"></button><button type="button"></button>
          </div>
          <p class="a-script-note"></p>
          </div>
          <form class="ask-inline" autocomplete="off">
            <input maxlength="1200" aria-label="Ask about MalGuard" dir="auto" placeholder="Ask a question…" required>
            <button type="submit" aria-haspopup="dialog">Ask AI</button>
          </form>
          <noscript>Follow-up questions require JavaScript.</noscript>
        </div>
        </div>
        <p class="a-device-label">iPhone 18 Pro Max · Silver</p>
      </div>
    </div>
  </section>`);
  const actions = scene.find('.a-ai-actions');
  actions.append(ai.find('.mg-ai-open').attr({'data-ask':'','aria-haspopup':'dialog'}).text('Ask AI'), $('<a href="/ai/">Full assistant</a>'));
  scene.find('.a-platforms').append(ai.find('.product-copy > p'),ai.find('.mg-ai-spec-list'));
  const code = $(`<dialog class="a-example" aria-labelledby="coding-demo">
    <header><h2 id="coding-demo">Coding example</h2><form method="dialog">
      <button autofocus aria-label="Close coding example">×</button></form></header>
  </dialog>`);
  const example = ai.find('[data-build-preview]');
  example.find('.mg-app-chrome').remove();
  code.append(example);
  scene.append(code);
  return scene;
}
