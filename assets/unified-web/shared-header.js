/* One visual state for site navigation; keep each existing local search/menu. */
document.addEventListener('DOMContentLoaded', () => {
  const bar = document.querySelector('[data-shared-header]');
  if (!bar) return;
  if (bar.dataset.sharedHeader === 'legacy') {
    const actions = bar.querySelector('.nav-actions');
    const mark = bar.querySelector('.mg-brand img');
    if (mark) mark.src = '/assets/unified-web/malguard.svg';
    const primary = bar.querySelector('.mg-primary-links a[href="/products.html"]');
    if (primary) {
      primary.href = '/workspace/';
      primary.textContent = 'Workspace';
      primary.removeAttribute('aria-current');
    }
    const menu = bar.querySelector('#navLinks');
    const make = (name, href, cls) => {
      const link = document.createElement('a');
      link.textContent = name; link.href = href; if (cls) link.className = cls;
      return link;
    };
    if (menu) {
      // The old menu event delegation still owns escape, focus and page links.
      const firstLink = menu.querySelector('a');
      if (firstLink) firstLink.before(make('Sign in / Create account','/ai/'),make('Workspace','/workspace/'));
    }
    if (actions) {
      const auth = make('Sign in / Create account','/ai/','mg-shared-header-auth');
      actions.insertBefore(auth, actions.querySelector('#menuBtn'));
      const slot = document.createElement('span');
      slot.className = 'web-theme-control';
      actions.prepend(slot);
      const relocate = () => {
        const toggle = document.getElementById('mgThemeToggle');
        if (!toggle) return false;
        slot.append(toggle); return true;
      };
      if (!relocate()) {
        const observer = new MutationObserver(() => { if(relocate()) observer.disconnect(); });
        observer.observe(document.body, {subtree:true,childList:true});
        setTimeout(() => observer.disconnect(), 3000);
      }
    }
  }
  const dialog = document.getElementById('site-search');
  dialog?.addEventListener('keydown', event => {
    if (event.key === 'Escape' && dialog.open) {
      event.preventDefault();
      dialog.close();
    }
  });
  let frame = 0;
  const sync = () => {
    frame = 0;
    bar.toggleAttribute('data-floated', window.scrollY > 24);
  };
  sync();
  window.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(sync); }, {passive:true});
  window.addEventListener('pageshow',sync);
}, {once:true});
