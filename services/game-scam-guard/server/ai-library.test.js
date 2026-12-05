import test from 'node:test';
import assert from 'node:assert/strict';
import {createLibrary,validateLibrary,CHAT_LIMIT} from './ai-library.js';
const sample=()=>({chats:[{id:'chat-1',title:'Synthetic chat',mode:'chat',updatedAt:1,archived:false,messages:[{role:'user',text:'hello'}]}],notes:['Synthetic note']});
test('private account library never accepts a caller-selected owner or object path',async()=>{
 const objects=new Map(),paths=[];
 const fetchImpl=async(url,options)=>{paths.push(url);const path=new URL(url).pathname;if(path.includes('/bucket/'))return Response.json({public:false});if(options.method==='POST'){objects.set(path,JSON.parse(options.body));return Response.json({ok:true});}return objects.has(path)?Response.json(objects.get(path)):Response.json({error:'missing'},{status:404});};
 const auth={session:({sessionToken})=>{if(!['A','B'].includes(sessionToken))throw Object.assign(Error(),{status:401});return {email:`${sessionToken}@example.com`,expiresAt:Date.now()+60000};}};
 const library=createLibrary({auth,url:'https://synthetic.supabase.co',key:'synthetic-test-key',fetchImpl});
 const saved=sample();saved.chats=Array.from({length:30},(_,i)=>({...saved.chats[0],id:'chat-'+i,archived:i%2===0}));
 await library('A',saved);assert.deepEqual(await library('B'),{chats:[],notes:[]});
 const old=await library('A');assert.deepEqual(old,saved);
 const more={...old,chats:[...old.chats,{...old.chats[0],id:'chat-30',archived:false}]};
 assert.deepEqual(await library('A',more),{saved:true});
 assert.deepEqual(await library('A'),more);
 const b=sample();b.notes=['Account B'];await library('B',b);assert.deepEqual((await library('A')).notes,['Synthetic note']);
 await assert.rejects(()=>library('invalid'),{status:401});await assert.rejects(()=>library('B',{...sample(),owner:'A'}),{status:400});
 assert.ok(paths.every(p=>!p.includes('example.com')));
});
test('public bucket fails closed without reading or writing chat content',async()=>{
 let reads=0;const library=createLibrary({auth:{session:()=>({email:'a@example.com',expiresAt:Date.now()+60000})},url:'https://synthetic.supabase.co',key:'test',fetchImpl:async()=>{reads++;return Response.json({public:true});}});
 await assert.rejects(()=>library('A',sample()),{status:503});assert.equal(reads,1);
});
test('bounded schema excludes executable reports, attachments and excessive notes',()=>{
 assert.throws(()=>validateLibrary({...sample(),notes:Array(21).fill('x')}),{status:400});
 assert.throws(()=>validateLibrary({...sample(),chats:[{...sample().chats[0],id:'../other'}]}),{status:400});
 const value=sample();value.chats[0].messages[0].file='private';assert.equal(validateLibrary(value).chats[0].messages[0].file,undefined);
 assert.throws(()=>validateLibrary({...sample(),notes:['x'.repeat(1001)]}),{status:400});
});
test('Supabase URL is normalized consistently with existing account storage',async()=>{
 const urls=[];const library=createLibrary({auth:{session:()=>({email:'test@example.com',expiresAt:Date.now()+60000})},url:' https://synthetic.supabase.co/rest/v1 ',key:'test',fetchImpl:async url=>{urls.push(url);return url.includes('/bucket/')?Response.json({public:false}):Response.json({code:'NoSuchKey'},{status:400});}});
 assert.deepEqual(await library('A'),{chats:[],notes:[]});assert.ok(urls.every(url=>url.startsWith('https://synthetic.supabase.co/storage/v1/')));
});

test('expanded count stays bounded independently of payload bytes',()=>{
 const make=n=>({...sample(),chats:Array.from({length:n},(_,i)=>({...sample().chats[0],id:'chat-'+i}))});
 assert.equal(CHAT_LIMIT,100);
 assert.equal(validateLibrary(make(CHAT_LIMIT)).chats.length,CHAT_LIMIT);
 assert.throws(()=>validateLibrary(make(CHAT_LIMIT+1)),{status:400});
 const oversized=make(30);oversized.chats.forEach(c=>c.messages=[{role:'assistant',text:'آ'.repeat(12000)}]);
 assert.throws(()=>validateLibrary(oversized),{status:413});
});
