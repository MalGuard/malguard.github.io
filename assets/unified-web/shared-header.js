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
  // A local optical highlight tracks a mouse, not touch or reduced-motion.
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    let lightFrame=0, pointer=null;
    document.addEventListener('pointermove',event => {
      const into=event.target.closest?.('button:not(.ticker-viewport),a.btn,a.button,[role="button"],header[data-shared-header]');
      if(!into?.closest('main,header[data-shared-header]')||into.matches('.danger,.btn-danger,[data-variant="destructive"]'))return;
      pointer={into,x:event.clientX,y:event.clientY};
      if(lightFrame)return;
      lightFrame=requestAnimationFrame(()=>{
        lightFrame=0;
        const {into,x,y}=pointer, r=into.getBoundingClientRect();
        if(!r.width||!r.height)return;
        const clamp=(n)=>Math.min(100,Math.max(0,Math.round(n)))+'%';
        into.style.setProperty('--mg-liquid-x',clamp(100*(x-r.left)/r.width));
        into.style.setProperty('--mg-liquid-y',clamp(100*(y-r.top)/r.height));
      });
    },{passive:true});
  }
  let frame = 0;
  const sync = () => {
    frame = 0;
    bar.toggleAttribute('data-floated', window.scrollY > 24);
  };
  sync();
  window.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(sync); }, {passive:true});
  window.addEventListener('pageshow',sync);
}, {once:true});

/* Warm one explicitly indicated public document, never a download/API or a
   speculative sign-in action. Native navigation remains in charge. */
(() => {
  const net = navigator.connection;
  if (net?.saveData || /^(slow-)?2g$/.test(net?.effectiveType || '')) return;
  const paths = new Set(['/','/products.html','/workspace/','/ai/','/ai-product.html',
    '/downloads/','/download.html','/tools.html','/about.html','/trust.html',
    '/gta-guard.html','/game-scam-guard/','/game-scam-guard.html','/research/']);
  const supports = document.createElement('link').relList;
  if (!supports?.supports?.('prefetch')) return;
  let timer=0, pending, used=false;
  const linkFor = event => {
    const link=event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || !['','_self'].includes(link.target)) return;
    if (!link.closest('header[data-shared-header],main,footer')) return;
    const url=new URL(link.href,location.href);
    if(url.origin!==location.origin || url.pathname===location.pathname || url.search || url.hash || !paths.has(url.pathname)) return;
    return link;
  };
  const cancel = () => {clearTimeout(timer);pending=null;};
  const interest = event => {
    if (used || event.pointerType==='touch') return;
    const link=linkFor(event);
    if (!link || link===pending) return;
    cancel();pending=link;
    timer=setTimeout(()=>{
      if (!link.isConnected || document.visibilityState!=='visible' || net?.saveData) return;
      used=true;
      const hint=document.createElement('link');
      hint.rel='prefetch';hint.as='document';hint.href=link.href;
      document.head.append(hint);
    },140);
  };
  const leave = event => {
    if(pending?.contains(event.target) && !pending.contains(event.relatedTarget)) cancel();
  };
  document.addEventListener('pointerover',interest,{passive:true});
  document.addEventListener('pointerout',leave,{passive:true});
  document.addEventListener('focusin',interest);
  document.addEventListener('focusout',leave);
  window.addEventListener('pagehide',cancel);
})();
