import test from 'node:test';
import assert from 'node:assert/strict';
import {getWeatherIntent,renderWeather} from '../ai/local-weather.mjs';
import {localIntent,collectLocalContext} from '../ai/local-context.mjs';

test('local weather reads natural questions and opt-outs without geolocating explicit cities',()=>{
 const map=[
  ['سلام، هوای همین جا الان چطوره؟','now','all'],
  ['هوای فردا چطوره؟','days','all',1],
  ['فردا بارون میاد ؟','days','rain',1],
  ['امشب چتر ببرم؟','tonight','rain'],
  ['پس‌فردا اینجا برف میاد؟','days','snow',2],
  ['هواشناسی برای هفت روز آینده','days','all'],
  ['تا سه ساعت دیگه اینجا بارش داریم؟','hours','rain'],
  ['اینجا سرعت باد چنده؟','now','wind'],
  ['رطوبت اینجا چند درصده؟','now','humidity'],
  ['شاخص UV الان چنده؟','now','uv'],
  ['هوا فردا ساعت ۹ صبح چطوره؟','at','all',1],
  ['weather here for tomorrow','days','all',1],
  ['will it rain tonight?','tonight','rain'],
  ['آلودگی هوا اینجا چقدره؟','unsupported','airQuality']
 ];
 for(const [q,period,field,offset] of map){
  const res=localIntent(q)?.weatherQuery;
  assert.equal(res?.period,period,q);assert.equal(res?.field,field,q);
  if(offset!==undefined)assert.equal(res?.offset,offset,q);
 }
 assert.equal(getWeatherIntent('پیش‌بینی هوا برای ۷ روز آینده').count,7);
 assert.deepEqual(getWeatherIntent('اینجا دما و رطوبت الان چنده؟').fields,['humidity','temperature']);
 for(const q of ['باران در تهران میاد؟','آب و هوای ونکوور فردا','هوای سنندج فردا چطوره؟','weather for Tokyo tomorrow','weather in Rome','معنی باران چیه؟','موقعیتم رو نگیر، فردا بارون میاد؟','سلام','مدل هواشناسی چطور کار می‌کنه؟','زمان به وقت لندن چنده؟'])assert.equal(localIntent(q),null,q);
});
const now=new Date('2026-12-05T20:20:00Z');
const rows=[
 {validAt:'2026-12-05T20:00Z',temperature:8,humidity:43,wind:4,clouds:10,condition:'clear',uv:0},
 {validAt:'2026-12-05T21:00Z',temperature:5,humidity:58,wind:5,condition:'rain',rainMm:1.2,rainChance:null,periodHours:1},
 {validAt:'2026-12-05T22:00Z',temperature:6,humidity:61,wind:5,condition:'rain',rainMm:0.2,rainChance:70,periodHours:1},
 {validAt:'2026-12-06T05:30Z',temperature:12,humidity:75,wind:8,condition:'snow',rainMm:0.2,periodHours:1},
 {validAt:'2026-12-06T11:00Z',temperature:17,humidity:73,wind:6,condition:'clear'},
 {validAt:'2026-12-07T08:00Z',temperature:23,humidity:77,wind:3,condition:'clear'}
];
const reply=(q,hours=rows,more={})=>renderWeather({weather:{hours},request:getWeatherIntent(q),zone:'Asia/Tehran',zoneFromPosition:true,now,fa:true,...more});
test('hourly and multi-day replies use local dates and label incomplete or uncertain data',()=>{
 assert.match(reply('هوا اینجا چطوره؟'),/۲۳:۳۰.*محلی.*۸°C/u);
 assert.match(reply('فردا اینجا بارون میاد؟'),/فردا:.*۰۰:۳۰.*۱٫۲ میلی‌متر/u);
 assert.doesNotMatch(reply('فردا اینجا بارون میاد؟'),/احتمال.*٪/u);
 assert.match(reply('فردا اینجا برف میاد؟'),/فردا:.*بارش برف.*۰۹:۰۰/u);
 assert.match(reply('پیش‌بینی هوای سه روز آینده رو بگو'),/فردا:.*۵ تا ۱۷°C/u);
 assert.match(reply('پیش‌بینی هوای سه روز آینده رو بگو'),/پس‌فردا:.*۲۳°C/u);
 assert.match(reply('هوا فردا ساعت ۹ صبح چطوره؟'),/۰۹:۰۰.*۱۲°C/u);
 assert.match(reply('فردا شاخص UV چنده؟'),/داده.*در دسترس نیست/u);
 assert.match(reply('امشب چتر ببرم؟'),/امشب:.*بارش/u);
 assert.match(reply('رطوبت اینجا چنده؟',[rows[0]],{zone:'UTC',zoneFromPosition:false}),/به وقت دستگاه.*۴۳/u);
});
test('unsupported forecasts never ask for or send location',async()=>{
 for(const q of ['آلودگی هوا اینجا چقدره؟','هوای اینجا برای ۲۰ روز آینده']){
  const intent=localIntent(q);assert.ok(intent?.weather);
  const fn=()=>assert.fail('unsupported query should not access location');
  const result=await collectLocalContext({intent,mode:'always',consent:fn,geolocation:{getCurrentPosition:fn},fetchWeather:fn,deviceZone:'UTC'});
  assert.equal(result.weather,null);
 }
});

