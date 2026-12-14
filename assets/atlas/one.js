(() => {
  // Both the server-rendered header and the legacy toolbar own their menu.
  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.a-mast :is(.mg-primary-links,.primary-live)');
    if (!nav || nav.querySelector('[href="/#results"]')) return;
    const link = document.createElement('a');
    link.href = '/#results';
    link.textContent = 'Results';
    nav.querySelector('[href="/trust.html"]')?.before(link);
  });
  const quick=document.querySelector('.quick-check');
  if (quick) {
    const input=quick.querySelector('input'), output=document.querySelector('#quick-output');
    input.oninput=()=>{
      if(!output.hidden)quick.dispatchEvent(new CustomEvent('address-result'));
      output.hidden=true;
      input.removeAttribute('aria-invalid');
    };
    document.querySelector('#quick-sample').onclick=event=>{
      input.value=event.currentTarget.dataset.addressExample||'http://example.org';
      quick.requestSubmit();
    };
    quick.addEventListener('submit',e=>{
      e.preventDefault();
      const result=window.MalGuardLinkPreview.inspect(input.value);
      quick.dispatchEvent(new CustomEvent('address-result',{detail:result}));
      const {heading,summary,checks}=result;
      output.hidden=false;
      output.querySelector('h2').textContent=heading;
      output.querySelector('p').textContent=summary;
      output.querySelector('ul').replaceChildren(...checks.map(check=>{
        const row=document.createElement('li');
        const status=document.createElement('span');
        status.textContent=check.ok?'Pass':'Review';
        row.toggleAttribute('data-review',!check.ok);
        row.append(status,' '+check.detail);
        return row;
      }));
      output.querySelectorAll('p:last-of-type,a').forEach(el=>el.hidden=!checks.length);
      input.setAttribute('aria-invalid',String(!checks.length));
      if(!checks.length)input.focus();
      else if(!document.activeElement?.matches('[data-step]') && output.getBoundingClientRect().bottom>innerHeight)output.scrollIntoView({block:'nearest'});
    });
    const panel=document.querySelector('#product-demo');
    const sync=()=>{panel.querySelector('.policy-label').hidden=!['AI Action','Agent'].includes(panel.querySelector('[data-mode][aria-pressed=true]')?.dataset.mode);};
    new MutationObserver(sync).observe(panel,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    sync();
  }
  const offer=document.getElementById('gta-example');
  if(offer)offer.onclick=()=>{
    document.getElementById('gta6-url-input').value='http://gta6.example.org/demo';
    offer.form.requestSubmit();
  };
  const advanced=document.querySelector('#urlInput');
  const inspectButton=document.querySelector('#inspectButton,#scanUrl');
  if(advanced && inspectButton){
    advanced.addEventListener('input',()=>document.querySelector('#urlResult').textContent='Ready to inspect.');
    advanced.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();inspectButton.click();}});
    document.querySelector('#tools-example')?.addEventListener('click',()=>{advanced.value='http://example.org';inspectButton.click();});
  }
  const desk = document.querySelector('.one-work');
  if (!desk) return;
  const panes = [...desk.querySelectorAll('.workspace-pane')];
  const tabs = [...desk.querySelectorAll('.workspace-jumps a')];
  const form = desk.querySelector('#workspace-link-form');
  const list = desk.querySelector('#workspace-check-list');
  new MutationObserver(() => {
    for (const row of list.children) row.dataset.outcome = row.textContent.startsWith('Pass:') ? 'pass' : 'review';
  }).observe(list, {childList:true});

  function activate(interactive) {
    const route = location.hash.slice(1);
    const target = route === 'example-file' ? 'files' : route === 'example-link' ? 'links' : route;
    const pane = panes.find(p => p.id === target || p.contains(document.getElementById(target))) || panes[0];
    for (const p of panes) p.hidden = p !== pane;
    for (const tab of tabs) {
      if (tab.hash === '#'+pane.id) tab.setAttribute('aria-current','location');
      else tab.removeAttribute('aria-current');
    }
    // Only the two fixed public samples can run from a fragment.
    if (route === 'example-link') {
      form.querySelector('input').value = 'http://example.org';
      form.requestSubmit();
    }
    if (route === 'example-file') desk.querySelector('#workspace-sample').click();
    if (interactive) pane.focus({preventScroll:true});
    if (target === pane.id) window.scrollTo({top:0,behavior:'instant'});
  }
  window.addEventListener('hashchange', () => activate(true));
  desk.addEventListener('click', event => {
    const a = event.target.closest('a[href^="#"]');
    if (a && a.hash === location.hash) { event.preventDefault(); activate(true); }
  });
  // The original form handlers are bound by deferred page scripts.
  if (document.readyState === 'complete') activate(false);
  else window.addEventListener('DOMContentLoaded', () => activate(false), {once:true});
})();
