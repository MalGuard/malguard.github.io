// One transient conversation. Never inspect forms, selected files, account state or chat history.
(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'ask-panel';
  dialog.setAttribute('aria-labelledby','ask-label');
  dialog.innerHTML = `
    <header><strong id="ask-label"><img alt="" width="28" height="28" src="/assets/unified-web/malguard.svg"> MalGuard AI</strong>
      <button type="button" class="ask-reset">New chat</button>
      <button type="button" class="ask-exit" aria-label="Close assistant">×</button></header>
    <div class="ask-scroll" tabindex="0" aria-label="Conversation">
      <div class="ask-start">
        <h2>How can I help?</h2>
        <p>Guest guide · Ask about MalGuard in English or Persian.</p>
        <div class="ask-prompts"></div>
      </div>
      <div role="log" aria-label="Answers"></div>
    </div>
    <form class="ask-form">
      <div class="ask-box">
        <textarea rows="2" dir="auto" autofocus required maxlength="1200" aria-label="Your question" placeholder="Ask MalGuard…"></textarea>
        <div><select aria-label="Answer source">
          <option value="guides">Site guides</option>
          <option value="local">On-device AI</option>
          <option value="cloud">Online AI</option>
        </select><button type="submit">Send</button></div>
      </div>
      <p class="ask-info"></p><a class="ask-more" href="/ai/">Open full chat</a>
    </form>`;
  document.body.append(dialog);
  const el = s=>dialog.querySelector(s);
  const input = el('textarea'), mode=el('select'), submit=el('[type=submit]');
  const submitLabel=()=>/[؀-ۿ]/.test(input.value)?'ارسال':'Send';
  input.addEventListener('input',()=>{if(!pending)submit.textContent=submitLabel();});
  const log = el('[role=log]'), scroll=el('.ask-scroll'), intro=el('.ask-start');
  const instructions = {
    guides:'Answers from public MalGuard pages. Your question stays in this browser.',
    local:'Ask AI starts Qwen3 on this device. First use downloads about 985 MB. Requires WebGPU.',
    cloud:'Ask AI sends this question to the configured model provider. Do not include private data.'
  };
  let inspection;
  document.addEventListener('malguard:inspection',event=>{
    // A bit for each check is sufficient. No entered address, filename or other visitor data.
    inspection=event.detail;
    if (inspection && !el('[data-last-check]')) {
      const button=document.createElement('button');
      button.type='button';button.dataset.lastCheck='';
      button.textContent='Explain my last check';
      button.onclick=()=>open(button.textContent);
      el('.ask-prompts').prepend(button);
    }
  });
  const page = location.pathname.replace(/\/index\.html$/, '/');
  const fullChat=/^\/ai\/?$/.test(page);
  if(fullChat) el('.ask-more').remove();
  document.querySelectorAll('[data-ask]').forEach(control=>{
    if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label','Ask AI — open site assistant');
  });
  const suggestions = ['How do I check a link?', 'What does SHA-256 tell me?', 'چطور یک ماد را بررسی کنم؟'];
  if (page==='/') suggestions.unshift('How do agent permissions work?');
  if (page!=='/' && !['/ai/','/game-scam-guard/','/report.html','/404.html','/ai-product.html'].includes(page) && !page.startsWith('/release/')) suggestions.unshift('Summarize this page');
  for(const text of suggestions){
    const button=document.createElement('button');
    button.type='button';button.dir='auto';button.textContent=text;
    button.addEventListener('click',()=>{mode.value='guides';notice();input.value=text;el('form').requestSubmit();});
    el('.ask-prompts').append(button);
  }
  let pending=null, local;
  function notice(){el('.ask-info').textContent=instructions[mode.value];}
  notice();
  mode.addEventListener('change',notice);
  function open(message){
    if (!dialog.open) dialog.showModal();
    input.focus({preventScroll:true});
    if (message && !pending) {
      mode.value='guides';notice();input.setCustomValidity('');input.value=message;
      el('form').requestSubmit();
    }
  }
  function fromHash(){
    if(location.hash==='#ask-ai'&&!dialog.open) open();
  }
  window.addEventListener('hashchange',fromHash);
  fromHash();
  function finish(){
    pending=null;mode.disabled=false;submit.textContent=submitLabel();input.readOnly=false;
  }
  function cancel(){
    if (!pending) return;
    pending.abort();local?.stop();finish();
    const last=log.lastElementChild;
    if(last)last.textContent='Stopped.';
  }
  el('.ask-reset').onclick=()=>{
    cancel();log.replaceChildren();intro.hidden=false;input.value='';submit.textContent=submitLabel();input.focus();
  };
  el('.ask-exit').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    cancel();local?.stop();
    if(location.hash==='#ask-ai') history.replaceState(history.state,'',location.pathname+location.search);
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-ask]');
    if(!button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    const search=button.closest('#site-search');
    if(search?.open)search.close();
    const parent=button.closest('details.home-menu');
    if(parent)parent.open=false;
    const trigger=(search && document.querySelector('[data-site-search]')) || parent?.querySelector('summary') ||
      (button.closest('#navLinks') && document.getElementById('menuBtn')) || button;
    trigger.focus({preventScroll:true});
    open();
  });
  document.querySelectorAll('.ask-inline').forEach(form=>form.onsubmit=e=>{
    e.preventDefault();
    const field=form.querySelector('input');
    if (!pending && field.value.trim()) {open(field.value.trim());field.value='';} else open();
  });
  // Dedicated apps have independent toolbars and retain their own session controls.
  const toolbar = page.startsWith('/game-scam-guard/')?'.g-header-actions':'.intro';
  if (!document.querySelector('.a-mast')) {
    const install=()=>{
      const bar=document.querySelector(toolbar);
      if(!bar)return false;
      const button=document.createElement('button');
      button.type='button';button.className='mg-ask';button.dataset.ask='';
      button.setAttribute('aria-haspopup','dialog');button.textContent='Ask AI';if (bar.classList.contains('intro')) bar.append(button); else bar.prepend(button);
      return true;
    };
    if (!install()){
      const watcher=new MutationObserver(()=>{if(install())watcher.disconnect()});
      watcher.observe(document.body,{subtree:true,childList:true});
      setTimeout(()=>watcher.disconnect(),10000);
    }
  }
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!pending){e.preventDefault();el('form').requestSubmit();}
  });
  submit.addEventListener('click',e=>{if(pending){e.preventDefault();cancel();input.focus();}});
  function line(text,kind){
    const item=document.createElement('div');item.dir=/[؀-ۿ]/.test(text)?'rtl':'auto';item.className=kind;item.textContent=text;
    log.append(item);scroll.scrollTop=scroll.scrollHeight;return item;
  }
  async function online(message,locale,signal){
    const {apiUrl,readStream}=await import('/ai/client.mjs');
    const config={credentials:'omit',cache:'no-store',signal};
    const status=await fetch(apiUrl('status'),config);
    if(!status.ok || (await status.json()).model?.state!=='configured')throw Error('unavailable');
    const response=await fetch(apiUrl('chat'),{...config,method:'POST',
      headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},
      body:JSON.stringify({message,locale,mode:'chat',tool:'auto',input:{},model:'auto',consent:{modelShare:true}})});
    if(!response.ok)throw Error('unavailable');
    let text;
    await readStream(response,item=>{if(item.result)text=item.result.generated?.text;});
    if(!text)throw Error('unavailable');
    return [text];
  }
  input.addEventListener('input',()=>input.setCustomValidity(''));
  el('form').onsubmit=async e=>{
    e.preventDefault();
    const question=input.value.trim();
    if(pending)return;
    if(!question){input.setCustomValidity('Enter a question.');input.reportValidity();return;}
    const job=pending=new AbortController();
    const source=mode.value;
    const locale=/[؀-ۿ]/.test(question)?'fa':'en';
    intro.hidden=true;
    line(question,'ask-query');
    const response=line(source==='guides'?'Reading guides…':'Connecting…','ask-answer');
    const retry=()=>{if(pending===job)job.abort();};
    const timer=source==='cloud'?setTimeout(retry,45000):null;
    mode.disabled=true;submit.textContent=locale==='fa'?'توقف':'Stop';input.readOnly=true;
    try{
      let message,link;
      if(source==='guides'){
        const {answer}=await import('./answers.mjs');
        [message,link]=await answer(question,page,inspection);
      }else if(source==='local'){
        const {createLocalChat,localCapability}=await import('/ai/local-models.mjs');
        if(!await localCapability()||job.signal.aborted)throw Error('webgpu');
        local??=createLocalChat();
        const result=await local.respond({model:'local_fast',message:question,locale},
          n=>response.textContent='Preparing model · '+n+'%',()=>response.textContent='Thinking…');
        message=result.text;
      }else [message]=await online(question,locale,job.signal);
      if(job.signal.aborted)throw Error('stopped');
      response.lang=/[؀-ۿ]/.test(message)?'fa':'en';
      response.dir=response.lang==='fa'?'rtl':'ltr';
      response.textContent=message;
      if(link){
        const a=document.createElement('a');a.href=link;
        a.textContent=link==='/ai/'?(locale==='fa'?'باز کردن گفت‌وگوی کامل':'Open full chat'):(locale==='fa'?'مشاهدهٔ منبع':'View source');
        response.append(a);
        if (link==='/#agent-demo')a.textContent=locale==='fa'?'آزمایش دمو':'Try the demo';
        if (a.origin===location.origin&&a.pathname===location.pathname&&a.hash) {
          a.addEventListener('click',e=>{
            if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)dialog.close();
          });
        }
      }
      input.value='';
    }catch{
      if(pending===job && locale==='fa'){response.lang='fa';response.dir='rtl';response.textContent=source==='guides'?'راهنمای سایت بارگیری نشد. لطفاً دوباره امتحان کنید.':source==='local'?'مدل روی دستگاه به سخت‌افزار سازگار و دانلود مدل نیاز دارد.':'مدل آنلاین در این پیش‌نمایش در دسترس نیست. حالت راهنمای سایت را امتحان کنید.';}
      else if(pending===job)response.textContent=source==='guides'?'The guide library could not load. Please try again.':
        (source==='local'?'On-device AI needs a compatible GPU and a model download.':'Online AI is unavailable here.')+
        ' Your question is still in the box. Try Site guides.';
    }finally{
      clearTimeout(timer);
      if(pending===job){finish();scroll.scrollTop=Math.min(scroll.scrollHeight,response.offsetTop);input.focus({preventScroll:true});}
    }
  };
})();
