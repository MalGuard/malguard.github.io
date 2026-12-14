// Local explanations use inspection data. Ask AI is separate and receives only typed questions.
(() => {
  const panel = document.querySelector('#product-demo');
  const scene = document.querySelector('#malguard-ai-preview');
  const chat = scene.querySelector('.a-glass');
  // On a pointer device the local rendering can also be inspected at rest.
  // No pointer capture or scroll handling on touch screens.
  const art = panel.querySelector('.a-specimen');
  const lens = matchMedia('(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference)');
  const clearLens = () => art.classList.remove('is-inspecting');
  art.addEventListener('pointermove',event => {
    if (!lens.matches || event.pointerType === 'touch' || panel.dataset.scanState==='running') return;
    art.style.setProperty('--x',event.offsetX + 'px');
    art.style.setProperty('--y',event.offsetY + 'px');
    art.classList.add('is-inspecting');
  });
  art.addEventListener('pointerleave',clearLens);
  art.addEventListener('pointercancel',clearLens);
  panel.querySelector('[data-scan]').addEventListener('click',clearLens);

  const language = chat.querySelector('.a-language');
  const back = chat.querySelector('.a-back');
  const thread = chat.querySelector('.a-thread');
  const prompts = Array.from(chat.querySelectorAll('.a-follow-ups button'));
  const questions = {
    Link: [
      ['Does HTTPS mean it’s safe?', 'HTTPS tells you how a browser would connect. It can’t tell you who wrote the page or whether a download is safe.',
       'داشتن HTTPS یعنی این لینک امن است؟', 'HTTPS روش اتصال مرورگر را مشخص می‌کند. از روی آن نمی‌شود فهمید چه کسی صفحه را ساخته یا فایل دانلودی امن است.'],
      ['What did you check?', 'The address uses HTTPS, contains no sign-in details and has a regular hostname. The check never visited the page.',
       'چه چیزهایی بررسی شد؟', 'نشانی با HTTPS شروع می‌شود، اطلاعات ورود ندارد و شکل نام میزبان عادی است. صفحه باز نشد.'],
      ['What should I do next?', 'Compare the hostname with a source you already trust. If someone sent you the link unexpectedly, visit the publisher directly.',
       'قدم بعدی چیست؟', 'نام میزبان را با منبعی معتبر مقایسه کن. اگر منتظر این لینک نبودی، مستقیم به سایت ناشر برو.']
    ],
    HTTP: [
      ['Why did this one fail?', 'The address begins with HTTP. It asks for an unencrypted connection. The check didn’t visit the site to see whether it redirects.',
       'چرا این بررسی رد شد؟', 'این نشانی با HTTP شروع می‌شود و اتصال رمزنگاری‌نشده می‌خواهد. سایت را باز نکردیم تا ببینیم کاربر را به جای دیگری هدایت می‌کند یا نه.'],
      ['What changed?', 'The hostname stayed the same. Removing the “s” from HTTPS changed the connection requested in the address.',
       'چه چیزی تغییر کرد؟', 'نام میزبان همان است. با حذف حرف «s» از HTTPS، نوع اتصال درخواستی عوض شد.'],
      ['Should I sign in?', 'Avoid entering passwords over HTTP. Use a known, trusted address and check the connection in your browser first.',
       'وارد حسابم بشوم؟', 'رمز عبور را روی HTTP وارد نکن. نشانی را از منبع معتبر بگیر و اول اتصال را در مرورگر بررسی کن.']
    ],
    File: [
      ['Is this note safe to open?', 'The sample contains readable text. Its fingerprint identifies these exact bytes. Neither check looks for malware.',
       'می‌توانم این فایل را باز کنم؟', 'این نمونه متن خوانا دارد. اثر انگشت، بایت‌های همین فایل را مشخص می‌کند. هیچ‌کدام از این دو بررسی به دنبال بدافزار نمی‌گردند.'],
      ['How do I use the hash?', 'Compare all 64 characters with the SHA-256 value from the publisher. A mismatch means the bytes differ or the reference is wrong.',
       'چطور از هش استفاده کنم؟', 'هر ۶۴ کاراکتر را با مقدار SHA-256 ناشر مقایسه کن. تفاوت یعنی بایت‌ها یکسان نیستند یا مقدار مرجع اشتباه است.'],
      ['What if one byte changes?', 'Even a final line break changes the fingerprint. The comparison on this page shows both versions of a separate sample.',
       'اگر یک بایت عوض شود چه؟', 'حتی یک خط جدید در انتهای فایل، اثر انگشت را عوض می‌کند. نمودار همین صفحه دو نسخه از یک نمونهٔ دیگر را نشان می‌دهد.']
    ],
    NoHash: [
      ['What was missing?', 'This browser could read the sample but didn’t return a SHA-256 fingerprint. The demo can’t compare the file without it.',
       'چه چیزی کم بود؟','مرورگر نمونه را خواند، اما مقدار SHA-256 را برنگرداند. بدون آن مقایسهٔ اثر انگشت ممکن نیست.'],
      ['Can I try again?', 'Open the demo in a browser with Web Crypto on a secure connection and inspect the built-in sample again.',
       'می‌توانم دوباره امتحان کنم؟', 'دمو را با اتصال امن در مرورگری که از Web Crypto پشتیبانی می‌کند باز کن و نمونه را دوباره بررسی کن.'],
      ['Was the file uploaded?', 'No. The demo reads a built-in note in this browser. It never needs a file from your device.',
       'فایل آپلود شد؟', 'خیر. دمو یک یادداشت آماده را در همین مرورگر می‌خواند و به فایل‌های دستگاه تو دسترسی ندارد.']
    ],
    'AI Action': [
      ['Did the reply go out?', 'No. The example only asks to draft text inside the preview. It has no recipient, and no message was sent.',
       'آیا پاسخ ارسال شد؟', 'خیر. در این نمونه فقط نوشتن پیش‌نویس در محیط نمایش درخواست شده است. گیرنده‌ای تعیین نشده و پیامی ارسال نشده است.'],
      ['Why did it pass?', 'The action is a draft, the target stays inside the preview and the sample policy needs no approval for this draft.',
       'چرا تأیید شد؟', 'درخواست از نوع پیش‌نویس است، در همین محیط می‌ماند و طبق قواعد نمونه به تأیید نیاز ندارد.'],
      ['Could it send later?', 'This result only covers drafting. Sending would be a different action. Check the recipient and contents before you send anything.',
       'بعداً می‌تواند آن را بفرستد؟', 'این نتیجه فقط نوشتن را پوشش می‌دهد. ارسال کار دیگری است. پیش از ارسال، گیرنده و متن را بررسی کن.']
    ],
    Agent: [
      ['Why was access blocked?', 'The request points outside the preview and lacks approval. The sample policy requires both an allowed location and permission.',
       'چرا دسترسی مسدود شد؟', 'فایل درخواستی بیرون از محیط مجاز است و تأیید هم ندارد. طبق قواعد این نمونه، هم محل فایل باید مجاز باشد و هم دسترسی تأیید شود.'],
      ['Was anything read?', 'No. The demo evaluated a proposed file read. It never opened a file on your device.',
       'فایلی خوانده شد؟', 'خیر. دمو فقط درخواست خواندن فایل را بررسی کرد. هیچ فایلی روی دستگاه تو باز نشد.'],
      ['Would approval be enough?', 'No. Approval addresses one check. The requested file would still be outside the allowed location.',
       'فقط تأیید دسترسی کافی است؟', 'خیر. تأیید فقط یکی از شرط‌هاست. فایل همچنان بیرون از محدودهٔ مجاز قرار دارد.']
    ]
  };
  const doc = {
    Link: ['/research/scan-result-limits.html','Scan limits','محدودیت‌های بررسی'],
    File: ['/workspace/#files','File fingerprints','اثر انگشت فایل'],
    'AI Action': ['/security-policy.html','Security policy','سیاست امنیتی'],
    Agent: ['/security-policy.html','Security policy','سیاست امنیتی']
  };
  const captions = {
    Link: [['HTTPS','User info','Hostname'],['HTTPS','اطلاعات ورود','میزبان']],
    File: [['Content','UTF-8','SHA-256'],['محتوا','UTF-8','SHA-256']],
    'AI Action': [['Draft','Scope','Approval'],['پیش‌نویس','محدوده','تأیید']],
    Agent: [['Read','Scope','Approval'],['خواندن','محدوده','تأیید']]
  };
  // Only the parsed host is shown. Never copy a path, query, password or user input into Ask AI.
  const test = chat.querySelector('.a-test-address');
  const field = test.querySelector('input');
  const status = test.querySelector('output');
  const device = scene.querySelector('.a-display');
  const choices = scene.querySelectorAll('[data-device]');
  choices.forEach(button => button.addEventListener('click',()=>{
    const pad = button.dataset.device === 'pad';
    choices.forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
    device.classList.toggle('is-pad',pad);
    device.querySelector('.a-device-label').textContent=pad?'iPad Pro 13″ (M5) · Silver':'iPhone 18 Pro Max · Silver';
  }));
  function addressQuestions() {
    const n=checks.filter(check=>check.ok).length;
    const reasons = ['Unencrypted HTTP','Embedded sign-in details','Unusual hostname'];
    const persian = ['اتصال رمزگذاری‌نشده','اطلاعات ورود در نشانی','نام میزبان غیرمعمول'];
    const issues = list=>list.filter((_,i)=>!checks[i].ok);
    return [
      ['What did the address show?',n+' of 3 checks passed. '+(n===3?'No structural warnings. Page content was not checked.':issues(reasons).join(' · ')),
       'نتیجهٔ بررسی نشانی چیست؟',n+' مورد از ۳ بررسی قبول شد. '+(n===3?'در ساختار نشانی هشداری نبود. محتوای سایت بررسی نشد.':issues(persian).join('، '))],
      ['What was checked?',checks.map(c=>c.detail).join(' '),'چه چیزهایی بررسی شد؟','نوع اتصال، وجود اطلاعات ورود و ساختار نام میزبان بررسی شد.'],
      ['Did you visit the site?','No. This check parsed the address in your browser. It did not load a page or verify a certificate.',
       'سایت را باز کردی؟','خیر. نشانی در مرورگر خودت بررسی شد. صفحه باز نشد و گواهی آن هم بررسی نشد.']
    ];
  }
  test.addEventListener('submit',e=>{
    e.preventDefault();
    const output=window.MalGuardLinkPreview.inspect(field.value);
    if (!output.checks.length) {
      status.textContent=fa?'نشانی را با http:// یا https:// وارد کن.':output.heading;
      return;
    }
    const {url}=window.MalGuardLinkPreview.parseAddress(field.value);
    field.value='';
    explain({mode:'Link',sample:url.origin,output,personal:true});
    chat.querySelector('.a-conversation').scrollTop=0;
  });
  let checks = [];
  let fa = false;
  let topic = 'Link';
  let turn = 0;
  let mode = topic;
  let attachment = '';
  function show(index) {
    turn = index;
    const q = topic==='Personal' ? addressQuestions() : questions[topic];
    const start = fa ? 2 : 0;
    chat.lang = fa ? 'fa' : 'en';
    chat.dir = fa ? 'rtl' : 'ltr';
    chat.setAttribute('aria-label', fa ? 'نمونه گفت‌وگو' : 'Sample conversation');
    language.textContent = fa ? 'English' : 'فارسی';
    language.lang = fa ? 'en' : 'fa';
    back.setAttribute('aria-label',fa ? 'بازگشت به بررسی' : 'Return to scanner');
    const subject = thread.querySelector('bdi');
    const localized = fa && ({Agent:'درخواست خواندن فایل خارج از محدوده','AI Action':'نوشتن پیش‌نویس بدون ارسال'})[mode];
    subject.dir = localized ? 'rtl' : 'ltr';
    subject.textContent = localized || attachment;
    const levels = captions[mode][fa ? 1 : 0];
    const reading = thread.querySelector('.a-reading');
    reading.replaceChildren(...checks.map((check,i) => {
      const row = document.createElement('span');
      row.dataset.passed = String(check.ok);
      const sign = document.createElement('b');
      sign.setAttribute('aria-hidden','true');
      sign.textContent = check.ok ? '✓' : '×';
      const accessible = document.createElement('span');
      accessible.className = 'a-sr';
      accessible.textContent = check.ok ? (fa ? '، قبول' : ' passed') : (fa ? '، رد' : ' failed');
      row.append(sign,levels[i],accessible);
      return row;
    }));
    thread.querySelector('.a-question').textContent = q[index][start];
    thread.querySelector('.a-reply p').textContent = q[index][start + 1];
    const source = thread.querySelector('.a-reply a');
    source.href = doc[mode][0];
    source.textContent = doc[mode][fa ? 2 : 1];
    const options = [0,1,2].filter(i => i !== index);
    prompts.forEach((button,i) => {
      button.dataset.turn = options[i];
      button.textContent = q[options[i]][start];
    });
    chat.querySelector('.a-follow-ups').setAttribute('aria-label',fa ? 'سؤال بعدی' : 'Ask a follow-up');
    test.querySelector('label').textContent=fa?'بررسی نشانی دیگر':'Check another address';
    test.querySelector('button').textContent=fa?'بررسی':'Check';
    chat.querySelector('.ask-inline button').textContent=fa?'ارسال':'Send';
    chat.querySelector('.ask-inline input').placeholder=fa?'سؤالت را بنویس…':'Ask a question…';
    chat.querySelector('.a-script-note').textContent=topic==='Personal' ?
      (fa?'بررسی محلی نشانی':'Local address check') : (fa?'توضیح نمونه':'Sample explanation');
  }
  function explain(detail) {
    status.textContent='';
    checks = detail.output.checks;
    mode = detail.mode;
    topic = mode;
    if (mode === 'Link' && detail.sample.startsWith('http:')) topic = 'HTTP';
    if (mode === 'File' && !detail.output.checks[2]?.ok) topic = 'NoHash';
    if(detail.personal) topic='Personal';
    const visual = Array.from(panel.querySelectorAll('[data-object]')).find(el=>el.dataset.object===mode);
    thread.querySelector('img').src = visual.getAttribute('src');
    attachment = detail.sample;
    document.dispatchEvent(new CustomEvent('malguard:inspection',{
      detail:{mode,passed:checks.map(check=>check.ok)}
    }));
    show(0);
  }
  function reset() {
    const sample = 'https://malguard.site';
    explain({mode:'Link',sample,output:window.MalGuardLinkPreview.inspect(sample)});
  }
  reset();
  language.addEventListener('click',()=> { fa = !fa; show(turn); });
  prompts.forEach(button => button.addEventListener('click',()=>{
    show(Number(button.dataset.turn));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      thread.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'});
    }
  }));
  panel.addEventListener('malguard:report',e => explain(e.detail));
  panel.addEventListener('malguard:reset',reset);
  const overlay = document.querySelector('.a-theater');
  const behavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  function follow(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return false;
    e.preventDefault();
    const hash = e.currentTarget.hash;
    if (location.hash !== hash && /^https?:$/.test(location.protocol)) history.pushState(history.state,'',hash);
    return true;
  }
  back.addEventListener('click',e=>{
    if (!follow(e)) return;
    if (panel.querySelector('[data-demo-home]').hidden) panel.querySelector('[data-demo-view="scan"]').click();
    panel.querySelector('[data-mode][aria-pressed=true]').focus({preventScroll:true});
    panel.scrollIntoView({block:'center',behavior:behavior()});
  });
  panel.querySelector('.a-explain').addEventListener('click',e=>{
    if (!follow(e)) return;
    const focusChat = () => requestAnimationFrame(()=>{
      chat.focus({preventScroll:true});
      (matchMedia('(max-width:740px)').matches ? chat : scene).scrollIntoView({block:'center',behavior:behavior()});
    });
    if (overlay.open) {
      overlay.addEventListener('close',focusChat,{once:true});
      overlay.close();
    } else focusChat();
  });
  const coding = scene.querySelector('.a-example');
  scene.querySelector('.a-build-open').addEventListener('click',()=>coding.showModal());

  const bars = Array.from(document.querySelectorAll('.a-bars button'));
  const traces = document.querySelectorAll('.a-trace');
  function select(index) {
    bars.forEach((bar,i) => {
      bar.setAttribute('aria-pressed',String(i === index));
      traces[i].setAttribute('aria-hidden',String(i !== index));
      traces[i].inert = i !== index;
    });
  }
  bars.forEach((bar,i) => bar.addEventListener('click',()=>select(i)));
  select(bars.length-1);
  document.querySelectorAll('[data-sample-mode]').forEach(link => {
    link.addEventListener('click',e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      panel.querySelector('[data-demo-view="scan"]').click();
      const choice = Array.from(panel.querySelectorAll('[data-mode]')).find(el => el.dataset.mode === link.dataset.sampleMode);
      choice.click();
      choice.focus({preventScroll:true});
    });
  });
})();
