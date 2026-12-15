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
  if (document.querySelector('#product-demo')) {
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
  const checklist=document.querySelector('.guide-list');
  if (checklist) {
    const steps=[...checklist.querySelectorAll('input[type=checkbox]')];
    const reset=checklist.querySelector('button');
    const refresh=()=>{
      const count=steps.filter(step=>step.checked).length;
      checklist.querySelector('output').textContent=count+' of '+steps.length+' steps reviewed';
      reset.disabled=count===0;
    };
    checklist.addEventListener('change',refresh);
    reset.addEventListener('click',()=>{
      steps.forEach(step=>step.checked=false);
      refresh();
      steps[0].focus();
    });
    refresh();
    window.addEventListener('pageshow',refresh);
  }
})();
