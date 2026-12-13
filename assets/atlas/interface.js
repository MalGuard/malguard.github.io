// Enhance the static composition without affecting navigation or scan handling.
(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.querySelector('.a-mast');
    const menu = bar?.querySelector('#navLinks');
    const context = bar?.querySelector('.a-context');
    if (menu && context) {
      context.classList.remove('a-context','nav-download');
      menu.append(context);
    }
    const launcher = document.getElementById('mg-report-launcher');
    const tail = document.querySelector('.a-tail');
    if (tail) {
      for (const control of [launcher, document.querySelector('.mg-motion-toggle')]) {
        if (control) tail.prepend(control);
      }
    }
  }, {once:true});
  const demo = document.querySelector('#product-demo');
  if (!demo) return;
  const opener = demo.querySelector('.a-expand');
  const windowFrame = demo.parentElement;
  const theater = document.querySelector('.a-theater');
  opener.addEventListener('click', () => {
    if (theater.open) return theater.close();
    windowFrame.style.minHeight = windowFrame.offsetHeight + 'px';
    theater.append(demo);
    opener.setAttribute('aria-label', 'Close expanded demo');
    theater.showModal();
    opener.focus({preventScroll:true});
  });
  theater.addEventListener('close', () => {
    windowFrame.prepend(demo);
    windowFrame.style.removeProperty('min-height');
    opener.setAttribute('aria-label','Expand demo');
    opener.focus({preventScroll:true});
  });
})();
