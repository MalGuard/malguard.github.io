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
  const viewer = document.querySelector('.one-view');
  if (viewer?.showModal) {
    const image = viewer.querySelector('img');
    const zoom = viewer.querySelector('.one-zoom');
    function magnify(on) {
      zoom.setAttribute('aria-pressed', String(on));
      viewer.classList.toggle('one-large',on);
      image.parentElement.scrollTo(0,0);
    }
    zoom.addEventListener('click',()=>magnify(!viewer.classList.contains('one-large')));
    image.addEventListener('click',()=>zoom.click());
    viewer.addEventListener('close',()=>magnify(false));
    document.querySelectorAll('.one-photo').forEach(link => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      viewer.showModal();
    }));
    viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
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
