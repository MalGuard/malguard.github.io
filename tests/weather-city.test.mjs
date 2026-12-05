import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveWeatherCityTurn as next} from '../ai/weather-city.mjs';
import {localIntent,collectLocalContext,locationReply} from '../ai/local-context.mjs';

const question='هوای فردا چطوره';
const weatherQuery=localIntent(question).weatherQuery;
const previous={weatherQuery,needsCity:true};
test('replying فقط تهران keeps the prior tomorrow forecast; a bare city in a new chat is not weather',()=>{
 const turn=next('تهران',previous);
 assert.equal(turn.city.id,112931);assert.equal(turn.city.zone,'Asia/Tehran');
 assert.deepEqual(turn.weatherQuery,weatherQuery);assert.equal(turn.weatherQuery.offset,1);
 assert.equal(next('تهران'),null);
 for(const msg of ['سلام','باشه','چرا؟','درباره تهران توضیح بده','پایتخت ایران کجاست؟'])assert.equal(next(msg,previous),null,msg);
 assert.equal(next('یک شهر نامشناس',previous)?.cityMissing,true);
});
test('explicit city weather works with natural phrasing, localized names, and a requested hour',()=>{
 for(const q of ['هوای تهران فردا چطوره','هوای فردای تهران چطوره؟','هوا تهران چطوهر فردا؟','weather in Tehran tomorrow']){
  const turn=next(q);assert.ok(turn,q);assert.equal(turn.city.id,112931);assert.equal(turn.weatherQuery.offset,1);
 }
 const hour=next('هوای تهران فردا ساعت ۹:۳۰ چطوره؟');
 assert.equal(hour.weatherQuery.period,'at');assert.equal(hour.weatherQuery.minute,570);
 const berlin=next('weather in Berlin tomorrow');assert.equal(berlin.city.zone,'Europe/Berlin');
 assert.equal(next('هواشناسی اصفهان').city.fa,'اصفهان');
 assert.equal(next('دمای تهران الان چند درجه است').weatherQuery.field,'temperature');
 const reply=next('پس‌فردا چی؟',{city:berlin.city,weatherQuery:{field:'rain',period:'days',offset:1,count:1}});
 assert.equal(reply.city.zone,'Europe/Berlin');assert.equal(reply.weatherQuery.field,'rain');assert.equal(reply.weatherQuery.offset,2);
});
test('a typed city works when device location is off, without asking for the location or sending the chat',async()=>{
 const intent={weather:true,...next('تهران',previous)};
 const calls=[];
 const result=await collectLocalContext({intent,mode:'off',geolocation:{getCurrentPosition:()=>assert.fail('never request device location')},
  consent:()=>assert.fail('city forecast does not require device-location permission'),
  lookupZone:()=>assert.fail('known city time zone'),
  fetchWeather:async grid=>{calls.push(grid);return {hours:[
   {validAt:'2026-12-05T21:00Z',temperature:6,condition:'rain',rainMm:1.2,periodHours:1},
   {validAt:'2026-12-06T09:00Z',temperature:15,condition:'cloudy'}
  ]};}});
 assert.deepEqual(calls,[{lat:35.7,lon:51.4}]);
 const reply=locationReply({intent,result,locale:'fa',now:new Date('2026-12-05T20:20Z')});
 assert.match(reply,/محدودهٔ تهران/);assert.match(reply,/فردا:.*۶ تا ۱۵°C/);
 const error=locationReply({intent,result:{...result,weather:null},locale:'fa',now:new Date('2026-12-05T20:20Z')});
 assert.match(error,/سرویس هواشناسی برای تهران جواب نداد/);
});
