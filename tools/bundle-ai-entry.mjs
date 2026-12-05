import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,dirname,basename} from 'node:path';

const entry=resolve('ai/app.js'),output=resolve(process.argv[2]??'_site/ai');
const htmlPath=resolve(output,'index.html');
const html=await readFile(htmlPath,'utf8');
const match=html.match(/<script type="module" src="(\.\/app\.js\?[^"]+)"><\/script>/u);
if(!match)throw Error('AI application entry not found in reviewed build');
const bundled=await build({
 absWorkingDir:process.cwd(),entryPoints:[entry],outfile:resolve(output,'app-entry.mjs'),
 bundle:true,format:'esm',platform:'browser',target:'safari15.4',minify:true,write:false,
 legalComments:'inline',metafile:true,
 plugins:[{name:'stable-browser-modules',setup(b){
  b.onResolve({filter:/^\.\/(?:session-entry\.mjs|vendor\/tz-lookup-6\.1\.25\.mjs)(?:\?|$)/},a=>{
   // Reuse the early session module instance; keep the optional time-zone database lazy.
   if(dirname(a.importer)!==dirname(entry))throw Error('unexpected path for AI browser module');
   return {path:a.path,external:true};
  });
 }}]
});
const out=bundled.outputFiles[0];
if(!out||bundled.outputFiles.length!==1)throw Error('expected one AI entry bundle');
const hash=createHash('sha256').update(out.contents).digest('hex').slice(0,16);
const file=`app-entry-${hash}.mjs`;
const imports=Object.values(bundled.metafile.outputs).find(v=>v.entryPoint)?.imports??[];
if(imports.length!==2||!imports.every(a=>a.external))throw Error('unexpected AI entry dependencies');
if(!imports.some(x=>x.path.includes('session-entry')&&x.kind==='import-statement')||
 !imports.some(x=>x.path.includes('tz-lookup')&&x.kind==='dynamic-import'))throw Error('startup/lazy dependency behavior changed');
await writeFile(resolve(output,file),out.contents);
await writeFile(htmlPath,html.replace(match[1],`./${file}`),'utf8');
console.log(`Built ${basename(file)} from ${Object.keys(bundled.metafile.inputs).length} source modules; entry uses the original session validator and lazy time-zone data.`);
