(() => {
  // Old bookmarks retain their target on the dedicated examples page.
  const moved = new Set([
    'sample-art','sample-explanation','fingerprint-details','digest-title','digest-byte','probe-help',
    'sample-title','product-demo','demo-more-tools','demo-check-list','malguard-ai-preview','ai-title',
    'device-url','coding-demo','mg-build-source-panel','mg-build-source-select','mg-build-source-text',
    'mg-build-sample-panel','technology','technology-title','outcome-title','trace-0','trace-1','trace-2','trace-3'
  ]);
  function followBookmark() {
    const anchor = location.hash.slice(1);
    if (['results','results-title','release-record','record-heading','research-title'].includes(anchor)) {
      location.replace('/results.html#'+anchor);
      return;
    }
    if (moved.has(anchor)) location.replace('/examples.html#' + anchor);
  }
  followBookmark();
  window.addEventListener('hashchange', followBookmark);
  const form = document.querySelector('.quick-check');
  if (!form) return;
  const field = form.querySelector('#quick-url');
  const output = form.querySelector('#quick-output');
  const status = form.querySelector('#quick-status');
  const clear = form.querySelector('#quick-clear');
  const presets = output.querySelector('fieldset');
  const buttons = form.querySelectorAll('[data-sample]');
  let example = false;

  function reset() {
    example = false;
    output.hidden = true;
    clear.hidden = !field.value;
    status.textContent = '';
    field.removeAttribute('aria-invalid');
    field.setAttribute('aria-describedby', 'quick-hint');
  }
  function message(title, text, error = false) {
    output.hidden = false;
    output.querySelector('h2').textContent = title;
    output.querySelector('#quick-summary').textContent = text;
    output.querySelector('.quick-details').hidden = error;
    output.toggleAttribute('data-error', error);
    status.textContent = title + '. ' + text;
    field.setAttribute('aria-invalid', String(error));
    field.setAttribute('aria-describedby', 'quick-summary');
  }

  field.addEventListener('input', reset);
  clear.addEventListener('click', () => {
    field.value = '';
    reset();
    field.focus();
  });
  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener('click', () => {
      example = true;
      field.value = button.dataset.sample;
      clear.hidden = false;
      form.requestSubmit();
    });
  }
  form.querySelector('[type=submit]').disabled = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const inspect = window.MalGuardLinkPreview?.inspect;
    if (!inspect) {
      message('Checker unavailable', 'No checks ran. Reload the page to try again.', true);
      return;
    }
    const {heading, summary, checks} = inspect(field.value);
    const list = output.querySelector('ul');
    list.replaceChildren();
    if (!checks.length) {
      message(field.value.trim() ? heading : 'Enter a link or domain', summary, true);
      field.focus();
      return;
    }
    message(heading, summary);
    for (const {ok, detail} of checks) {
      const row = document.createElement('li');
      const state = document.createElement('span');
      state.textContent = ok ? 'Pass' : 'Review';
      row.toggleAttribute('data-review', !ok);
      row.append(state, ' ' + detail);
      list.append(row);
    }
    presets.hidden = !example;
    for (const button of presets.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.sample === field.value));
    }
    if (output.getBoundingClientRect().bottom > innerHeight) {
      form.scrollIntoView({block:'start',behavior:'instant'});
    }
  });
})();
