/** Refresh the product photos from the current local build. */
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
const base=new URL(process.env.ATLAS_URL || 'http://localhost:8112');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Use a local build');
try {
  for(const width of [1194,390]){
    for (const id of ['link','file','short','offer']){
      const theme=id==='link'||id==='short'?'dark':'light';
      const p=await browser.newPage({viewport:{width,height:1280},deviceScaleFactor:2,reducedMotion:'reduce',colorScheme:theme});
      await p.addInitScript(t=>localStorage.setItem('malguard-theme',t),theme);
      await p.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
      await p.goto(new URL(id==='offer'?'/gta6-security.html':'/workspace/#example-'+(id==='short'?'file':id),base).href);
      if(id==='short')await p.locator('#workspace-short').click();
      if(id==='offer')await p.locator('#gta-example').click();
      await p.locator(id==='link'?'#workspace-check-list [data-outcome=review]':id==='offer'?'#gta6-url-result:visible':'.mg-hex i').first().waitFor({state:'attached'});
      await p.evaluate(async()=>{for(const i of document.images)i.loading='eager';await document.fonts.ready});
      await p.mouse.move(0,0);
      const target=p.locator(id==='offer'?'#url-review':'.one-console');
      const data=await target.screenshot({animations:'disabled'});
      const path='assets/atlas/result-'+id+(width===390?'-mobile':'')+'.webp';
      execFileSync('magick',['png:-','-quality','94',path],{input:data});
      console.log(path,data.readUInt32BE(16),data.readUInt32BE(20));
      await p.close();
    }
  }
}finally{await browser.close();}
