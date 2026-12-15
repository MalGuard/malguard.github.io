// Enhance the static composition without affecting navigation or scan handling.
(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.querySelector('.a-mast');
    const menu = bar?.querySelector('#navLinks');
    const context = bar?.querySelector('.a-context');
    if (menu && context) {
      context.classList.remove('a-context','nav-download');
      if ([...menu.querySelectorAll('a')].some(item=>item.href===context.href)) context.remove();
      else menu.append(context);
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
    const book = document.querySelector('.guidebook');
    const sections = [...new Set(topics.map(t=>t.closest('main > section')).filter(Boolean))];
    const empty = book?.querySelector('.topic-empty');
    const index = document.querySelector('.mg-jump');
    const normalize = text => text.toLowerCase().replace(/[‐‑–—\-]/g,'');
    const entries = topics.map(topic=>[topic,normalize(topic.textContent)]);
    const filter = ()=>{
      const search = query.value.trim();
      const words = normalize(search).split(/\s+/);
      for(const [entry,text] of entries) entry.hidden=!words.every(word=>text.includes(word));
      for(const section of sections) {
        const visible = section.querySelector('[data-topic]:not([hidden])');
        section.hidden = !visible && Boolean(search) && !section.contains(finder);
      }
      if(index) index.hidden=Boolean(search);
      const n=topics.filter(t=>!t.hidden).length;
      finder.querySelector('output').textContent=n?n+(n===1?' topic':' topics'):'No matches';
      if(empty)empty.hidden=Boolean(n);
    };
    const showAll = ()=>{
      query.value='';
      filter();
      query.focus();
    };
    empty?.querySelector('button').addEventListener('click',showAll);
    query.addEventListener('input',filter);
    query.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&query.value){e.preventDefault();showAll();}
    });
    filter();
  }
  const verify=document.querySelector('.mg-verify');
  if (verify) {
    const output=verify.querySelector('output');
    const fields=[...verify.querySelectorAll('input')];
    const clear=verify.querySelector('.clear-hash');
    const show=()=>{
      const values=fields.map(input=>input.value.trim().toLowerCase());
      clear.hidden=fields.every(field=>!field.value);
      const errors=values.map(value=>value!==''&&!/^[a-f0-9]{64}$/.test(value));
      fields.forEach((field,i)=>field.setAttribute('aria-invalid',String(errors[i])));
      let state='ready';
      if(errors.some(Boolean)) {
        state='error';
        output.textContent='Use all 64 characters (0–9 and a–f) for each hash.';
      } else if (values.includes('')) {
        output.textContent=!values[0]&&!values[1]?'Enter both values to compare.':values[0]?'Now paste your file’s hash.':'Add the published hash.';
      } else if(values[0]===values[1]) {
        state='match';
        output.textContent='The fingerprints match. Confirm the source before installing.';
      } else {
        state='error';
        output.textContent='The fingerprints differ. Stop and check the file and version.';
      }
      output.dataset.state=state;
    };
    verify.addEventListener('input',show);
    verify.querySelector('[data-release]').addEventListener('click',()=>{
      fields[0].value=document.getElementById('trustReleaseSha').textContent.trim();
      show();
      fields[1].focus();
    });
    clear.addEventListener('click',()=>{
      for(const field of fields)field.value='';
      show();
      fields[0].focus();
    });
    show();
  }
  document.querySelectorAll('.mg-jump a').forEach(a=>a.addEventListener('click',()=>{
    a.closest('details').open=false;
  }));
})();
