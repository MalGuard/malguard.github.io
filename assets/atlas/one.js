(() => {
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
  if (offer) {
    const sample = () => {
      if (location.hash !== '#sample-offer') return;
      offer.click();
      document.getElementById('url-review').scrollIntoView({block:'start',behavior:'instant'});
    };
    window.addEventListener('hashchange',sample);
    window.addEventListener('DOMContentLoaded', sample,{once:true});
  }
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
