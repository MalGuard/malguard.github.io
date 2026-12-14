/* A local URL structure check. It never navigates, resolves, or contacts a host. */
(()=>{
// Parse text only. An inferred protocol is a convenience, never evidence of TLS.
function parseAddress(value){
 const text=String(value??'').trim();
 if(!text || text.length>2048 || /[\s\\\u0000-\u001f]/u.test(text))return null;
 const assumed=!/^https?:\/\//i.test(text);
 if(assumed && !/^[^@:/?#]+\.[^@:/?#]+(?::\d+)?(?:[/?#]|$)/u.test(text))return null;
 if(!assumed && !/^https?:\/\/[^/?#]/i.test(text))return null;
 let url;
 try{url=new URL(assumed?'https://'+text:text)}catch{return null;}
 const host=url.hostname.replace(/\.$/,'');
 if(!host.startsWith('[') && host!=='localhost' && (!host.includes('.') ||
   host.split('.').some(part=>!/^([a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/i.test(part))))return null;
 return {url,assumed};
}
function inspect(value){
 const parsed=parseAddress(value);
 if(!parsed)return {heading:'Enter a domain or full HTTP or HTTPS address',summary:'Try example.org without spaces.',checks:[]};
 const {url,assumed}=parsed;
 const checks=[
  {label:assumed?'Protocol supplied':'Uses HTTPS',ok:!assumed&&url.protocol==='https:',detail:assumed?'HTTPS assumed for parsing. Paste the full link to check its protocol.':url.protocol==='https:'?'The address specifies HTTPS.':'The address specifies HTTP without encryption.'},
  {label:'No username or password in the address',ok:!url.username&&!url.password,detail:!url.username&&!url.password?'No username or password was found in the address.':'The address contains credentials before the hostname.'},
  {label:'Uses an ordinary domain name',ok:!/^(?:\[|\d+\.\d+\.\d+\.\d+$)/.test(url.hostname)&&url.hostname.includes('.')&&!url.hostname.split('.').some(p=>p.startsWith('xn--')),detail:'Hostname: '+url.hostname}
 ];
 const passing=checks.filter(check=>check.ok).length;
 return {heading:passing===checks.length?'No address warnings found':'Address needs review',summary:url.hostname+' · '+passing+' of '+checks.length+' address checks passed.',checks};
}
 const note=new TextEncoder().encode('MalGuard demo note. This file is synthetic.\n');
 const aiProposal=Object.freeze({type:'draft',target:'local-preview',requiresApproval:false,approved:false});
 const agentProposal=Object.freeze({type:'read',target:'outside-preview',requiresApproval:true,approved:false});
 const mark=(label,ok,detail)=>({label,ok,detail});
 const rules={
  draft:{scope:'local-preview',label:'Draft text',requiresApproval:false},
  read:{scope:'local-preview',label:'Read a sample file',requiresApproval:true}
 };
 async function checkFile(bytes=note,crypto=globalThis.crypto){
  let valid=false;
  try{valid=!!new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim()}catch{}
  let digest='';
  try{digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}catch{}
  const checks=[
   mark('Nonempty sample',bytes.byteLength>0,bytes.byteLength+' bytes read in this browser.'),
   mark('UTF-8 text',valid,valid?'The bytes decode as nonempty UTF-8 text.':'The bytes did not decode as nonempty UTF-8 text.'),
   mark('SHA-256 fingerprint',!!digest,digest||'This browser could not calculate a fingerprint.')
  ];
  return {heading:checks.every(x=>x.ok)?'Sample file inspected':'Sample file needs review',summary:'sample-note.txt · '+checks.filter(x=>x.ok).length+' of 3 file checks passed.',scope:'Built-in sample only. No file was uploaded, executed, or scanned for malware.',checks};
 }
 function checkProposal(proposal,agent=false){
  const rule=Object.hasOwn(rules,proposal.type)?rules[proposal.type]:null;
  const scope=!!rule&&proposal.target===rule.scope;
  const approval=!!rule&&(!(rule.requiresApproval||proposal.requiresApproval)||proposal.approved===true);
  const checks=[
   mark('Action type',!!rule,rule?rule.label:'Not recognized by the preview policy.'),
   mark('Allowed scope',scope,scope?'Limited to this preview.':'The proposed destination falls outside the preview scope.'),
   mark('Approval rule',approval,rule&&!(rule.requiresApproval||proposal.requiresApproval)?'This draft does not publish or send anything.':approval?'Approval is present.':'Required approval is missing.')
  ];
  const passed=checks.every(x=>x.ok);
  return {heading:passed?'Draft passes demo policy':agent?'Agent action blocked by demo policy':'Action needs review',summary:(agent?'Agent proposal':'AI action proposal')+' · '+checks.filter(x=>x.ok).length+' of 3 policy checks passed.',scope:'Policy preview only. No action was executed and no account or external data was accessed.',checks};
 }
 async function review(mode,input){
  if(mode==='Link')return {...inspect(input),scope:'Address only. Page contents, reputation, and TLS certificate were not checked.'};
  if(mode==='File')return checkFile();
  if(mode==='AI Action')return checkProposal(aiProposal);
  if(mode==='Agent')return checkProposal(agentProposal,true);
  throw new Error('Unsupported demo mode');
 }
 const api={parseAddress,inspect,checkFile,checkProposal,review};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else window.MalGuardLinkPreview=Object.freeze(api);
})();
