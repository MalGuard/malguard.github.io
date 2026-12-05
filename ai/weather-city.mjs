import {cities} from './weather-cities-data.mjs';
import {getWeatherIntent} from './local-weather.mjs?v=6';

const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[يى]/gu,'ی').replace(/ك/gu,'ک')
 .toLowerCase().replace(/[^\p{L}\p{N}\s:]+/gu,' ').replace(/\s+/gu,' ').trim();
const byName=new Map();
for(const [id,fa,en,lat,lon,zone,aliases] of cities){
 const city=Object.freeze({id,fa,en,lat,lon,zone});
 for(const alias of [fa,en,...aliases])byName.set(normalize(alias),city);
}
const names=[...byName.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b));
const protectedContext=/(?:ترجمه|نقل قول|معنی|چیست|شعر|داستان|بنویس|دیروز|پارسال|\b(?:quote|translate|meaning|story|poem|historical|yesterday)\b)/u;
const notWeather=/(?:تاریخچه|مکان دیدنی|جاذبه|جمعیت|پایتخت|پایتختی|چقدر راه|چند کیلومتر|هتل|پرواز|سفر|درباره|\b(?:history|capital|population|hotel|flight|travel|distance|places to visit|landmarks|time zone)\b)/u;
const nextPeriod=/^(?:امروز|امشب|الان|فردا|پس فردا|هفته(?: ی)? (?:بعد|آینده)|(?:[۰-۹0-9]{1,2}|چند|دو|سه|چهار|پنج|شش|هفت) روز آینده|now|today|tonight|tomorrow|day after tomorrow|next week)(?:\s+(?:چی(?:ه)?|چطور(?:ه)?|چگونه است|چه خبر|what about|then))?$/u;
const casual=/^(?:سلام|درود|خداحافظ|خوبی|چطوری|آره|اره|بله|نه|باشه|خب|اوکی|مرسی|ممنون|چرا|چطور|چی|ادامه|hi|hello|yes|no|ok|thanks|why|continue)(?:\s|$)/u;

function cityQuery(text){
 for(const alias of names){
  const at=(' '+text+' ').indexOf(' '+alias+' ');
  if(at<0)continue;
  const before=text.slice(0,at).trimEnd().replace(/(?:^|\s)(?:در|توی|برای|in|for|at)$/u,'').trim();
  const after=text.slice(at+alias.length).trim();
  const rest=[before,after].filter(Boolean).join(' ').replace(/(?:^|\s)(فردای|امروزی)(?=\s|$)/gu,(_,word)=>' '+word.slice(0,-1)).trim();
  // The explicitly named city is already known, so ask the temporal/metric parser
  // to treat the remaining words as a weather question without consulting GPS.
  const weatherQuery=getWeatherIntent(rest+' اینجا');
  if(weatherQuery)return {city:byName.get(alias),weatherQuery};
 }
 return null;
}

export function resolveWeatherCityTurn(message,previous){
 if(typeof message!=='string'||message.length>240||/[\r\n`]/u.test(message))return null;
 const text=normalize(message);
 if(!text||protectedContext.test(text)||notWeather.test(text))return null;
 const direct=cityQuery(text);
 if(direct)return direct;
 if(!previous?.weatherQuery)return null;
 const key=text.replace(/^(?:شهر|city of)\s+/u,'').replace(/\s+(?:است|هست|ایران|iran)$/u,'').trim();
 if(byName.has(key))return {city:byName.get(key),weatherQuery:previous.weatherQuery};
 if(previous.city&&nextPeriod.test(text)){
  const weatherQuery=getWeatherIntent('پیش بینی هوا '+text);
  if(weatherQuery)return {city:previous.city,weatherQuery:{...weatherQuery,field:previous.weatherQuery.field,...(previous.weatherQuery.fields?{fields:previous.weatherQuery.fields}:{})}};
 }
 // A plain city-shaped response after a location problem belongs here, not in generic Chat.
 if(previous.needsCity&&!casual.test(text)&&!/\d|[؟?]|\b(?:what|why|how|where|when)\b|(?:چند|کجاست|چطوره|فردا|امروز|امشب|پیش بینی)/u.test(message)
  &&/^[\p{L}]{2,24}(?: [\p{L}]{2,24}){0,2}$/u.test(key))return {cityMissing:true,weatherQuery:previous.weatherQuery};
 return null;
}
