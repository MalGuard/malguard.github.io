// Keep input and output on the same document. Never copy a URL into the
// fragment, storage or another tool. Only the displayed digest can be copied.
(() => {
  const panel = document.querySelector('.mg-hex');
  if (!panel) return;
  const result = panel.previousElementSibling;
  const range = panel.querySelector('input');
  const slots = panel.querySelector('details div');
  const message = panel.querySelector('output');
  let bytes = [];

  function showByte() {
    const index = range.valueAsNumber - 1;
    const label = 'Byte '+(index+1)+' of 32 · '+bytes[index].toUpperCase()+' · '+parseInt(bytes[index],16);
    panel.querySelector('span').textContent = label;
    range.setAttribute('aria-valuetext',label);
    Array.from(slots.children).forEach((el,i)=>el.classList.toggle('picked',i===index));
  }
  function digestNode() {
    return result.querySelector('code,.mono');
  }
  function refresh() {
    const hex = digestNode()?.textContent;
    message.textContent = '';
    panel.hidden = !/^[0-9a-f]{64}$/i.test(hex || '');
    if (panel.hidden) return;
    bytes = hex.match(/../g);
    slots.replaceChildren(...bytes.map(byte=>{
      const entry=document.createElement('i');
      entry.textContent=byte;
      return entry;
    }));
    showByte();
  }
  panel.querySelector('.copy-digest').addEventListener('click',async()=>{
    const node = digestNode();
    if(!node)return;
    try {
      await navigator.clipboard.writeText(node.textContent);
      if(node.isConnected)message.textContent='Copied';
    } catch {
      if(!node.isConnected)return;
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      message.textContent='Selected. Use Copy to save the hash.';
    }
  });
  range.addEventListener('input',showByte);
  new MutationObserver(refresh).observe(result,{subtree:true,childList:true,characterData:true});
  refresh();
})();

(() => {
  const field = document.querySelector('#urlInput');
  if (!field) return;
  const action = document.querySelector('#inspectButton');
  const output = document.querySelector('#urlResult');
  const art = document.querySelector('.tool-loupe');
  const host = art.querySelector('bdi');
  const caption = art.querySelector('span');
  function reset() {
    field.removeAttribute('aria-invalid');
    output.textContent='Ready to inspect.';
    caption.textContent='Hostname';
    host.textContent='—';
  }
  field.addEventListener('input',reset);
  field.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing) { e.preventDefault(); action.click(); }
  });
  document.querySelector('#tools-example').addEventListener('click',()=>{
    field.value='http://example.org';
    action.click();
  });
  // Mirror the hostname from the real inspection. Partial addresses are
  // misleading, so very long hosts only appear in the full result.
  action.addEventListener('click',()=>{
    const name = output.querySelector('.fact dd')?.textContent;
    field.setAttribute('aria-invalid',String(!name));
    caption.textContent='Hostname';
    host.textContent=name && name.length>18 ? 'See result' : name || '—';
    host.classList.toggle('long',host.textContent.length>12);
    if (!name)field.focus();
    if (output.getBoundingClientRect().bottom>innerHeight) {
      field.scrollIntoView({block:'start',behavior:'instant'});
    }
  });
})();

(() => {
  const desk = document.querySelector('.one-work');
  if (!desk) return;
  const panes = [...desk.querySelectorAll('.workspace-pane')];
  const tabs = [...desk.querySelectorAll('.workspace-jumps a')];
  const form = desk.querySelector('#workspace-link-form');
  const samples = desk.querySelectorAll('.workspace-actions button');
  const note = desk.querySelector('.file-note');
  const sampleNote = note.textContent;
  function highlight(active) {
    for (const button of samples) button.setAttribute('aria-pressed',String(button===active));
    note.textContent = active ? sampleNote : 'Compare the result with the publisher’s original hash. A matching hash alone can’t prove a file is safe.';
  }
  for(const button of samples)button.addEventListener('click',()=>highlight(button));
  desk.querySelector('#workspace-file').addEventListener('change',()=>highlight());
  desk.querySelector('#workspace-fingerprint').addEventListener('click',()=>highlight());
  highlight();
  function activate(interactive) {
    const route = location.hash.slice(1);
    const target = ['example-file','example-short'].includes(route) ? 'files' : route === 'example-link' ? 'links' : route;
    const pane = panes.find(p => p.id === target || p.contains(document.getElementById(target))) || panes[0];
    for (const p of panes) p.hidden = p !== pane;
    for (const tab of tabs) {
      if (tab.hash === '#'+pane.id) tab.setAttribute('aria-current','location');
      else tab.removeAttribute('aria-current');
    }
    // Only the fixed public samples can run from a fragment.
    if (route === 'example-link') {
      form.querySelector('input').value = 'http://example.org';
      form.requestSubmit();
    }
    if (route === 'example-short') desk.querySelector('#workspace-short').click();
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
