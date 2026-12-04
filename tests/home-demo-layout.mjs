import assert from 'node:assert/strict';
import {chromium,launchOptions} from './browser-runtime.mjs';
const origin=new URL(process.argv[2]||'https://127.0.0.1:8462').origin;
const browser=await chromium.launch(launchOptions('chromium'));
const outcomes=[];
try{
 const cases=[[320,740,'light',true],[390,840,'dark',false],[430,870,'light',true],[768,1024,'dark',true],[834,1194,'light',true],[1024,768,'dark',true],[1194,834,'light',true],[1024,880,'light',true],[1440,940,'dark',true]];
 for(let offset=0;offset<cases.length;offset+=3) await Promise.all(cases.slice(offset,offset+3).map(async([width,height,theme,reduce])=>{
  const tablet=width>=741&&width<=1366;
  const c=await browser.newContext({viewport:{width,height},hasTouch:tablet,ignoreHTTPSErrors:true,reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:'block'});
  await c.addInitScript(theme=>localStorage.setItem('malguard-theme',theme),theme);
  await c.route('**/*',r=>new URL(r.request().url()).origin===origin&&r.request().method()==='GET'?r.continue():r.abort());
  const p=await c.newPage();p.setDefaultTimeout(15000);
  assert.equal((await p.goto(origin+'/',{waitUntil:'domcontentloaded'})).status(),200);
  const demo=p.locator('#product-demo'), scan=demo.locator('[data-scan]');
  await p.waitForFunction(()=>window.MalGuardLinkPreview&&document.documentElement.dataset.experienceReady==='true');
  await p.evaluate(()=>document.fonts.ready);
  const geometry=()=>demo.evaluate(box=>{
   const f=box.getBoundingClientRect(), main=box.querySelector('.dashboard-main').getBoundingClientRect();
   const bad=[...box.querySelectorAll('button,input,[data-result],.link-scope')].filter(e=>{
    const r=e.getBoundingClientRect();
    if(!r.width||!r.height||e.closest('[hidden]'))return false;
    return r.left<f.left-1||r.right>f.right+1||r.top<f.top-1||r.bottom>f.bottom+1;
   }).map(e=>[e.textContent.trim().slice(0,20),e.getBoundingClientRect().bottom,f.bottom]);
   const touch=[...box.querySelectorAll('.demo-nav-btn,[data-mode],[data-scan],.demo-tools button')].map(e=>[e.textContent.trim(),e.getBoundingClientRect().height]).filter(([,h])=>h>0&&h<43);
   return {bad,touch,width:f.width,height:f.height,mainWidth:main.width,horizontal:box.scrollWidth>f.width+1,document:document.documentElement.scrollWidth>innerWidth+1};
  });
  const clean=(g)=>{assert.deepEqual(g.bad,[],JSON.stringify({width,theme,g}));assert.deepEqual(g.touch,[],JSON.stringify({width,theme,g}));assert.ok(!g.horizontal&&!g.document,JSON.stringify({width,theme,g}));};
  await demo.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  if(width<=1024){
   await demo.locator('xpath=self::*[@data-demo-in-view]').waitFor();
   await p.locator('#mg-report-launcher').waitFor({state:'attached'});
   await p.locator('#mg-report-launcher').waitFor({state:'hidden'});
  }
  const idle=await geometry();clean(idle);assert.ok(idle.width<=Math.min(width,1081));assert.ok(idle.height<(width<=740?478:520),JSON.stringify({width,theme,idle}));
  if(width<=740)assert.ok(idle.width/idle.height>.66&&idle.width/idle.height<1,JSON.stringify({width,theme,idle}));
  else assert.ok(idle.width/idle.height>1.55&&idle.width/idle.height<2.5,JSON.stringify({width,theme,idle}));
  if(tablet){
   assert.ok(idle.width<=872&&idle.height>=419,JSON.stringify({width,theme,idle}));
   const rail=await demo.locator('.dash-side').boundingBox();
   assert.ok(rail.width>=86&&rail.width<=94,JSON.stringify({width,rail}));
  }
  for(const name of ['Home','Scan','Agents','Intelligence','Reports','Settings'])
   assert.ok(await demo.locator('.demo-side-nav').getByRole('button',{name,exact:true}).isVisible());
  assert.ok(await demo.evaluate(e=>getComputedStyle(e).backdropFilter.includes('blur')));
  if(width<=740) {
   const frame=await demo.boundingBox();
   assert.ok(frame.x>=18&&width-frame.x-frame.width>=18,JSON.stringify({width,frame}));
   const {w,h}=await demo.locator('.demo-nav-btn').first().evaluate(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height};});
   assert.ok(w>=44&&h>=44,JSON.stringify({width,w,h}));
   const finish=await demo.evaluate(e=>({texture:getComputedStyle(e,'::before').backgroundImage,active:getComputedStyle(e.querySelector('.demo-nav-btn[aria-current="true"]')).backgroundImage,other:getComputedStyle(e.querySelector('.demo-nav-btn[aria-current="false"]')).backgroundImage}));
   assert.ok(finish.texture.includes('radial-gradient')&&!finish.texture.includes('repeating-linear-gradient'));
   assert.ok(finish.active.includes('linear-gradient'));assert.equal(finish.other,'none');
  }
  for(const mode of ['Link','File','AI Action','Agent']){
   await demo.locator('[data-mode="'+mode+'"]').click();await scan.click();
   await demo.locator('[data-scan-stage]').waitFor();
   await p.waitForFunction(()=>document.querySelector('#product-demo').dataset.scanState==='complete');
   const closed=await geometry();clean(closed);assert.ok(closed.height>=idle.height-3);
   const expanded=demo.locator('[data-check-expand]');
   assert.equal(await expanded.getAttribute('aria-expanded'),'false');
   await expanded.click();assert.equal(await expanded.getAttribute('aria-expanded'),'true');
   clean(await geometry());
   assert.ok(await demo.locator('[data-link-checks] > li').count()>0);
   await expanded.click();assert.equal(await expanded.getAttribute('aria-expanded'),'false');
  }
  for(const panel of ['agents','intelligence','reports','settings','notifications','profile','home']){
   await demo.locator('[data-demo-view="'+panel+'"]').last().click();clean(await geometry());
  }
  outcomes.push({width,theme,idle:[Math.round(idle.width),Math.round(idle.height)],modes:4,views:7});
  console.log('PASS',width,Math.round(idle.width)+'×'+Math.round(idle.height),theme);
  if(process.env.MG_DEMO_SHOTS&&[320,390,430].includes(width))await demo.screenshot({path:process.env.MG_DEMO_SHOTS+'/demo-'+width+'.png',animations:'disabled'});
  await c.close();
 }));
 console.log(JSON.stringify(outcomes));
} finally {await browser.close()}
