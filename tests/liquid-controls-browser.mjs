import assert from 'node:assert/strict';
import {chromium,launchOptions} from './browser-runtime.mjs';
const origin=new URL(process.argv[2]||'https://127.0.0.1:8462').origin;
const browser=await chromium.launch(launchOptions('chromium'));
const check=(selector, page)=>page.locator(selector).first().evaluate(e=>{
 const s=getComputedStyle(e);
 const probe=document.createElement('span');probe.style.color='var(--site-action-ink)';
 e.append(probe);
 const onAction=getComputedStyle(probe).color;
 probe.remove();
 return {background:s.backgroundImage,color:s.color,onAction,position:s.position,outline:s.outlineStyle};
});
try{
 for(const [width,theme,reduce] of [[390,'light',true],[834,'dark',true],[1440,'light',false],[1366,'dark',false]]){
  const c=await browser.newContext({viewport:{width,height:950},ignoreHTTPSErrors:true,serviceWorkers:'block',reducedMotion:reduce?'reduce':'no-preference',hasTouch:width<1000});
  await c.addInitScript(theme=>localStorage.setItem('malguard-theme',theme),theme);
  await c.route('**/*',r=>new URL(r.request().url()).origin===origin&&r.request().method()==='GET'&&!r.request().url().endsWith('.exe')?r.continue():r.abort());
  const p=await c.newPage();p.setDefaultTimeout(13000);
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await p.locator('[data-shared-header] #mgThemeToggle').waitFor();
  const scan='[data-scan]',secondary='#product-demo [data-mode="Link"]';
  for(const s of ['header[data-shared-header]','[data-shared-header] #mgThemeToggle',scan,secondary,'.home-intro .btn.main']){
   const v=await check(s,p);
   // Mobile mode choices intentionally form one calm continuous bar.
   const expectedFinish=width<=740&&s===secondary?'linear-gradient':'radial-gradient';
   assert.ok(v.background.includes(expectedFinish),JSON.stringify([width,theme,s,v]));
   if([scan,'.home-intro .btn.main'].includes(s))assert.equal(v.color,v.onAction);
  }
  await p.locator(scan).focus();
  assert.equal((await check(scan,p)).outline,'solid');
  if(!reduce){
   await p.locator(scan).hover();
   await p.waitForFunction(()=>document.querySelector('[data-scan]').style.getPropertyValue('--mg-liquid-x').length>0);
  }
  await p.locator(scan).click();
  await p.waitForFunction(()=>document.querySelector('#product-demo').dataset.scanState==='complete');
  assert.ok(await p.locator('[data-check-expand]').isVisible());
  // The download page keeps its prior console; verify the shared header and existing controls.
  await p.goto(origin+'/download.html',{waitUntil:'load'});
  await p.locator('#downloadForm #downloadButton').waitFor();
  await p.locator('#buildCheckForm button').waitFor();
  const downloadTheme=p.locator('[data-shared-header] #mgThemeToggle');
  await downloadTheme.waitFor();
  const before=await p.locator('html').getAttribute('data-theme-mode');
  await downloadTheme.click();
  await p.waitForFunction(mode=>document.documentElement.dataset.themeMode!==mode,before);
  console.log('PASS',width,theme,'glass header, demo, download and controls');
  await c.close();
 }
}finally{await browser.close()}
