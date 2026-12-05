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
 if(!s||s.length>240||/[\r\n`]/u.test(s)||ignored.test(s)||explicitOtherPlace.test(s))return null;
 const time=/(?:ساعت\s*(?:الان\s*)?(?:چنده|چند(?:ه| است)?|فعلی|محلی)|الان\s+چه\s+ساعتی|چه ساعتیه|ساعت\s+(?:اینجا|محلی)\s*(?:چنده|چند(?:ه| است)?|الان)|تاریخ\s*(?:امروز|الان)|\bwhat(?:['’]s| is) the (?:local |current )?time(?:\s+(?:now|here))?(?:\?|\.|$)|\b(?:current time here|local time here)\b)/iu.test(s);
 const weather=!/(?:فردا|پس[‌ ]فردا|هفته[‌ ](?:ی\s+)?(?:آینده|بعد)|\b(?:tomorrow|next week)\b)/iu.test(s)&&/(?:هوا(?:ی?\s+اینجا)?\s*(?:چطوره|چگونه است|چنده|امروز|الان)|آب\s*و\s*هوا(?:ی|یِ)?\s*(?:اینجا|من|الان|امروز)(?![\p{L}])|دمای\s*(?:اینجا|الان)|اینجا\s*(?:هوا\s*چطوره|چند درجه(?:ست| است)?)|\b(?:weather|temperature|forecast)\s+(?:here|near me|at my location|outside)\b|\bhow(?:['’]s| is) the weather(?:\?|\.|$))/iu.test(s);
 const area=/(?:موقعیت\s*(?:من|فعلی|کنونی)|(?:الان\s+)?کجا هستم|من کجام|منطقه[‌ ]?(?:ی|ٔ)?\s*زمانی\s*(?:من|اینجا)|\bwhere am i\b|\bmy (?:current )?(?:location|time zone)\b)/iu.test(s);
 return time||weather||area?{time,weather,area}:null;
}
function validCoordinates({latitude,longitude}={}){
 return Number.isFinite(latitude)&&Number.isFinite(longitude)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180;
}
export function coarsenCoordinates(coords){
 if(!validCoordinates(coords))return null;
 return {lat:Number(coords.latitude.toFixed(1)),lon:Number(coords.longitude.toFixed(1))};
}
export function locateOnce({geolocation,signal}={}){
 if(!geolocation?.getCurrentPosition)return Promise.resolve(null);
 return new Promise(resolve=>{
  let done=false;
  const finish=value=>{if(done)return;done=true;signal?.removeEventListener('abort',cancel);resolve(value);};
  const cancel=()=>finish(null);
  if(signal?.aborted)return cancel();
  signal?.addEventListener('abort',cancel,{once:true});
  try{geolocation.getCurrentPosition(({coords})=>finish(validCoordinates(coords)?coords:null),cancel,
   {enableHighAccuracy:false,maximumAge:0,timeout:8500});}catch{cancel();}
 });
}
export async function collectLocalContext({intent,mode,consent,rememberAlways,geolocation,fetchWeather,lookupZone,deviceZone,signal}){
 signal?.throwIfAborted();
 if(!intent?.time&&!intent?.area&&!intent?.weather)return null;
 const decision=mode==='off'?'decline':mode==='always'?'once':await consent(intent);
 signal?.throwIfAborted();
 if(decision==='always')rememberAlways?.();
 const approved=decision==='once'||decision==='always';
 let coordinates=approved?await locateOnce({geolocation,signal}):null;
 signal?.throwIfAborted();
 let zone=deviceZone||Intl.DateTimeFormat().resolvedOptions().timeZone;
 let zoneFromPosition=false,weather=null;
 try{
  if(coordinates&&(intent.time||intent.area)){
   const z=await lookupZone(coordinates.latitude,coordinates.longitude);
   new Intl.DateTimeFormat('en',{timeZone:z}).format(0);
   zone=z;zoneFromPosition=true;
  }
 }catch{/* The device timezone is deliberately labeled as a fallback. */}
 signal?.throwIfAborted();
 try{
  if(intent.weather&&coordinates)weather=await fetchWeather(coarsenCoordinates(coordinates),signal);
 }catch{/* Never substitute guessed weather. */}
 coordinates=null;
 signal?.throwIfAborted();
 return {zone,zoneFromPosition,weather};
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
    :(fa?'موقعیت در دسترس نبود. می‌تونی اسم شهرت رو بنویسی.':'Location was not available. You can enter your city instead.'));
 }
 if(intent.weather){
  const w=result.weather;
  if(w&&Number.isFinite(w.temperature)&&Number.isFinite(Date.parse(w.validAt))){
   const num=n=>new Intl.NumberFormat(fa?'fa-IR':'en',{maximumFractionDigits:1}).format(n);
   const hours=new Date(w.validAt), valid=new Intl.DateTimeFormat(fa?'fa-IR':'en-GB',{dateStyle:'short',timeStyle:'short',timeZone:'UTC'}).format(hours);
   let msg=fa?`پیش‌بینی نزدیک‌ترین ساعت برای محدودهٔ تقریبی: ${num(w.temperature)} درجهٔ سانتی‌گراد`:`Nearest-hour forecast for your approximate area: ${num(w.temperature)} °C`;
   if(Number.isFinite(w.humidity))msg+=fa?`، رطوبت ${num(w.humidity)}٪`:`, humidity ${num(w.humidity)}%`;
   if(Number.isFinite(w.wind))msg+=fa?`، باد ${num(w.wind)} متر بر ثانیه`:`, wind ${num(w.wind)} m/s`;
   copy.push(`${msg}. ${fa?'زمان اعتبار':'Valid at'}: ${valid} UTC.`);
  }else copy.push(fa?'هواشناسی موقعیتت در دسترس نبود. می‌تونی اسم شهر رو بنویسی؛ دما رو حدس نمی‌زنم.':'No local forecast is available. You can enter a city instead; I won’t guess the weather.');
 }
 return copy.join('\n\n');
}
