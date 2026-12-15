/** Browser checks with disposable local data. External requests are blocked. */
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import workspace from '../assets/unified-web/workspace.js';
const {SAMPLE}=workspace;
const sizes=[[390,844],[834,1194],[1194,834],[1280,800],[1440,900],[1920,1080]];
const useWebKit=process.argv.includes('--webkit');
const base=new URL(process.env.ATLAS_URL || 'http://localhost:8112');
assert(['localhost','127.0.0.1'].includes(base.hostname));
const browser=useWebKit?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
const folder=process.env.CAPTURE_DIR;
if(folder)mkdirSync(folder,{recursive:true});
try {
 for(const [width,height] of sizes)for(const theme of ['light','dark']){
  const name=width+'x'+height+'-'+theme;
  const touch=width<=1194;
  const p=await browser.newPage({viewport:{width,height},colorScheme:theme,hasTouch:touch,reducedMotion:'reduce',ignoreHTTPSErrors:process.env.ATLAS_LOCAL_TLS==='1'});
  p.setDefaultTimeout(7500);
  const errors=[];
  let step='';
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(t=>{if(window===top)localStorage.setItem('malguard-theme',t)},theme);
  await p.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.pathname.startsWith('/api/'))return r.abort();
    if(url.origin===base.origin)return r.continue();
    if(['example.org','192.0.2.1'].includes(url.hostname))errors.push('Contacted sample host');
    return r.abort();
  });
  const l=s=>p.locator(s).first();
  const act=async s=>touch?l(s).tap():l(s).click();
  async function check(id,selector,photo=true){
    step=id;
    if(selector)await l(selector).evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await p.evaluate(()=>document.fonts.ready);
    const issues=await p.evaluate(()=>{
      const bad=[];
      if(document.documentElement.scrollWidth>innerWidth+1)bad.push('horizontal overflow');
      const boxes=[...document.querySelectorAll('button,.mg-ask,.one-run,.gta6-steps li>span,.gta6-actions a')].filter(el=>el.offsetWidth&&!el.closest('[hidden],dialog:not([open])'));
      for(const el of boxes)if(el.scrollWidth>el.clientWidth+4 && el.clientWidth>0)bad.push(el.className+' overflow '+el.textContent.slice(0,22));
      return bad;
    });
    assert.deepEqual(issues,[],id+': '+issues);
    if(folder&&photo&&touch) await p.waitForTimeout(170);
    if(folder&&photo)await p.screenshot({path:folder+'/'+name+'-'+id+'.jpg',quality:85});
  }
  async function go(url){
    step=url;
    await p.goto(new URL(url,base).href);
    await p.evaluate(async()=>{await document.fonts.ready;});
    assert.equal(await p.locator('html').getAttribute('data-theme'),theme);
  }
  try{
    await go('/');
    step='Agent preview';
    assert.equal(await p.locator('.a-hero canvas, [data-peak]').count(),0);
    await l('.agent-model img').evaluate(img=>img.decode());
    const sample=await l('.agent-actions .main').boundingBox();
    assert(sample.y>=0 && sample.y+sample.height<=height,'Primary demo action below fold');
    assert.match(await l('.agent-status').innerText(),/In development/);
    await check('home');
    for (const id of ['action','scope','approval']) {
      const pin='.point-'+id+' button';
      await act(pin);
      assert.equal(await l(pin).getAttribute('aria-expanded'),'true');
      const info=await l('#layer-'+id).boundingBox();
      assert(info.x>=0 && info.x+info.width<=width,'Clipped layer '+id);
      await p.keyboard.press('Escape');
      assert(await l('#layer-'+id).isHidden());
    }
    await act('.agent-actions .main');
    await p.waitForURL('**/#agent-demo');
    assert.equal(await l('#policy-verdict').innerText(),'Blocked');
    await check('policy','.policy-console');
    const onNetwork = req => {
      if(['fetch','xhr','websocket'].includes(req.resourceType()))errors.push('Network request in simulation');
    };
    p.on('request',onNetwork);
    for(const action of ['read','draft'])for(const scope of ['outside-preview','local-preview'])for(const approval of ['no','yes']) {
      for(const value of [action,scope,approval]){
        const selector='.policy-request input[value="'+value+'"]';
        if(!await l(selector).isChecked())await act(selector);
      }
      const allowed=scope==='local-preview' && (action==='draft'||approval==='yes');
      assert.equal(await l('#policy-verdict').innerText(),allowed?'Allowed':'Blocked');
      const count=1+Number(scope==='local-preview')+Number(action==='draft'||approval==='yes');
      assert.equal(await l('.policy-explain summary').innerText(),'View checks · '+count+' of 3 passed');
      if(action==='read'&&scope==='local-preview'&&approval==='yes')await check('permitted','.policy-console');
    }
    p.off('request',onNetwork);
    await act('.policy-reset');
    assert.equal(await l('#policy-verdict').innerText(),'Blocked');
    await act('.policy-explain summary');assert.equal(await p.locator('.policy-explain li:visible').count(),3);
    await act('.policy-explain summary');
    await act('.agent-tools');
    await p.waitForURL('**/#browser-tools');
    step='Local address checks';
    assert(await l('#quick-output').isHidden());
    assert.equal(await l('#quick-url').inputValue(),'');
    await act('#quick-sample');await check('sample');
    assert.match(await l('#quick-output').innerText(),/2 of 3/);
    assert.equal(await p.locator('#quick-output [data-review]').count(),1);
    assert.match(await l('#quick-output').innerText(),/without encryption/);
    assert.match(await l('#quick-output').innerText(),/redirects and reputation/);
    for(const [url,pattern,review] of [
      ['https://example.org',/3 of 3/,0],
      ['https://player@example.org',/contains credentials/,1],
      ['https://192.0.2.1',/192.0.2.1/,1],
      ['http://example.org',/without encryption/,1]
    ]) {
      await act('#quick-output [data-sample="'+url+'"]');
      assert.equal(await l('#quick-url').inputValue(),url);
      assert.match(await l('#quick-output').innerText(),pattern);
      assert.equal(await p.locator('#quick-output [data-review]').count(),review);
      assert.equal(await l('#quick-output [aria-pressed=true]').getAttribute('data-sample'),url);
    }
    await act('#quick-clear');
    assert.equal(await l('#quick-url').inputValue(),'');
    assert(await l('#quick-url').evaluate(el=>el===document.activeElement));
    await l('#quick-url').press('Enter');
    assert.match(await l('#quick-output').innerText(),/Enter a link/);
    await l('#quick-url').fill('bad link');
    assert(await l('#quick-output').isHidden(),'Result from the previous address still visible');
    await l('#quick-url').press('Enter');
    assert.equal(await l('#quick-url').getAttribute('aria-invalid'),'true');
    await l('#quick-url').fill('https://example.org');await l('#quick-url').press('Enter');
    assert.match(await l('#quick-output').innerText(),/3 of 3/);
    assert(await l('#quick-output fieldset').isHidden());
    await l('#quick-url').fill('example.org');await l('#quick-url').press('Enter');
    assert.match(await l('#quick-output').innerText(),/assumed/);
    await act('.check-index a[href="/results.html"]');await check('results','.one-report');
    await act('.one-run');await l('#workspace-check-list [data-outcome=review]').waitFor();await check('workspace');
    await act('.workspace-jumps [href="#files"]');
    await act('#workspace-fingerprint');assert.match(await l('#workspace-file-result').textContent(),/Choose a file/);
    for(const [button,data] of [['#workspace-sample',SAMPLE],['#workspace-short',SAMPLE.slice(0,-1)],['','hello']]){
      if(button)await act(button);
      else{
        await l('#workspace-file').setInputFiles({name:'hello.txt',mimeType:'text/plain',buffer:Buffer.from(data)});
        await act('#workspace-fingerprint');
      }
      const digest=createHash('sha256').update(data).digest('hex');
      await p.locator('#workspace-file-result').filter({hasText:digest}).waitFor();
      if(button==='#workspace-short')await check('files','#workspace-file-result');
    }
    await act('.copy-digest');
    await p.waitForFunction(()=>document.querySelector('.mg-hex output').textContent.length>0);
    if(await l('.mg-hex output').innerText()!=='Copied'){
      assert.equal(await p.evaluate(()=>getSelection().toString()),createHash('sha256').update('hello').digest('hex'));
    }
    await go('/tools.html');await act('#tools-example');assert.match(await l('#urlResult').textContent(),/HTTP provides/);
    await l('#urlInput').fill('example.org');await l('#urlInput').press('Enter');
    assert.match(await l('#urlResult').textContent(),/assumed/);await check('tools','#link-inspector');
    assert.equal(await l('.tool-loupe bdi').textContent(),'example.org');
    await l('#urlInput').fill('invalid input');await act('#inspectButton');
    assert.equal(await l('#urlInput').getAttribute('aria-invalid'),'true');
    assert.match(await l('#urlResult').textContent(),/No checks ran/);
    const host='a'.repeat(60)+'.example.org';
    await l('#urlInput').fill('https://'+host+'/download');await act('#inspectButton');
    assert.equal(await l('.tool-loupe bdi').textContent(),'See result');
    assert.equal(await l('#urlResult .fact dd').textContent(),host);
    await l('#hashFile').setInputFiles({name:'data'.repeat(25)+'.txt',mimeType:'text/plain',buffer:Buffer.from('sample')});
    await p.locator('#hashResult').filter({hasText:createHash('sha256').update('sample').digest('hex')}).waitFor();
    await act('.mg-hex summary');
    assert.equal(await p.locator('.mg-hex i').count(),32);
    await check('long-inputs','#hashResult',false);
    await go('/docs.html');await check('docs');
    await l('#mg-filter').fill('zzz-no-match');assert.equal(await p.locator('[data-topic]:visible').count(),0);
    await act('.topic-empty button');
    assert(await l('#mg-filter').evaluate(e=>e===document.activeElement));
    await l('#mg-filter').fill('SHA256');assert(await p.locator('[data-topic]:visible').count()>0);
    await l('#mg-filter').fill('Browser tools');assert(await p.locator('[data-topic]:visible').count()>0);
    await go('/trust.html');await check('trust');
    const inputs=p.locator('.mg-verify input');
    await act('.mg-verify [data-release]');
    assert.equal(await inputs.first().inputValue(),await l('.one-ledger code').textContent());
    assert(await inputs.last().evaluate(e=>e===document.activeElement));
    await inputs.last().fill('not a digest');
    assert.equal(await inputs.last().getAttribute('aria-invalid'),'true');
    await act('.clear-hash');assert.equal(await inputs.first().inputValue(),'');
    await inputs.first().fill('a'.repeat(64));await inputs.last().fill('b'.repeat(64));assert.match(await l('.mg-verify output').innerText(),/differ/);
    await inputs.last().fill('a'.repeat(64));assert.match(await l('.mg-verify output').innerText(),/match/);
    await go('/gallery.html');await p.locator('.gallery-shot img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
    assert.equal(await p.locator('.gallery-shot img').count(),4);
    assert(await p.locator('.gallery-shot img').evaluateAll(imgs=>imgs.every(img=>{
      const ratio=img.naturalWidth/img.naturalHeight;
      return Math.abs(img.clientWidth/img.clientHeight-ratio)<.01 && parseFloat(getComputedStyle(img).padding)===0;
    })),'Unexpected framing or distorted screenshot');
    await check('gallery','.gallery-shot');
    await act('#photo-short a');
    await p.locator('#workspace-file-result').filter({hasText:createHash('sha256').update(SAMPLE.slice(0,-1)).digest('hex')}).waitFor();
    await go('/gallery.html#photo-offer');await act('#photo-offer a');
    await p.locator('#gta6-url-result').filter({hasText:'gta6.example.org'}).waitFor();
    await go('/gta6-security.html');await check('gta');
    const rect=await l('.gta6-ring').boundingBox(),actions=await l('.gta6-actions').boundingBox();
    assert(Math.abs(rect.width-rect.height)<3);
    assert(rect.x>actions.x+actions.width||rect.y>actions.y+actions.height+14);
    await act('.gta6-actions .primary');
    const field=l('#gta6-url-input');
    for(const [id,value,expect] of [['domain','example.org',/HTTPS assumed/],['full','https://example.org',/No obvious/],['invalid','oops !',/No checks ran/],['empty','',/Enter a domain/]]){
      await field.fill(value);await act('#gta6-url-form [type=submit]');
      assert.match(await l('#gta6-url-result').innerText(),expect);await check(id,'#gta6-url-result',id!=='empty');
    }
    await act('#gta-example');assert.match(await l('#gta6-url-result').innerText(),/gta6.example.org/);
    const steps=p.locator('.gta6-steps input[type=checkbox]');
    const count=await steps.count();
    assert(count>=4);
    await act('.gta6-steps label');
    assert(await steps.first().isChecked());
    await check('checklist','.gta6-steps');
    for(let i=1;i<count;i++)await steps.nth(i).check();
    assert.equal(await l('.guide-progress output').innerText(),count+' of '+count+' steps reviewed');
    await act('.guide-progress button');
    assert.equal(await p.locator('.gta6-steps input:checked').count(),0);
    assert(await l('.guide-progress button').isDisabled());
    assert(await steps.first().evaluate(el=>el===document.activeElement));
    await check('research','.gta6-research');
    await check('bottom','.mg-help');
    for(const selector of ['.mg-help .mg-ask','#navbar .mg-ask']){
      step=selector;
      const btn=l(selector);assert.equal((await btn.innerText()).trim(),'Ask AI');
      assert(await btn.evaluate(e=>{const s=getComputedStyle(e);return s.color!==s.backgroundColor&&s.visibility==='visible'&&s.opacity!=='0'}));
      await act(selector);await p.waitForSelector('.ask-panel[open] textarea:focus');
      assert.equal(await l('.ask-panel select').inputValue(),'guides');
      if(selector.startsWith('.')){
        await l('.ask-panel textarea').fill('چطور یک ماد را بررسی کنم؟');await p.keyboard.press('Enter');
        await l('.ask-answer[dir=rtl] a').waitFor();await check('ask');
        await p.keyboard.press('Escape');
      }else{
        await l('.ask-panel select').selectOption('cloud');await l('.ask-panel textarea').fill('Test retry');
        await p.keyboard.press('Enter');await p.waitForSelector('.ask-answer:has-text("unavailable")');
        assert.equal(await l('.ask-panel textarea').inputValue(),'Test retry');await check('retry');
        await l('.ask-panel select').selectOption('guides');await act('.ask-box button');
        await p.waitForSelector('.ask-panel textarea:not([readonly])');
        assert.equal(await l('.ask-panel textarea').inputValue(),'');
        await act('.ask-exit');
      }
      await p.waitForSelector('.ask-panel',{state:'hidden'});
      assert(await btn.evaluate(e=>e===document.activeElement),'return focus');
    }
    step='Menu';await act('#menuBtn');await p.waitForSelector('#navLinks a[href="/gallery.html"]:visible');await act('#menuBtn');
    assert.deepEqual(errors,[]);console.log('PASS',name);
  }catch(e){console.error('FAIL',name,step,e.message.slice(0,245),e.stack.split('\n').find(x=>x.includes('journeys')));process.exitCode=1;}
  finally{await p.close()}
 }
}finally{await browser.close()}
