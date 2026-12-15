/* Shared navigation. Search is local and never submits a query to a server. */
(() => {
  'use strict';
  const navbar = document.getElementById('navbar');
  const menuButton = document.getElementById('menuBtn');
  const menu = document.getElementById('navLinks');
  const searchButton = document.getElementById('searchButton');
  if (!navbar || !menuButton || !menu || !searchButton) return;
  // Prefetch only a same-origin page the user shows intent to visit.
  const prefetched=new Set();
  const safePages=new Set(['/products.html','/gta-guard.html','/game-scam-guard.html','/ai/','/tools.html','/trust.html','/docs.html','/download.html']);
  function prefetchIntent(event){
    const anchor=event.target.closest?.('a[href]');
    if(!anchor||anchor.target==='_blank'||anchor.hasAttribute('download')||navigator.connection?.saveData)return;
    let url;try{url=new URL(anchor.href,location.href);}catch{return;}
    if(url.origin!==location.origin||url.pathname===location.pathname||url.search||!safePages.has(url.pathname)||!/^https?:$/.test(url.protocol))return;
    const href=url.pathname+url.search;
    if(prefetched.has(href)||prefetched.size>=4)return;
    prefetched.add(href);
    const hint=document.createElement('link');hint.rel='prefetch';hint.href=href;document.head.append(hint);
  }
  document.addEventListener('pointerover',prefetchIntent,{passive:true});
  document.addEventListener('focusin',prefetchIntent);
  if(!navbar.classList.contains('a-mast')&&!document.querySelector('link[href="/assets/precision/stars.svg?v=20261028-4k"]')){
    const stars=document.createElement('link');stars.rel='preload';stars.as='image';stars.href='/assets/precision/stars.svg?v=20261028-4k';stars.fetchPriority='high';document.head.append(stars);
  }
  if(!navbar.classList.contains('a-mast')&&!document.querySelector('link[href="/assets/precision/obsidian-space.webp?v=20261028-4k"]')){
    const plate=document.createElement('link');plate.rel='preload';plate.as='image';plate.href='/assets/precision/obsidian-space.webp?v=20261028-4k';plate.fetchPriority='low';document.head.append(plate);
  }
  const pages = [
    ['Agent demo', 'Simulate an AI permission check', '/#agent-demo', 'malguard agent guard policy ایجنت گارد مجوز'],
    ['Workspace', 'Check a link or fingerprint a file', '/workspace/', 'فضای کار بررسی فایل لینک'],
    ['Interactive examples', 'Compare files and try the browser demo', '/examples.html', 'examples demo interactive نمونه'],
    ['Product gallery', 'Examples from the link and file checks', '/gallery.html', 'gallery screenshots تصاویر'],
    ['Sample results', 'Repeat a check in your browser', '/results.html', 'results sample نتایج'],
    ['Home', 'MalGuard overview', '/', 'home malguard'],
    ['Products', 'Products and current availability', '/products.html', 'gta guard malguard ai scam guard'],
    ['Game Scam Guard', 'Online link inspector and signed Android app', '/game-scam-guard.html', 'game gaming scam gamescam'],
    ['GTA Guard', 'Clean-room Windows x64 static scanner', '/gta-guard.html', 'mods windows files'],
    ['GTA VI Security Center', 'Fake-download research and local URL warning-sign review', '/gta6-security.html', 'gta 6 gta vi security center fake download scam'],
    ['Scan Mods', 'Supported and planned game-mod tools', '/scan-mods.html', 'gta minecraft roblox'],
    ['Ask AI', 'Ask the MalGuard site guide in English or Persian', '/#ask-ai', 'malguard ai malware ai chat assistant هوش مصنوعی چت'],
    ['Scan URL', 'Local URL-text inspection', '/scan-url.html', 'url link address'],
    ['Local Tools', 'SHA-256 fingerprinting and link inspection', '/tools.html', 'hash sha256 file fingerprint'],
    ['Trust Center', 'Security, limits and release integrity', '/trust.html', 'security vulnerability policy'],
    ['Privacy', 'Data handling and network use', '/privacy.html', 'privacy local upload'],
    ['Documentation', 'Product guides and security concepts', '/docs.html', 'docs help guide'],
    ['Labs', 'Defensive gaming-security research', '/labs.html', 'research'],
    ['About', 'The mission behind MalGuard', '/about.html', 'about project'],
    ['Founder', 'Mohammadreza Azarderakhsh · محمدرضا آذردرخش', '/founder.html', 'founder creator محمدرضا آذردرخش محمدرضا اذردرخش azarderakhsh'],
    ['Contact & help', 'Email, Instagram and the founder on LinkedIn', '/contact.html', 'contact email gmail instagram linkedin founder help ارتباط تماس'],
    ['Support', 'Bug reports, false positives and feedback', '/support.html', 'support bug help'],
    ['Report a concern', 'Send a private report to MalGuard Security', '/report.html', 'bug security report feedback'],
    ['Project resources', 'Code guides and project policies', '/source.html', 'source policy contribute'],
    ['Downloads', 'Platform availability and verification', '/download.html', 'download install'],
    ['MalGuard App', 'Windows scanner, installation and build checks', '/app.html', 'app mac android ios linux'],
    ['Sandbox Help', 'Isolation requirements and troubleshooting', '/sandbox-help.html', 'sandbox windows errors'],
    ['Case Study', 'How a legitimate mod can be repackaged', '/research/repackaged-mod.html', 'research repackaged']
  ];
  const sections = [...menu.querySelectorAll('a[href^="#"]')].map(a => [a.textContent.trim(), a.getAttribute('href')]);
  const link = (name, href) => {
    const a = document.createElement('a'); a.textContent = name; a.href = href;
    if (href === '/#ask-ai') {
      a.setAttribute('data-ask','');
      a.setAttribute('aria-haspopup','dialog');
    }
    if (href === location.pathname) a.setAttribute('aria-current', 'page');
    return a;
  };
  const primary = document.createElement('nav');
  primary.className = 'mg-primary-links'; primary.setAttribute('aria-label', 'Primary');
  [['Agent demo','/#agent-demo'],['Workspace','/workspace/'],['Tools','/tools.html'],['Docs','/docs.html'],['Results','/results.html'],['Trust','/trust.html']].forEach(p => primary.append(link(...p)));
  navbar.querySelector('.nav-actions').before(primary);
  if (!menu.hasAttribute('data-atlas-menu')) {
    menu.replaceChildren(); menu.setAttribute('aria-label', 'All MalGuard pages');
    const label = text => { const e = document.createElement('span'); e.className = 'mg-menu-label'; e.textContent = text; menu.append(e); };
    label('EXPLORE MALGUARD'); const mainRoutes=new Set(['/','/examples.html','/gallery.html','/results.html','/products.html','/#ask-ai','/gta-guard.html','/gta6-security.html','/game-scam-guard.html','/tools.html','/docs.html','/labs.html','/trust.html','/about.html','/contact.html','/support.html','/report.html']);pages.filter(p=>mainRoutes.has(p[2])).forEach(p => menu.append(link(p[0], p[2])));
    if (sections.length) { label('ON THIS PAGE'); sections.forEach(p => menu.append(link(...p))); }
  }
  function setMenu(open, focus = false) {
    menu.classList.toggle('active', open); menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    if (open) {menu.scrollTop=0;menu.querySelector('a')?.focus({preventScroll:true});} else if (focus) menuButton.focus();
  }
  setMenu(false);
  navbar.dataset.navigationReady = "true";
  menuButton.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target) && !menuButton.contains(e.target)) setMenu(false); });
  document.addEventListener('focusin', e => { if (!menu.hidden && !navbar.contains(e.target)) setMenu(false); });
  const search = document.createElement('section');
  search.className = 'site-search'; search.id = 'siteSearch'; search.hidden = true;
  search.setAttribute('role', 'dialog'); search.setAttribute('aria-modal', 'true'); search.setAttribute('aria-label', 'Search MalGuard');
  search.innerHTML = `<button class="search-backdrop" type="button" aria-label="Close search"></button><div class="search-dialog"><div class="search-dialog-heading"><h2>Search MalGuard</h2><button class="search-close" type="button" aria-label="Close search">×</button></div><form class="site-search-form"><label class="sr-only" for="siteSearchInput">Search MalGuard</label><input id="siteSearchInput" type="search" autocomplete="off" maxlength="200" placeholder="Search tools, guides and pages" dir="auto"><button class="sr-only" type="submit" tabindex="-1">Search</button></form><div class="site-search-results" id="siteSearchResults" aria-live="polite"></div><p class="search-hint">Search stays on your device. Press Escape to close.</p></div>`;
  document.body.append(search);
  const input = search.querySelector('input'); const results = search.querySelector('.site-search-results');
  let previousOverflow = '';
  const backgroundState = new Map();
  function render() {
    const q = input.value.trim().toLocaleLowerCase().split(/\s+/);
    const found = pages.filter(p => q.every(term=>p.join(' ').toLocaleLowerCase().includes(term)));
    results.replaceChildren();
    if (!found.length) { const p = document.createElement('p'); p.textContent = 'No matching page. Try “GTA”, “tools” or “support”.'; results.append(p); return; }
    found.forEach(([name, description, target]) => {
      const button = document.createElement('button'); button.type = 'button';
      const copy = document.createElement('span'); const strong = document.createElement('strong'); const small = document.createElement('small'); const arrow = document.createElement('b');
      strong.textContent = name; small.textContent = description; arrow.innerHTML = '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>'; arrow.setAttribute('aria-hidden', 'true');
      copy.append(strong, small); button.append(copy, arrow);
      button.addEventListener('click', () => {
        closeSearch();
        const ask = navbar.querySelector('.mg-ask');
        if (target === '/#ask-ai' && ask) ask.click();
        else location.href = target;
      }); results.append(button);
    });
  }
  function closeSearch() {
    if (search.hidden) return;
    search.hidden = true; searchButton.setAttribute('aria-expanded', 'false'); document.body.style.overflow = previousOverflow;
    backgroundState.forEach((value, el) => { el.inert = value; }); backgroundState.clear(); searchButton.focus();
  }
  function openSearch() {
    setMenu(false); search.hidden = false; searchButton.setAttribute('aria-expanded', 'true');
    previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    [...document.body.children].filter(el => el !== search && !['SCRIPT','STYLE'].includes(el.tagName)).forEach(el => { backgroundState.set(el, el.inert); el.inert = true; });
    render(); input.focus();
  }
  searchButton.addEventListener('click', openSearch);
  search.querySelectorAll('.search-close,.search-backdrop').forEach(b => b.addEventListener('click', closeSearch));
  input.addEventListener('input', render);
  search.querySelector('form').addEventListener('submit', e => { e.preventDefault(); results.querySelector('button')?.click(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!search.hidden) { e.preventDefault(); closeSearch(); } else if (!menu.hidden) setMenu(false, true); }
    if (search.hidden || e.key !== 'Tab') return;
    const stops = [...search.querySelectorAll('button:not(.search-backdrop),input')].filter(el => !el.disabled && el.getClientRects().length);
    if (e.shiftKey && document.activeElement === stops[0]) { e.preventDefault(); stops.at(-1)?.focus(); }
    else if (!e.shiftKey && document.activeElement === stops.at(-1)) { e.preventDefault(); stops[0]?.focus(); }
  });
})();


