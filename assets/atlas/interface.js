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

// Page-local controls work with keyboard, touch and pointer input.
(() => {
  const finder = document.querySelector('.mg-finder');
  if (finder) {
    const topics = [...document.querySelectorAll('main [data-topic]')];
    const query = finder.querySelector('input');
    const filter = ()=>{
      const words=query.value.trim().toLowerCase().split(/\s+/);
      for(const entry of topics) {
        const text=entry.textContent.toLowerCase();
        entry.hidden=!words.every(word=>text.includes(word));
      }
      const n=topics.filter(t=>!t.hidden).length;
      finder.querySelector('output').textContent=n?n+(n===1?' topic':' topics'):'No matches';
    };
    query.addEventListener('input',filter);
    filter();
  }
  const verify=document.querySelector('.mg-verify');
  if (verify) {
    const output=verify.querySelector('output');
    verify.addEventListener('input',()=>{
      const values=Array.from(verify.querySelectorAll('input'),input=>input.value.trim().toLowerCase());
      if (values.includes('')) output.textContent='Enter both values to compare.';
      else if (!values.every(v=>/^[a-f0-9]{64}$/.test(v))) output.textContent='Each value needs 64 hexadecimal characters.';
      else output.textContent=values[0]===values[1]?'The fingerprints match.':'The fingerprints differ.';
    });
  }
  document.querySelectorAll('.mg-jump a').forEach(a=>a.addEventListener('click',()=>{
    a.closest('details').open=false;
  }));
})();
