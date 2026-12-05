// Progressive, reversible composer enhancement. Existing controls and listeners move intact.
// No provider calls, consent changes, storage, or security-tool logic.
(() => {
  const menu = document.getElementById('attach-options');
  const thinking = document.getElementById('thinking-toggle');
  const attachment = document.getElementById('attach-toggle');
  if (!menu || !thinking || !attachment) return;
  if (!document.querySelector('.composer-actions')?.contains(thinking)) return;
  const group = document.createElement('div');
  group.className = 'ai-menu-capabilities';
  group.setAttribute('role', 'group');
  const syncLang = () => {
    const fa = document.documentElement.lang === 'fa';
    group.setAttribute('aria-label', fa ? 'تفکر' : 'Reasoning');
    attachment.title = fa ? 'ابزارها و تفکر' : 'Tools and reasoning';
  };
  syncLang();
  new MutationObserver(syncLang).observe(document.documentElement, {
    attributes:true,attributeFilter:['lang']
  });
  group.append(thinking);
  menu.append(group);
  document.body.classList.add('ai-composer-enhanced');
})();