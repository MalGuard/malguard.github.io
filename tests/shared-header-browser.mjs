import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {chromium,launchOptions} from './browser-runtime.mjs';

const origin=new URL(process.argv[2]||'https://127.0.0.1:8462').origin;
async function pages(root){
 const out=[];
 for(const entry of await readdir(root,{withFileTypes:true})){
  const name=join(root,entry.name);
  if(entry.isDirectory())out.push(...await pages(name));
  else if(entry.name.endsWith('.html') && (await readFile(name,'utf8')).includes('data-shared-header='))out.push('/'+relative('_site',name));
 }
 return out;
}
const routes=process.env.MG_HEADER_ROUTES?.split(',')||await pages('_site');
assert.ok(routes.length>=6);
const size=[{width:390,height:840},{width:1366,height:900}];
const browser=await chromium.launch(launchOptions('chromium'));
const outcomes=[], failures=[];
try {
 for(const [idx,viewport] of size.entries()){
  const paths=[...routes];
  await Promise.all(Array.from({length:3},async()=>{
   const c=await browser.newContext({viewport,ignoreHTTPSErrors:true,reducedMotion:'reduce',serviceWorkers:'block'});
   await c.route('**/*',r=>new URL(r.request().url()).origin===origin&&r.request().method()==='GET'?r.continue():r.abort());
   const page=await c.newPage();page.setDefaultTimeout(9000);
   await page.addInitScript(mode=>localStorage.setItem('malguard-theme',mode),idx?'dark':'light');
   while(paths.length){
    const path=paths.shift();
    try{
     assert.equal((await page.goto(origin+path,{waitUntil:'domcontentloaded'})).status(),200);
     const bar=page.locator('header[data-shared-header]');assert.equal(await bar.count(),1);
     const type=await bar.getAttribute('data-shared-header');
     const button=bar.locator(type==='legacy'?'#menuBtn':'.home-menu summary');
     const menu=bar.locator(type==='legacy'?'#navLinks':'.home-menu nav');
     const search=bar.locator(type==='legacy'?'#searchButton':'[data-site-search]');
     const toggle=bar.locator('.web-theme-control > #mgThemeToggle');await toggle.waitFor();
     assert.ok(await bar.locator('.primary-live,.mg-primary-links').isHidden(),'links belong in the menu');
     const themeGeometry=()=>toggle.evaluate(e=>{
      const slot=e.parentElement,search=slot.nextElementSibling,header=e.closest('[data-shared-header]');
      const a=e.getBoundingClientRect(),b=search.getBoundingClientRect(),r=header.getBoundingClientRect();
      return {position:getComputedStyle(e).position,inHeader:a.left>=r.left-1&&a.right<=r.right+1&&a.top>=r.top-1&&a.bottom<=r.bottom+1,
       nextToSearch:Math.abs((a.top+a.height/2)-(b.top+b.height/2))<2&&Math.min(Math.abs(a.right-b.left),Math.abs(b.right-a.left))<25,
       overlapsSearch:Math.min(a.right,b.right)>Math.max(a.left,b.left)+1};
     });
     const stable={position:'static',inHeader:true,nextToSearch:true,overlapsSearch:false};
     const finish=await bar.evaluate(e=>{const s=getComputedStyle(e);return {background:s.backgroundImage,filter:s.backdropFilter};});
     assert.ok(finish.background.includes('radial-gradient')&&finish.filter.includes('blur'),'header glass is visible');
     assert.deepEqual(await themeGeometry(),stable);
     for(const el of [button,search,bar.locator('#mgThemeToggle')]){
      const box=await el.boundingBox();assert.ok(box&&box.width>=40&&box.height>=40&&box.x>=-1&&box.x+box.width<=viewport.width+1,JSON.stringify(box));
     }
     await page.evaluate(()=>{if(document.documentElement.scrollHeight<innerHeight+350){const pad=document.createElement('div');pad.style.height='500px';pad.setAttribute('aria-hidden','true');document.body.append(pad);}document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,320)});
     await bar.locator('xpath=self::*[@data-floated]').waitFor();
     const top=(await bar.boundingBox()).y;assert.ok(top>=-1&&top<25,'floating header: '+top);
     assert.deepEqual(await themeGeometry(),stable);
     if(routes.length<=12||['/download.html','/products.html','/ai-product.html','/scan-url.html','/game-scam-guard/learn/fa.html','/index.html','/workspace/index.html'].includes(path)){
      await button.click();await menu.waitFor();
      await menu.getByRole('link',{name:/Workspace/}).waitFor();
      for(const path of ['/tools.html','/docs.html','/trust.html','/about.html'])
       await menu.locator('a[href="'+path+'"]').first().waitFor();
      await menu.getByRole('link',{name:'Sign in / Create account',exact:true}).waitFor();
      await page.keyboard.press('Escape');assert.ok(await menu.isHidden());assert.ok(await button.evaluate(e=>document.activeElement===e));
      await search.click();const input=page.locator(type==='legacy'?'#siteSearchInput':'#site-query');await input.fill('GTA');
      const results=page.locator(type==='legacy'?'#siteSearchResults button':'.search-links a:not([hidden])');
      await results.first().waitFor();
      await page.keyboard.press('Escape');await input.waitFor({state:'hidden'});
     }
     outcomes.push([viewport.width,path,type]);
    }catch(error){failures.push([viewport.width,path,error.message.slice(0,350)]);}
   }
   await c.close();
  }));
  console.log('Checked width '+viewport.width+': '+outcomes.length+' passed; '+failures.length+' failed');
 }
 console.log(JSON.stringify({passed:outcomes.length,failures}));
 assert.deepEqual(failures,[]);
}finally{await browser.close();}