test('weather distinguishes browser rejection, app opt-out, timeout and upstream errors',async()=>{
 const intent=localIntent('هوای اینجا چطوره؟');
 const options={intent,mode:'always',deviceZone:'UTC',lookupZone:async()=> 'Asia/Tehran'};
 const forbidden=()=>assert.fail('when device location is unavailable, the weather server must not be called');
 for(const [code,status,match] of [
  [1,'browser-blocked',/مرورگر اجازه/],
  [2,'position-unavailable',/موقعیت دستگاه در دسترس نبود/],
  [3,'position-timeout',/به‌موقع/]
 ]){
  const result=await collectLocalContext({...options,geolocation:{getCurrentPosition(_,fail){fail({code});}},fetchWeather:forbidden});
  assert.equal(result.weatherStatus,status);
  assert.match(renderWeather({weather:result.weather,status,fa:true}),match);
 }
 const off=await collectLocalContext({...options,mode:'off',geolocation:{getCurrentPosition:forbidden},fetchWeather:forbidden});
 assert.equal(off.weatherStatus,'app-off');
 const no=await collectLocalContext({...options,mode:'ask',consent:async()=> 'decline',geolocation:{getCurrentPosition:forbidden},fetchWeather:forbidden});
 assert.equal(no.weatherStatus,'app-declined');
 const service=await collectLocalContext({...options,geolocation:{getCurrentPosition(ok){ok({coords:{latitude:35.7,longitude:51.4}});}},fetchWeather:async()=>{throw Error('network');}});
 assert.equal(service.weatherStatus,'forecast-unavailable');
 assert.match(renderWeather({weather:service.weather,status:service.weatherStatus,fa:true}),/سرویس هواشناسی/);
});

test('structured weather cards carry separate headline, metrics and evidence, without quoted html',()=>{
 const make=(q,hours=rows,more={})=>renderWeather({weather:{hours},request:getWeatherIntent(q),cityLabel:'تهران',zone:'Asia/Tehran',zoneFromPosition:true,now,fa:true,asCard:true,...more});
 const forecast=make('هوای فردا چطوره؟');
 assert.equal(forecast.place,'تهران');
 assert.equal(forecast.panels[0].label,'فردا');
 assert.deepEqual(forecast.panels[0].primary,{key:'temperature',name:'بازهٔ دمای هوا',value:'۵ تا ۱۷',unit:'درجهٔ سانتی‌گراد'});
 assert.equal(forecast.panels[0].metrics.find(m=>m.key==='humidity').value,'۷۵');
 assert.match(forecast.panels[0].signals[0].detail,/۰۰:۳۰ تا ۰۱:۳۰/);
 assert.doesNotMatch(forecast.panels[0].signals[0].detail,/احتمال/);
 const rain=make('فردا اینجا بارون میاد؟');
 assert.equal(rain.panels[0].primary,null);
 assert.equal(rain.panels[0].signals[0].summary,'باران پیش‌بینی می‌شود');
 assert.equal(make('آلودگی هوا اینجا چقدره؟'),null);
 assert.equal(make('هوای فردا چطوره؟',[]),null);
});
