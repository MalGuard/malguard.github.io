/* MalGuard workspace. File and URL-text checks do not make network requests. */
(()=>{
 const MAX_BYTES=20*1024*1024;
 const SAMPLE='MalGuard workspace sample. No file was uploaded.\n';
 async function fingerprint(bytes,crypto=globalThis.crypto){
  if(bytes.byteLength>MAX_BYTES)throw new RangeError('Choose a file up to 20 MiB.');
  if(!crypto?.subtle)throw new Error('Secure browser cryptography is unavailable.');
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={fingerprint,SAMPLE,MAX_BYTES};return;}
 const box=document.querySelector('[data-workspace]');
 if(!box)return;
 const select=s=>box.querySelector(s);
 const linkForm=select('#workspace-link-form'), linkOutput=select('#workspace-link-result'), checkList=select('#workspace-check-list');
 linkForm.querySelector('button').disabled=false;
 const address=select('#workspace-link-input');
 address.addEventListener('input',()=>{
  linkOutput.textContent='';checkList.replaceChildren();address.removeAttribute('aria-invalid');
 });
 linkForm.addEventListener('submit',e=>{
  e.preventDefault();
  const result=window.MalGuardLinkPreview.inspect(select('#workspace-link-input').value);
  address.setAttribute('aria-invalid',String(!result.checks.length));
  if(!result.checks.length)address.focus();
  const title=document.createElement('strong');
  title.textContent=result.heading;
  linkOutput.dataset.outcome=!result.checks.length?'invalid':result.checks.every(check=>check.ok)?'pass':'review';
  linkOutput.replaceChildren(title,' '+result.summary);
  checkList.replaceChildren(...result.checks.map(check=>{
   const item=document.createElement('li');
   item.dataset.outcome=check.ok?'pass':'review';
   const tag=document.createElement('span');
   tag.textContent=check.ok?'Pass':'Review';
   item.append(tag,' '+check.detail);
   return item;
  }));
 });
 const file=select('#workspace-file'), fileButton=select('#workspace-fingerprint'), fileSample=select('#workspace-sample'), fileOutput=select('#workspace-file-result');
 let attempt=0;
 fileButton.disabled=false;fileSample.disabled=false;
 file.addEventListener('change',()=>{++attempt;fileOutput.textContent=''});
 async function show(getBytes,label){
  const current=++attempt;fileOutput.textContent='Calculating SHA-256…';
  try{
   const hex=await fingerprint(await getBytes());
   if(current!==attempt)return;
   const digest=document.createElement('code');
   digest.textContent=hex;
   fileOutput.replaceChildren(label+' · SHA-256 ',digest);
  }catch(e){if(current===attempt)fileOutput.textContent=e instanceof RangeError?e.message:'Could not fingerprint this file in this browser.';}
 }
 fileButton.addEventListener('click',()=>{
  const selected=file.files[0];
  if(!selected){++attempt;fileOutput.textContent='Choose a file first.';return;}
  if(selected.size>MAX_BYTES){++attempt;fileOutput.textContent='Choose a file up to 20 MiB.';return;}
  void show(()=>selected.arrayBuffer(),selected.name);
 });
 function sample(shorter){
  file.value='';
  const bytes=new TextEncoder().encode(shorter?SAMPLE.slice(0,-1):SAMPLE);
  void show(()=>bytes,'Sample · '+bytes.length+' bytes');
 }
 fileSample.addEventListener('click',()=>sample(false));
 select('#workspace-short')?.addEventListener('click',()=>sample(true));
})();
