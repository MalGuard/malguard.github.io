import {chromium,launchOptions} from './browser-runtime.mjs';
import {readdir,readFile,stat,writeFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const origin='https://malguard-audit.test', root=resolve('_site');
const paths=[];
for (const file of await readdir(root,{recursive:true})){
 if(!file.endsWith('.html')||file==='code-preview/index.html')continue;
 if(/http-equiv=["']refresh/i.test(await readFile(resolve(root,file),'utf8')))continue;
 paths.push('/'+file);
}
const uiStates=[['/ai/','signup','#entry-signup'],['/ai/','signin','#entry-signin'],['/game-scam-guard/','history','.g-nav button:nth-child(2)'],['/game-scam-guard/','settings','.g-nav button:nth-child(4)'],['/ai/help/','install','summary:has-text("Install MalGuard AI on iPhone or iPad")']];
const expectedSurfaces={
 '/tools.html':{field:['#urlInput','#hashFile'],card:['article.tool','.notice']},
 '/scan-url.html':{field:['#urlInput','#hashFile']},
 '/report.html':{field:['#reportName','#reportEmail','#reportMessage','#reportKind'],card:['.secure-panel'],action:['#reportSubmit']},
 '/gta6-security.html':{field:['#gta6-url-input']},
 '/game-scam-guard.html':{action:['.scam-hero-actions .btn.primary']},
 '/gamescam-guard-android.html':{card:['#install','.android-notice'],field:['#android-version-code']},
 '/research/repackaged-mod.html':{card:['.timeline .step']},
 '/game-scam-guard/learn/index.html':{card:['#start','#results']},
 '/support.html':{card:['article.card']},
};
const configs=(process.env.AUDIT_FOCUS?[[390,'light'],[390,'dark']]:[[390,'light'],[390,'dark'],[1280,'light'],[1280,'dark']]);
const browser=await chromium.launch(launchOptions('chromium'));
try {
 const result=await Promise.all(configs.map(async ([width,theme])=>{
  const c=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addInitScript(t=>localStorage.setItem('malguard-theme',t),theme);
  await c.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());
   if(req.method()!=='GET'||['image','media'].includes(req.resourceType()))return r.abort();
   if(u.pathname.endsWith('/auth/status'))return r.fulfill({json:{configured:true,persistentAccounts:true}});
   if(u.pathname.endsWith('/api/malguard-ai/status'))return r.fulfill({json:{enabled:true,tools:{},model:{state:'configured',defaultModel:'auto',models:[]}}});
   if(u.origin!==origin)return r.abort();
   let f=resolve(root,'.'+decodeURIComponent(u.pathname));
   if(f!==root&&!f.startsWith(root+sep))return r.abort();
   try{if((await stat(f)).isDirectory())f=resolve(f,'index.html');return await r.fulfill({path:f});}
   catch{return r.fulfill({status:404,body:'Not in public build'});}
  });
  const page=await c.newPage(),out=[];
  for(const [path,state,click] of [...paths.map(x=>[x,'default',null]),...uiStates]){
   if(process.env.AUDIT_PATH&&!path.includes(process.env.AUDIT_PATH))continue;
   try{
    const response=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:15000});
    if(response.status()!==200)throw Error('HTTP '+response.status());
    await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme,{timeout:5000});
    if(click)await page.locator(click).click({timeout:8000});
    if(['signin','signup'].includes(state))await page.locator('dialog.ai-account[open] form input').first().waitFor({timeout:8000});
    if(path.includes('/game-scam-guard/')&&path.endsWith('.html')===false&&path.includes('learn')===false)await page.locator('.g-app').waitFor({timeout:6500});
    if(process.env.AUDIT_ASSERT==='1'&&state==='default'){
     const colors=theme==='light'?{field:'rgb(252, 254, 248)',card:'rgb(237, 243, 230)',action:'rgb(181, 245, 45)'}:{field:'rgb(27, 36, 21)',card:'rgb(29, 36, 24)',action:'rgb(181, 245, 45)'};
     for(const [role,list] of Object.entries(expectedSurfaces[path]??{}))for(const selector of list){
      const nodes=page.locator(selector);if(!await nodes.count())throw Error('Missing audit target '+selector);
      try{await page.waitForFunction(([selector,color])=>[...document.querySelectorAll(selector)].every(e=>getComputedStyle(e).backgroundColor===color),[selector,colors[role]],{timeout:3500});}
      catch{const actual=await nodes.evaluateAll(els=>els.map(e=>getComputedStyle(e).backgroundColor));throw Error('Palette mismatch '+selector+': '+actual.join('; ')+' expected '+colors[role]);}
     }
    }
    await page.evaluate(()=>document.fonts.ready);
    out.push({path,state,width,theme,...await page.evaluate(()=>{
     const viewport=document.documentElement.clientWidth;
     const cache=new WeakMap(),style=e=>{if(!cache.has(e))cache.set(e,getComputedStyle(e));return cache.get(e);};
     const shown=e=>e.getClientRects().length&&style(e).visibility==='visible'&&Number(style(e).opacity)>.02&&!e.closest('[inert]');
     const neutral=c=>{const a=c.match(/[\d.]+/g)?.map(Number);if(!a||a.length<3||a[3]===0)return false;const [r,g,b]=a;const chroma=Math.max(r,g,b)-Math.min(r,g,b);return chroma<13||b>r+10&&b>g+3;};
     const concise=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.getAttribute('class')?' '+e.getAttribute('class').trim().split(/\s+/).slice(0,4).join(' '):'');
     const nodes=[...document.querySelectorAll('body *')].filter(e=>e instanceof HTMLElement&&shown(e));
     const isUiBox=e=>/card|panel|section|dialog|callout|banner|notice|tile|tool|step|details|prompt|surface|sheet|popover|search|input|form|menu|toolbar/i.test(concise(e))||e.matches('button,input,textarea,select,dialog,summary,th,td,a.btn,a.button,header#navbar,footer');
     const boxes=nodes.filter(isUiBox).filter(e=>{const r=e.getBoundingClientRect();return r.width>=38&&r.height>=24;});
     const offPalette=boxes.filter(e=>{const s=style(e);return neutral(s.backgroundColor)&&s.backgroundImage==='none';}).map(e=>[concise(e),style(e).backgroundColor,(e.innerText||e.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ').slice(0,44)]);
     const clipped=[];
     const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
     const range=document.createRange();
     let words=0,textRuns=0,n;
     while(n=walker.nextNode()){
      const owner=n.parentElement;if(!owner||!shown(owner)||owner.closest('style,script,noscript,svg,[aria-hidden=true]'))continue;
      const str=n.nodeValue.trim();if(!str)continue;
      textRuns++;words+=str.split(/\s+/).length;
      if(owner.closest('pre,code,[contenteditable=true],.ticker,.demo-side-nav,.mg-primary-links,marquee'))continue;
      range.selectNodeContents(n);
      const rects=[...range.getClientRects()].filter(r=>r.height>0&&r.width>0);
      if(!rects.length)continue;
      const horizontallyClipped=rects.some(r=>r.x< -3 || r.right>viewport+3);
      if(horizontallyClipped){
       const scrollBox=(()=>{let p=owner;while(p&&p!==document.body){if(/auto|scroll|hidden|clip/.test(style(p).overflowX)&&!p.matches('main'))return true;p=p.parentElement;}return false;})();
       if(!scrollBox)clipped.push([concise(owner),str.slice(0,90)]);
      }
     }
     return {boxes:boxes.length,words,textRuns,overflow:Math.max(0,document.documentElement.scrollWidth-viewport),clipped:clipped.slice(0,18),offPalette};
    })});
   }catch(error){out.push({path,state,width,theme,error:error.message.split('\n')[0]})}
  }
  await c.close();return out;
 }));
 const flat=result.flat();
 if(process.env.AUDIT_JSON)await writeFile(process.env.AUDIT_JSON,JSON.stringify(flat,null,2));
 const errors=flat.filter(x=>x.error);
 for(const e of errors)console.error(e);
 console.log(JSON.stringify({views:flat.length,words:flat.reduce((n,x)=>n+(x.words||0),0),textRuns:flat.reduce((n,x)=>n+(x.textRuns||0),0),boxes:flat.reduce((n,x)=>n+(x.boxes||0),0),overflow:flat.filter(x=>x.overflow>2).length,clipping:flat.filter(x=>x.clipped?.length).length,errors:errors.length}));
 if(errors.length||process.env.AUDIT_ASSERT==='1'&&flat.some(x=>x.overflow>2||x.clipped?.length))process.exitCode=1;
}finally{await browser.close()}
