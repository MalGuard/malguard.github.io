import {getWeatherIntent,positionHelp,renderWeather} from './local-weather.mjs?v=6';
export {positionHelp};
export const locationModeKey='malguard-local-context-v2';
const modes=new Set(['ask','always','off']);
export function readLocationMode(storage){
 try{const mode=storage.getItem(locationModeKey);return modes.has(mode)?mode:storage.getItem('malguard-local-context-v1')==='off'?'off':'ask';}catch{return 'ask';}
}
export function saveLocationMode(storage,mode){
 if(!modes.has(mode))return false;
 try{storage.setItem(locationModeKey,mode);return true;}catch{return false;}
}
const ignored=/(?:ترجمه کن|ترجمهٔ|معنی|مثال|نقل قول|کد بنویس|بدون (?:موقعیت|لوکیشن|جی.?پی.?اس)|از\s+(?:موقعیت|لوکیشن|مکان)(?:م|ت|\s+من)?\s*(?:استفاده نکن|استفاده نشه)|(?:موقعیت|لوکیشن|مکان)(?:م|ت|\s+من)?\s*(?:رو|را)?\s*(?:نگیر|چک نکن|نفرست))|\b(?:translate|translation|rephrase|quote|write (?:a|the) (?:program|poem)|without (?:my )?location|(?:do not|don['’]t|never) (?:use|access|share) (?:my )?location)\b/iu;
const explicitOtherPlace=/(?:آب\s*و\s*هوا(?:ی|یِ)\s+(?!اینجا|اینجام|محل|من(?![\p{L}])|کنونی|فعلی|امروز|الان)\S|(?:ساعت|زمان)[^؟?]{0,40}?(?:\s+به\s+وقت|\s+(?:در|توی))\s+(?!اینجا|محل|من(?![\p{L}]))\S|(?:هوا|آب\s*و\s*هوا)[^؟?]{0,35}?\s+(?:در|توی)\s+(?!اینجا|محل)\S|\b(?:weather|time|forecast)\s+(?:in|for)\s+(?!(?:my|this|here|the current)\b)\w)/iu;
export function localIntent(value){
 if(typeof value!=='string')return null;
 const s=value.normalize('NFKC').trim();
 if(!s||s.length>240||/[\r\n`]/u.test(s)||ignored.test(s))return null;
 const named=explicitOtherPlace.test(s);
 const time=!named&&/(?:ساعت\s*(?:الان\s*)?(?:چنده|چند(?:ه| است)?|فعلی|محلی)|الان\s+چه\s+ساعتی|چه ساعتیه|ساعت\s+(?:اینجا|محلی)\s*(?:چنده|چند(?:ه| است)?|الان)|تاریخ\s*(?:امروز|الان)|\bwhat(?:['’]s| is) the (?:local |current )?time(?:\s+(?:now|here))?(?:\?|\.|$)|\b(?:current time here|local time here)\b)/iu.test(s);
 const weatherQuery=getWeatherIntent(s),weather=!!weatherQuery;
 const area=!named&&/(?:موقعیت\s*(?:من|فعلی|کنونی)|(?:الان\s+)?کجا هستم|من کجام|منطقه[‌ ]?(?:ی|ٔ)?\s*زمانی\s*(?:من|اینجا)|\bwhere am i\b|\bmy (?:current )?(?:location|time zone)\b)/iu.test(s);
 return time||weather||area?{time,weather,area,...(weather?{weatherQuery}:{})}:null;
}
function validCoordinates({latitude,longitude}={}){
 return Number.isFinite(latitude)&&Number.isFinite(longitude)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180;
}
export function coarsenCoordinates(coords){
 if(!validCoordinates(coords))return null;
 return {lat:Number(coords.latitude.toFixed(1)),lon:Number(coords.longitude.toFixed(1))};
}
export function locateOnce({geolocation,signal,onFailure}={}){
 if(!geolocation?.getCurrentPosition){onFailure?.('position-unavailable');return Promise.resolve(null);}
 return new Promise(resolve=>{
  let done=false;
  const finish=value=>{if(done)return;done=true;signal?.removeEventListener('abort',cancel);resolve(value);};
  const cancel=()=>finish(null);
  if(signal?.aborted)return cancel();
  signal?.addEventListener('abort',cancel,{once:true});
  const fail=error=>{
   if(done)return;
   onFailure?.(error?.code===1||error?.name==='SecurityError'?'browser-blocked':error?.code===3?'position-timeout':'position-unavailable');
   cancel();
  };
  try{geolocation.getCurrentPosition(({coords})=>validCoordinates(coords)?finish(coords):fail(),fail,
   {enableHighAccuracy:false,maximumAge:0,timeout:8500});}catch(error){fail(error);}
 });
}
export async function collectLocalContext({intent,mode,consent,rememberAlways,forgetAlways,geolocation,fetchWeather,lookupZone,deviceZone,signal}){
 signal?.throwIfAborted();
 if(!intent?.time&&!intent?.area&&!intent?.weather)return null;
 if(intent.weather&&intent.city){
  const city=intent.city;
  if(intent.weatherQuery?.period==='unsupported')return {city,zone:city.zone,zoneFromPosition:true,weather:null};
  // This is a public city center chosen in the question, not device coordinates.
  let weather=null;
  try{weather=await fetchWeather({lat:city.lat,lon:city.lon},signal);}catch{/* No fabricated fallback. */}
  signal?.throwIfAborted();
  return {city,zone:city.zone,zoneFromPosition:true,weather};
 }
 const wantsWeather=intent.weather&&intent.weatherQuery?.period!=='unsupported';
 const needsPosition=!!(wantsWeather||intent.time||intent.area);
 let locationStatus=mode==='off'?'app-off':'app-declined',pending;
 const beginPosition=()=>pending??=locateOnce({geolocation,signal,onFailure:reason=>{locationStatus=reason;}});
 const decision=!needsPosition||mode==='off'?'decline':mode==='always'?'once':await consent(intent,beginPosition);
 signal?.throwIfAborted();
 const approved=decision==='once'||decision==='always';
 let coordinates=approved?await beginPosition():null;
 signal?.throwIfAborted();
 if(coordinates){
  locationStatus=undefined;
  if(decision==='always')rememberAlways?.();
 }else if(mode==='always'&&locationStatus==='browser-blocked'){
  // Keep the OS/browser block, but no longer hide the app's per-message question.
  forgetAlways?.();
 }
 let weatherStatus=wantsWeather?locationStatus:undefined;
 let zone=deviceZone||Intl.DateTimeFormat().resolvedOptions().timeZone;
 let zoneFromPosition=false,weather=null;
 try{
  if(coordinates&&(intent.time||intent.area||wantsWeather)){
   const z=await lookupZone(coordinates.latitude,coordinates.longitude);
   new Intl.DateTimeFormat('en',{timeZone:z}).format(0);
   zone=z;zoneFromPosition=true;
  }
 }catch{/* The device timezone is deliberately labeled as a fallback. */}
 signal?.throwIfAborted();
 try{
  if(wantsWeather&&coordinates){
   weatherStatus='forecast-unavailable';
   weather=await fetchWeather(coarsenCoordinates(coordinates),signal);
   if(weather)weatherStatus=undefined;
  }
 }catch{/* Never substitute guessed weather. */}
 coordinates=null;
 signal?.throwIfAborted();
 return {zone,zoneFromPosition,weather,...(weatherStatus?{weatherStatus}:{}),...(intent.area&&locationStatus?{locationStatus}:{})};
}
export function locationReply({intent,result,locale='en',now=new Date()}){
 const fa=locale==='fa',copy=[];
 if(intent.time){
  const time=new Intl.DateTimeFormat(fa?'fa-IR':'en-GB',{timeZone:result.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  const date=new Intl.DateTimeFormat(fa?'fa-IR':'en-GB',{timeZone:result.zone,dateStyle:'long'}).format(now);
  copy.push(fa?`ساعت ${time}، ${date} (${result.zone}). ${result.zoneFromPosition?'بر اساس منطقهٔ زمانیِ موقعیت.':'بر اساس ساعت و منطقهٔ زمانیِ دستگاه.'}`
   :`It is ${time}, ${date} (${result.zone}), using ${result.zoneFromPosition?'the location’s':'your device’s'} time zone and the device clock.`);
 }
 if(intent.area){
  copy.push(result.zoneFromPosition?(fa?`منطقهٔ زمانیِ موقعیتت: ${result.zone}. این نام، شهر یا نشانی دقیق را مشخص نمی‌کند.`:`Your location’s time zone is ${result.zone}. It does not identify an exact city or address.`)
    :positionHelp(result.locationStatus,fa));
 }
 if(intent.weather)copy.push(renderWeather({weather:result.weather,cityLabel:result.city?.[fa?'fa':'en'],status:result.weatherStatus,request:intent.weatherQuery,zone:result.zone,zoneFromPosition:result.zoneFromPosition,now,fa}));
 return copy.join('\n\n');
}
