import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coarsenCoordinates,collectLocalContext,localIntent,locationReply,locationModeKey,readLocationMode,saveLocationMode,locateOnce} from '../ai/local-context.mjs';
import tzlookup from '../ai/vendor/tz-lookup-6.1.25.mjs';
import route from '../api/local-weather.js';

const sample={latitude:35.689214,longitude:51.389017,accuracy:75};
const location={getCurrentPosition(ok,_,options){
 assert.equal(options.enableHighAccuracy,false);
 assert.equal(options.maximumAge,0);
 ok({coords:sample});
}};
const run=(opts={})=>collectLocalContext({intent:{time:true,area:true,weather:false},mode:'ask',consent:async()=>'once',geolocation:location,
 lookupZone:tzlookup,deviceZone:'UTC',fetchWeather:()=>assert.fail('clock must not request weather'),...opts});
test('local requests are narrowly routed and greeting alone, quotes and explicit other cities do not trigger it',()=>{
 assert.deepEqual(localIntent('سلام میشه ببینی ساعت چنده الان'),{time:true,area:false,weather:false});
 assert.equal(localIntent('هوا اینجا چطوره')?.weather,true);
 assert.equal(localIntent('آب و هوای اینجا الان')?.weather,true);
 assert.equal(localIntent('آب و هوای من الان')?.weather,true);
 assert.equal(localIntent('من کجام؟')?.area,true);
 for(const q of ['سلام','Translate “what is the time?”','ساعت چند به وقت تهران','آب و هوای برلین چطوره','What is the time in Oslo?','weather in Rome','بدون موقعیت ساعت چنده','موقعیتم رو نگیر، ساعت چنده؟','What is the time? Don’t use my location.'])assert.equal(localIntent(q),null,q);
});
test('Persian weather-question typos are understood without broadening location access',()=>{
 for(const q of ['هوا چطوهر','هواچطوهر؟','سلام، هوا چطورره؟','لطفاً هوا چطوهر فردا؟']){
  assert.equal(localIntent(q)?.weather,true,q);
 }
 assert.equal(localIntent('هوا چطوهر فردا')?.weatherQuery.offset,1);
 for(const q of ['هوا چطوهر رو مثال بزن','ترجمه کن: هوا چطوهر','بدون لوکیشن هوا چطوهر','هوا چطوهر در تهران','چطوهر؟','هوا چطوهر در داستان','هوا چطور کار می کنه']){
  assert.equal(localIntent(q),null,q);
 }
});
test('a clock lookup uses the coordinates only on-device and discloses the device fallback',async()=>{
 const result=await run();
 assert.equal(result.zone,'Asia/Tehran');assert.equal(result.zoneFromPosition,true);
 const no=await run({consent:async()=>'decline',geolocation:{getCurrentPosition:()=>assert.fail('denied lookup')}});
 assert.deepEqual(no,{zone:'UTC',zoneFromPosition:false,weather:null,locationStatus:'app-declined'});
 const msg=locationReply({intent:{time:true,area:false,weather:false},result,locale:'fa',now:new Date('2026-12-05T12:00Z')});
 assert.match(msg,/۱۵:۳۰/);assert.doesNotMatch(msg,/35\.68|51\.38/u);
});
test('always applies to explicit weather questions without an extra prompt, and shares only rounded position',async()=>{
 const events=[];
 const result=await run({intent:{weather:true},mode:'always',consent:()=>assert.fail('an always grant must not reprompt'),fetchWeather:async grid=>{
  events.push('request');assert.deepEqual(grid,{lat:35.7,lon:51.4});return {temperature:12,humidity:43,wind:2,validAt:'2026-12-05T12:00Z'};
 }});
 assert.deepEqual(events,['request']);
 assert.match(locationReply({intent:{weather:true},result,locale:'fa',now:new Date('2026-12-05T12:00Z')}),/۱۲°C/);
 assert.equal(coarsenCoordinates({latitude:92,longitude:1}),null);
});
test('one-time consent is per message; always persists only the setting and can be revoked',async()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 data.set('malguard-local-context-v1','allow'); // old grant lacked weather disclosure
 assert.equal(readLocationMode(storage),'ask');
 let prompts=0,positions=0;
 const ask=decision=>run({mode:readLocationMode(storage),consent:async()=>{prompts++;return decision;},
  rememberAlways:()=>saveLocationMode(storage,'always'),
  geolocation:{getCurrentPosition(ok){positions++;ok({coords:sample});}}});
 await ask('once');
 assert.deepEqual([prompts,positions,readLocationMode(storage)],[1,1,'ask']);
 await ask('decline');
 assert.deepEqual([prompts,positions],[2,1]);
 await ask('always');
 await ask('decline'); // ignored when always is set
 assert.deepEqual([prompts,positions,data.get(locationModeKey)],[3,3,'always']);
 assert.deepEqual([...data.values()],['allow','always']);
 saveLocationMode(storage,'off');
 await ask('always');
 assert.deepEqual([prompts,positions],[3,3]);
});
test('unrelated messages and an aborted consent cannot read location or save a grant',async()=>{
 assert.equal(await run({intent:{},mode:'always',geolocation:{getCurrentPosition:()=>assert.fail('unrelated')}}),null);
 const controller=new AbortController();
 await assert.rejects(run({consent:async()=>{controller.abort();return 'always';},signal:controller.signal,
  rememberAlways:()=>assert.fail('aborted persistence'),geolocation:{getCurrentPosition:()=>assert.fail('aborted location')}}),{name:'AbortError'});
});
test('revoking access during lookup stops weather disclosure',async()=>{
 const controller=new AbortController();
 await assert.rejects(run({intent:{time:true,weather:true},signal:controller.signal,lookupZone:async()=>{controller.abort();return 'UTC';},
  fetchWeather:()=>assert.fail('revoked disclosure')}),{name:'AbortError'});
});
test('permission dialog displays a separate action for once, always, and deny',()=>{
 const html=readFileSync(new URL('../ai/index.html',import.meta.url),'utf8');
 for(const [id,value] of [['allow','once'],['always','always'],['decline','decline']])assert.match(html,new RegExp('id="location-'+id+'"[^>]*value="'+value+'"'));
});
test('off never prompts, locates, or fetches, and unavailable weather is not guessed',async()=>{
 const result=await run({intent:{time:true,weather:true},mode:'off',consent:()=>assert.fail('off prompt'),geolocation:{getCurrentPosition:()=>assert.fail('off location')}});
 assert.equal(result.weather,null);assert.equal(result.zone,'UTC');
 assert.match(locationReply({intent:{weather:true},result,locale:'fa'}),/حدس نمی‌زنم/);
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.equal(readLocationMode(storage),'ask');
 assert.equal(saveLocationMode(storage,'off'),true);
 assert.equal(readLocationMode(storage),'off');
 assert.equal(saveLocationMode(storage,'background'),false);
});
test('a late geolocation callback is ignored after Stop',async()=>{
 const a=new AbortController();let callback;
 const p=locateOnce({geolocation:{getCurrentPosition(ok){callback=ok;}},signal:a.signal});
 a.abort();assert.equal(await p,null);callback({coords:sample});
});
test('weather rejects exact coordinates and other browser origins; only valid coarse forecasts are returned and cached',async()=>{
 let count=0;
 const t=Date.parse('2026-12-05T12:25Z');
 const handler=route.createHandler(async(url,options)=>{
  count++;assert.equal(url.hostname,'api.met.no');
  assert.equal(url.searchParams.get('lat'),'35.7');assert.equal(url.searchParams.get('lon'),'51.4');
  assert.match(options.headers['User-Agent'],/^MalGuardWeather/);
  return new Response(JSON.stringify({properties:{timeseries:[{time:'2026-12-05T12:00Z',data:{instant:{details:{air_temperature:12,wind_speed:3,relative_humidity:40}}}}]}}));
 },()=>t);
 async function send(body,origin='https://malguard.site'){
  let status,payload;const res={setHeader(){},status(v){status=v;return this;},json(v){payload=v;}};
  await handler({method:'POST',headers:{host:'malguard.site',origin,'content-type':'application/json'},body},res);
  return {status,payload};
 }
 assert.equal((await send({lat:35.6892,lon:51.4})).status,400);
 assert.equal((await send({lat:35.7,lon:51.4},'https://example.net')).status,403);
 assert.equal(count,0);
 const packet=await send({lat:35.7,lon:51.4});
 assert.equal(packet.status,200);
 assert.equal(packet.payload.temperature,12);assert.equal(packet.payload.humidity,40);assert.equal(packet.payload.wind,3);
 assert.equal(packet.payload.validAt,'2026-12-05T12:00:00.000Z');assert.equal(packet.payload.hours.length,1);
 assert.equal(packet.payload.hours[0].rainChance,null);
 assert.equal(packet.payload.latitude,undefined);
 await send({lat:35.7,lon:51.4});assert.equal(count,1);
});
test('browser geolocation is allowed only in MalGuard AI and not used by its theme',()=>{
 const cfg=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
 const headers=cfg.headers.filter(row=>row.headers.some(h=>h.key==='Permissions-Policy'));
 assert.equal(headers.length,2);
 for(const row of headers){
  const reg=row.source==='\/ai\/(.*)'?new RegExp('^'+row.source+'$'):new RegExp('^'+row.source.replace(':path','')+'$');
  const enabled=row.headers.some(h=>h.key==='Permissions-Policy'&&h.value.includes('geolocation=(self)'));
  assert.equal(reg.test('/ai/'),enabled);assert.equal(reg.test('/code-preview/'),!enabled);assert.equal(reg.test('/'),!enabled);
 }
 const theme=readFileSync(new URL('../assets/precision/mg-theme.js',import.meta.url),'utf8');
 assert.match(theme,/function requestLocation\(\)\{\s*if\([^\n]*location\.pathname/u);
});

test('always is not remembered if the browser blocks it; an obsolete always grant resets to Ask',async()=>{
 const geo={getCurrentPosition(_,fail){fail({code:1});}};
 let saved=0,forgotten=0,requests=0;
 const props={geolocation:geo,rememberAlways:()=>saved++,forgetAlways:()=>forgotten++,fetchWeather:()=>assert.fail('never send location when blocked')};
 const first=await run({...props,consent:async(_,begin)=>{requests++;await begin();return 'always';}});
 assert.equal(first.locationStatus,'browser-blocked');
 assert.equal(saved,0);assert.equal(requests,1);
 const second=await run({...props,mode:'always',consent:()=>assert.fail('already allowed in app')});
 assert.equal(second.locationStatus,'browser-blocked');assert.equal(forgotten,1);
 assert.match(locationReply({intent:{area:true},result:second,locale:'fa'}),/مرورگر اجازه/);
 const retry=await run({...props,consent:async()=>{requests++;return 'decline';}});
 assert.equal(retry.locationStatus,'app-declined');assert.equal(requests,2);
});
test('taking coordinates inside the approval action still calls the browser only once',async()=>{
 let invocations=0,remembered=false;
 const answer=await run({geolocation:{getCurrentPosition(ok){invocations++;ok({coords:sample});}},rememberAlways:()=>{remembered=true;},
  consent:async(_,begin)=>{await begin();assert.equal(remembered,false);return 'always';}});
 assert.equal(answer.zone,'Asia/Tehran');assert.equal(invocations,1);assert.equal(remembered,true);
});
