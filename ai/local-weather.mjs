const conditions={
 clear:['صاف','Clear'],fair:['عمدتاً صاف','Mostly clear'],partlycloudy:['نیمه‌ابری','Partly cloudy'],
 cloudy:['ابری','Cloudy'],rain:['بارانی','Rain'],snow:['برفی','Snow'],sleet:['برف و باران','Sleet'],
 thunder:['رعدوبرق','Thunder'],fog:['مه‌آلود','Fog']
};
const digits=s=>s.replace(/[۰-۹٠-٩]/gu,c=>String((c.charCodeAt(0)&15)));
const normalize=s=>digits(s.toLowerCase().replace(/[يى]/gu,'ی').replace(/ك/gu,'ک').replace(/[\u200c\u200d]/gu,' ').replace(/[ًٌٍَُِّْٔ]/gu,'')).replace(/\s+/gu,' ').trim();
const numeral={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,یک:1,دو:2,سه:3,چهار:4,پنج:5,شش:6,هفت:7};
const number=v=>numeral[v]??Number(v);
const local=/(?:اینجا|همین جا|این اطراف|نزدیک من|محل(?:ی| زندگی من)?|موقعیت(?:م| من| فعلی)|\b(?:here|near me|locally|outside|my (?:area|location))\b)/u;
const weatherWords=/(?:آب\s*و\s*هوا|هواشناسی|پیش\s*بینی هوا|هوای |هوا (?:چطور|چند|سرد|گرم|ابری|آفتابی|اینجا|امروز|فردا|امشب|الان)|\bprecipitation\b|یو وی|دما(?:ی|\s)|چند درجه|بار(?:ان|ون|ش)|برف|تگرگ|چتر|رطوبت|وزش باد|سرعت باد|جهت باد|باد میاد|ابری|آفتابی|رعد\s*و?\s*برق|مه[\s‌-]*آلود|فشار هوا|آلودگی هوا|کیفیت هوا|دمای احساسی|فرابنفش|\b(?:weather|forecast|temperature|rain|snow|humidity|wind|umbrella|cloudy|sunny|uv|thunder|fog|aqi|air quality|feels like)\b)/u;
const contextual=/(?:امشب|امروز|الان|فردا|پس\s*فردا|تا\s*(?:چند|\d+)\s*(?:ساعت|روز)|روز\s*(?:آینده|بعد)|هفته\s*(?:ی?\s*)?(?:آینده|بعد)|\b(?:today|tonight|tomorrow|now|next|upcoming|will it|do i need)\b)/u;
const notWeather=/(?:مفهوم|چیست|چیه که|چگونه کار می|چطور کار می|روش محاسبه|تحقیق|داستان|شعر|متن.*بنویس|تعریف|درباره|اقلیم|میانگین سالانه|چرا (?:بار|هوا|برف|باد)|دیروز|پارسال|\b(?:definition|calculate|explain|meaning|story|poem|history|historical|yesterday|last year|what is humidity)\b)/u;
const knownPlace=/(?:تهران|مشهد|اصفهان|شیراز|تبریز|اهواز|کرج|رشت|قم|یزد|کرمان|ارومیه|همدان|برلین|هامبورگ|لندن|پاریس|استانبول|دبی|نیویورک|اسلو|ایران|آلمان|فرانسه|\b(?:tehran|berlin|london|paris|istanbul|dubai|oslo|iran|germany|france|new york)\b)/u;
const namedModifier=/(?:هوای|دمای|هواشناسی)\s+(?!(?:اینجا|همین جا|این اطراف|محل|امروز|امشب|فردا|پس فردا|الان|کنونی|فعلی|من|خونه|خانه|چند|چطور|سرد|گرم|آینده|هفته|این هفته|برای|تا|در|یک|دو|سه|چهار|پنج|شش|هفت)(?:\s|$|[؟?.،]))[\p{L}]/u;
const placePhrase=/(?:\s(?:در|توی)\s+(?!(?:اینجا|همین جا|این اطراف|محل|موقعیت|حال حاضر|روز|هفته|ساعت|بازه|طول|آینده|صد|نظر|حدود|خانه|خونه)(?:\s|$|[؟?.،]))[\p{L}]|\b(?:in|for)\s+(?!(?:my|this|the next|the coming|the current|a few|here|today|tonight|tomorrow|[1-7])\b)[A-Za-z])/u;
// Correct a one-character typo only in the question word directly after an
// explicit weather term. Never fuzzy-match arbitrary words or city names.
function nearWeatherQuestion(word){
 const target='چطوره';
 if(word===target)return true;
 if(word.length===target.length){
  const differences=[];
  for(let i=0;i<word.length;i++)if(word[i]!==target[i])differences.push(i);
  if(differences.length===1)return true;
  const [a,b]=differences;
  return differences.length===2&&b===a+1&&word[a]===target[b]&&word[b]===target[a];
 }
 if(Math.abs(word.length-target.length)!==1)return false;
 const [long,short]=word.length>target.length?[word,target]:[target,word];
 for(let i=0;i<long.length;i++)if(long.slice(0,i)+long.slice(i+1)===short)return true;
 return false;
}
function repairWeatherQuestion(text){
 const prefix=/^(?:(?:سلام|درود|لطفا|لطفاً)[\s،,!]+)*(?:آب\s*و\s*)?هوای?\s*/u;
 const lead=text.match(prefix);
 if(!lead)return text;
 const tail=text.slice(lead[0].length);
 const word=/^(چ[\p{Script=Arabic}]{2,6})(?=$|[\s؟?!.,،])/u.exec(tail)?.[1];
 if(!word||!nearWeatherQuestion(word))return text;
 // A suffix other than a time/place marker could be quoted text, not a local request.
 const ending=tail.slice(word.length).trim();
 if(!/^(?:(?:اینجا|همین جا|این اطراف|الان|امروز|امشب|فردا|پس فردا)(?=$|[؟?!.,،\s])\s*){0,2}[؟?!.,،\s]*$/u.test(ending))return text;
 return 'هوا چطوره'+(ending?' '+ending:'');
}
export function getWeatherIntent(value){
 const s=repairWeatherQuestion(normalize(value));
 if((!weatherWords.test(s)&&!/^هوا[؟?!.\s]*$/u.test(s))||notWeather.test(s)||knownPlace.test(s)||placePhrase.test(s)||namedModifier.test(s)||/(?:شهر دیگه|شهر دیگری|جای دیگه|جای دیگری|\b(?:another|other) (?:city|location|place)\b)/u.test(s))return null;
 const bareLocalAsk=/^(?:(?:سلام|لطفا)\s+)*(?:(?:آب\s*و\s*)?هوا(?:شناسی)?|هوا\s*(?:چطوره|چطور است|چنده)|چند درجه(?:ست| است)?|بار(?:ان|ون) می\s*(?:اد|آید)|برف می\s*(?:اد|آید)|چتر (?:ببرم|بردارم|لازمه)|رطوبت چنده|سرعت باد چنده|شاخص (?:یو وی|uv) چنده|(?:how(?:['’]s| is) the weather|weather|temperature|is it raining|will it rain))[؟?!.\s]*$/u.test(s);
 if(!local.test(s)&&!contextual.test(s)&&!bareLocalAsk)return null;
 const unsupported=/(?:\d+\s*(?:ماه|سال)|ماه (?:بعد|آینده)|\b(?:next month|next year)\b)/u.test(s);
 if(/(?:آلودگی هوا|کیفیت هوا|شاخص آلودگی|\b(?:aqi|air quality|air pollution)\b)/u.test(s))return {field:'airQuality',period:'unsupported'};
 const fields=Object.entries({
  rain:/(?:بار(?:ان|ون|ش)|چتر|\b(?:rain|precipitation|umbrella)\b)/u,
  snow:/(?:برف|\bsnow\b)/u,thunder:/(?:رعد|\bthunder\b)/u,humidity:/(?:رطوبت|\bhumidity\b)/u,
  wind:/(?:باد|\bwind\b)/u,pressure:/(?:فشار هوا|\b(?:air )?pressure\b)/u,uv:/(?:فرابنفش|یو وی|\buv\b)/u,
  clouds:/(?:ابری|آفتابی|\b(?:cloudy|sunny)\b)/u,fog:/(?:مه[\s-]*آلود|\bfog\b)/u,
  apparent:/(?:دمای احساسی|حس میشه|\bfeels like\b)/u,
  temperature:/(?:\btemperature\b|دما(?:ی|\s)|چند درجه|هوا چند)/u
 }).filter(([,re])=>re.test(s)).map(([key])=>key);
 if(fields.includes('apparent')&&!/(?:واقعی|actual)/u.test(s)&&fields.includes('temperature'))fields.splice(fields.indexOf('temperature'),1);
 const field=fields[0]??'all',selected=fields.length>1?{field,fields}:{field};
 const dayAfter=/(?:پس\s*فردا|\bday after tomorrow\b)/u.test(s);
 const tomorrow=/(?:فردا|\btomorrow\b)/u.test(s)&&!dayAfter;
 const today=/(?:امروز|\btoday\b)/u.test(s);
 const tonight=/(?:امشب|\btonight\b)/u.test(s);
 const hours=s.match(/(?:next\s+)?(\d{1,2}|one|two|three|four|five|six|seven|یک|دو|سه|چهار|پنج|شش|هفت|چند)\s*(?:ساعت\s*(?:آینده|بعد|دیگه)|hours?\s*(?:from now|ahead)|hours?\b(?=\s+ahead))/u)||s.match(/\bnext\s+(\d{1,2}|one|two|three|four|five|six|seven)\s+hours?\b/u);
 const days=s.match(/(\d{1,2}|چند|یک|دو|سه|چهار|پنج|شش|هفت)\s*(?:روز\s*(?:آینده|بعد|پیش رو|دیگه))/u)||s.match(/\b(?:next|coming)\s+(\d{1,2}|one|two|three|four|five|six|seven|few)\s+days?\b/u);
 const week=/(?:هفته\s*(?:ی?\s*)?(?:آینده|بعد|پیش رو)|\b(?:next|coming) week\b)/u.test(s);
 const nextHours=/(?:ساعت[\s‌های]*(?:آینده|بعد)|ساعتی|\b(?:hourly|next few hours)\b)/u.test(s)&&!/(?:ساعت چنده|what time is)/u.test(s);
 if(unsupported||Number(days?.[1])>7||Number(hours?.[1])>24)return {...selected,period:'unsupported'};
 const clock=s.match(/(?:ساعت|\bat)\s*(\d{1,2})(?::(\d{2}))?(?:\s*(ظهر|عصر|شب|بعد از ظهر|صبح|بامداد|am|pm))?(?![\d])/u);
 if(clock&&+clock[1]<=23&&+(clock[2]||0)<=59&&(clock[2]||clock[3]||today||tomorrow||dayAfter||tonight)){
  let hour=+clock[1];
  if(hour<=12&&clock[3]){
   if(/^(?:ظهر|عصر|شب|بعد از ظهر|pm)$/u.test(clock[3])&&hour<12)hour+=12;
   if(/^(?:صبح|بامداد|am)$/u.test(clock[3])&&hour===12)hour=0;
  }
  return {...selected,period:'at',offset:dayAfter?2:tomorrow?1:tonight&&hour<6?1:0,minute:hour*60+ +(clock[2]||0)};
 }
 if(hours||nextHours)return {...selected,period:'hours',count:number(hours?.[1])||6};
 if(tonight)return {...selected,period:'tonight'};
 if(days||week)return {...selected,period:'days',offset:0,count:week?7:number(days?.[1])||3};
 if(today&&tomorrow)return {...selected,period:'days',offset:0,count:2};
 if(dayAfter||tomorrow||today)return {...selected,period:'days',offset:dayAfter?2:tomorrow?1:0,count:1};
 if(field==='snow'||field==='rain'||field==='thunder')return {...selected,period:'hours',count:6};
 return {...selected,period:'now'};
}
function dayKey(date,formatter){
 const p=formatter.formatToParts(date);
 return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');
}
function addDays(key,n){return new Date(Date.parse(key+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);}
const validNumber=Number.isFinite;
const condition=(s,fa)=>conditions[s]?.[fa?0:1];
const limit=7;
export function positionHelp(status,fa){
  const copy={
   'app-off': ['موقعیت در تنظیمات مالگارد خاموشه. از «تنظیمات ← دسترسی‌ها» می‌تونی فعالش کنی.', 'Location is off in MalGuard. You can enable it in Settings → Permissions.'],
   'app-declined': ['برای این پیام اجازهٔ موقعیت ندادی.', 'You did not allow location for this message.'],
   'browser-blocked': ['مرورگر اجازهٔ موقعیت رو به مالگارد نداد. اگر می‌خوای از موقعیت دستگاه استفاده کنی، مجوز موقعیت این سایت رو در تنظیمات مرورگر روی «پرسیدن» یا «اجازه» بذار.', 'Your browser blocked location for MalGuard. Set this site’s location permission to Ask or Allow in your browser.'],
   'position-timeout': ['دستگاه به‌موقع موقعیت رو پیدا نکرد.', 'The device didn’t find a location in time.'],
   'position-unavailable': ['موقعیت دستگاه در دسترس نبود.', 'Device location was unavailable.'],
   'forecast-unavailable': ['موقعیت دریافت شد، ولی سرویس هواشناسی برای این محدوده جواب نداد. می‌تونی دوباره امتحان کنی.', 'Location was available, but the weather service did not return a forecast. You can try again.']
  }[status]??['منطقهٔ زمانی از موقعیت در دسترس نبود.','A time zone could not be established from the location.'];
 return copy[fa?0:1];
}
export function renderWeather({weather,status,cityLabel,request={},zone,zoneFromPosition,now,fa,asCard=false}){
 const num=new Intl.NumberFormat(fa?'fa-IR':'en-GB',{maximumFractionDigits:1}).format;
 const timeFormatter=new Intl.DateTimeFormat(fa?'fa-IR':'en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const format=timeFormatter.format;
 const text=(f,e)=>fa?f:e;
 if(asCard&&(!weather||request.period==='unsupported'||request.field==='airQuality'))return null;
 if(request.field==='airQuality')return text('سرویس فعلی هواشناسی شاخص کیفیت هوا نمی‌دهد. برای این سؤال موقعیتت رو نمی‌گیرم.','The forecast provider does not supply air quality, so this question does not request your location.');
 if(request.period==='unsupported')return text('پیش‌بینی محلی را تا ۷ روز پیش‌رو نشان می‌دم. بازهٔ کوتاه‌تری بپرس.','Local forecasts cover up to seven upcoming days. Ask for a shorter period.');
 if(!weather){
  if(cityLabel)return text(`سرویس هواشناسی برای ${cityLabel} جواب نداد. می‌تونی دوباره امتحان کنی؛ پیش‌بینی رو حدس نمی‌زنم.`,`No forecast came back for ${cityLabel}. You can retry; I won’t guess.`);
  return positionHelp(status,fa)+' '+text('اگر نمی‌خوای موقعیت بدی، اسم شهر رو بنویس؛ دما رو حدس نمی‌زنم.','If you prefer not to share location, enter a city. I won’t guess the weather.');
 }
 const dates=new Intl.DateTimeFormat('en-CA',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit'});
 const nowTs=+now,reference=dayKey(nowTs,dates),futureMin=nowTs-30*60000;
 const points=(Array.isArray(weather.hours)?weather.hours:[weather]).slice(0,240)
  .filter(p=>p&&validNumber(p.temperature)&&validNumber(Date.parse(p.validAt)))
  .map(p=>{const ts=Date.parse(p.validAt);return {...p,ts,localDay:dayKey(ts,dates)};}).sort((a,b)=>a.ts-b.ts);
 const mode=request.period??'now',field=request.field??'all',fields=request.fields??[field];
 const areaFa=cityLabel?`محدودهٔ ${cityLabel}`:'محدودهٔ تقریبی';
 const areaEn=cityLabel?`the ${cityLabel} area`:'your approximate area';
 const rangeLabel=zoneFromPosition?text('به وقت محلی','local time'):text('به وقت دستگاه','device time');
 const missing=text('دادهٔ کافی برای این بازه در دسترس نیست.','Not enough forecast data is available for this period.');
 const temp=(rows)=>{const a=rows.map(p=>p.temperature),lo=Math.min(...a),hi=Math.max(...a);return lo===hi?num(lo):text(`${num(lo)} تا ${num(hi)}`,`${num(lo)} to ${num(hi)}`);};
 const metric=(rows,key)=>{const a=rows.map(p=>p[key]).filter(validNumber);return a.length?num(Math.max(...a)):null;};
 const cat=(key)=>key==='rain'?['rain','sleet']:key==='snow'?['snow','sleet']:[key];
 const findPrecipitation=(rows,key)=>rows.find(p=>cat(key).includes(p.condition)||(key==='thunder'&&p.thunder===true));
 function precipitation(rows,key,showMissing){
  const found=findPrecipitation(rows,key);
  const label=key==='rain'?text('بارش باران','rain'):key==='snow'?text('بارش برف','snow'):text('رعدوبرق','thunder');
  if(found){
   const start=format(found.ts),end=validNumber(found.periodHours)?format(found.ts+found.periodHours*3600000):null;
   const until=end?text(` تا ${end}`,`–${end}`):'';
   const amount=key==='rain'&&validNumber(found.rainMm)?text(`، حدود ${num(found.rainMm)} میلی‌متر در همین بازه`,`, about ${num(found.rainMm)} mm in this interval`):'';
   const probability=key==='rain'&&validNumber(found.rainChance)?text(`، احتمال بارش در همین بازه ${num(found.rainChance)}٪`,`, precipitation chance ${num(found.rainChance)}% in this interval`):'';
   return text(`${label} در پیش‌بینی دیده می‌شه (از ${start}${until}${amount}${probability}).`,`Forecast includes ${label} (${start}${until}${amount}${probability}).`);
  }
  if(!showMissing)return null;
  if(!rows.some(p=>condition(p.condition,fa)))return text(`دادهٔ کافی برای تشخیص ${label} ندارم.`,`No reliable ${label} information for this period.`);
  return text(`در داده‌های موجود نشانه‌ای از ${label} نیست.`,`The available forecast shows no ${label} signal.`);
 }
 function describe(rows,summary=false){
  if(!rows.length)return missing;
  if(fields.length===1&&['rain','snow','thunder'].includes(field))return precipitation(rows,field,true);
  const a=[];
  const set=(key,name,value,unit='')=>{if(fields.includes(key)||field==='all'){if(value!==null)a.push(`${name} ${value}${unit}`);else if(fields.includes(key))a.push(text(`دادهٔ ${name} در دسترس نیست`,`${name} unavailable`));}};
  if(field==='all'||fields.includes('temperature'))a.push(text(`${summary?'بازهٔ دمای پیش‌بینی‌شده':'دما'} ${temp(rows)}°C`,`${summary?'Forecast temperature range':'Temperature'} ${temp(rows)} °C`));
  set('humidity',text(summary?'بیشترین رطوبت':'رطوبت',summary?'Peak humidity':'Humidity'),metric(rows,'humidity'),'%');
  set('wind',text(summary?'بیشترین سرعت باد':'سرعت باد',summary?'Peak wind speed':'Wind speed'),metric(rows,'wind'),text(' متر بر ثانیه',' m/s'));
  if(fields.includes('wind')&&validNumber(rows[0].windDir)){
   const dirs=fa?['شمال','شمال‌شرق','شرق','جنوب‌شرق','جنوب','جنوب‌غرب','غرب','شمال‌غرب']:['N','NE','E','SE','S','SW','W','NW'];
   a.push(text('جهت وزش در ابتدای بازه: از ','Wind coming from at the start: ')+dirs[Math.round(rows[0].windDir/45)%8]);
  }
  if(field!=='all'||!summary)set('clouds',text(summary?'بیشترین پوشش ابر':'پوشش ابر',summary?'Peak cloud cover':'Cloud cover'),metric(rows,'clouds'),'%');
  if(fields.includes('pressure'))set('pressure',text(summary?'بیشترین فشار در سطح دریا':'فشار در سطح دریا',summary?'Peak sea-level pressure':'Sea-level pressure'),metric(rows,'pressure'),' hPa');
  if(fields.includes('fog'))set('fog',text(summary?'بیشترین پوشش مه':'پوشش مه',summary?'Peak fog cover':'Fog cover'),metric(rows,'fog'),'%');
  if(fields.includes('uv'))set('uv',text(summary?'بیشترین شاخص UV در آسمان صاف':'شاخص UV در آسمان صاف',summary?'Peak clear-sky UV index':'Clear-sky UV index'),metric(rows,'uv'));
  if(fields.includes('apparent'))set('apparent',text(summary?'بیشترین دمای احساسی':'دمای احساسی',summary?'Peak feels-like temperature':'Feels-like temperature'),metric(rows,'apparent'),' °C');
  if(field!=='all')for(const k of ['rain','snow','thunder'])if(fields.includes(k))a.push(precipitation(rows,k,true));
  if(field==='all'){
   if(!summary){const c=condition(rows[0].condition,fa);if(c)a.push(c);}
   const precip=['rain','snow','thunder'].map(k=>precipitation(rows,k,false)).filter(Boolean);
   if(precip.length)a.push(...precip);
  }
  return a.length?a.join(text('، ','; ')):missing;
 }
 function panel(label,rows,aggregate=true){
  if(!rows.length)return {label,missing};
  const periods=['rain','snow','thunder'];
  const keys=field==='all'?periods:periods.filter(k=>fields.includes(k));
  const signals=keys.map(key=>{
   const point=findPrecipitation(rows,key);
   if(!point)return field==='all'?null:{summary:precipitation(rows,key,true),detail:null,kind:null};
   const summary=key==='rain'?text('باران پیش‌بینی می‌شود','Rain in the forecast'):key==='snow'?text('برف پیش‌بینی می‌شود','Snow in the forecast'):text('رعدوبرق پیش‌بینی می‌شود','Thunder in the forecast');
   const start=format(point.ts),end=validNumber(point.periodHours)?format(point.ts+point.periodHours*3600000):null;
   const details=[end?text(`${start} تا ${end}`,`${start}–${end}`):text(`ساعت ${start}`,`At ${start}`)];
   if(key==='rain'&&validNumber(point.rainMm))details.push(text(`حدود ${num(point.rainMm)} میلی‌متر`,`About ${num(point.rainMm)} mm`));
   if(key==='rain'&&validNumber(point.rainChance))details.push(text(`احتمال ${num(point.rainChance)}٪ در همین بازه`,`${num(point.rainChance)}% in this interval`));
   return {summary,detail:details.join(' · '),kind:key};
  }).filter(Boolean);
  const metrics=[];
  const add=(key,name,unit='',value=metric(rows,key))=>{
   if(value!==null)metrics.push({key,name,value,unit});
   else if(fields.includes(key))metrics.push({key,name,value:text('ناموجود','Unavailable'),unit:''});
  };
  if(field==='all'||fields.includes('temperature'))add('temperature',aggregate?text('بازهٔ دمای هوا','Temperature range'):text('دمای هوا','Air temperature'),text('درجهٔ سانتی‌گراد','°C'),temp(rows));
  if(field==='all'||fields.includes('humidity'))add('humidity',aggregate?text('بیشترین رطوبت','Peak humidity'):text('رطوبت','Humidity'),text('درصد','%'));
  if(field==='all'||fields.includes('wind'))add('wind',aggregate?text('بیشترین سرعت باد','Peak wind'):text('سرعت باد','Wind'),text('متر بر ثانیه','m/s'));
  if(fields.includes('wind')&&validNumber(rows[0].windDir)){
   const dirs=fa?['شمال','شمال‌شرق','شرق','جنوب‌شرق','جنوب','جنوب‌غرب','غرب','شمال‌غرب']:['N','NE','E','SE','S','SW','W','NW'];
   add('direction',text('جهت باد در ابتدای بازه','Wind direction at start'),'',dirs[Math.round(rows[0].windDir/45)%8]);
  }
  if(fields.includes('clouds')||field==='all'&&!aggregate)add('clouds',aggregate?text('بیشترین پوشش ابر','Peak cloud cover'):text('پوشش ابر','Cloud cover'),text('درصد','%'));
  if(fields.includes('pressure'))add('pressure',aggregate?text('بیشترین فشار در سطح دریا','Peak sea-level pressure'):text('فشار در سطح دریا','Sea-level pressure'),'hPa');
  if(fields.includes('fog'))add('fog',aggregate?text('بیشترین پوشش مه','Peak fog cover'):text('پوشش مه','Fog cover'),text('درصد','%'));
  if(fields.includes('uv'))add('uv',aggregate?text('بیشترین UV در آسمان صاف','Peak clear-sky UV'):text('شاخص UV در آسمان صاف','Clear-sky UV index'));
  if(fields.includes('apparent'))add('apparent',aggregate?text('بیشترین دمای احساسی','Peak feels-like temperature'):text('دمای احساسی','Feels-like temperature'),text('درجهٔ سانتی‌گراد','°C'));
  const signalFirst=periods.includes(field);
  return {label,primary:signalFirst?null:metrics.shift()??null,metrics,signals,
   condition:!aggregate?condition(rows[0].condition,fa):null,icon:signals.find(x=>x.kind)?.kind??(!aggregate?rows[0].condition:null),
   missing:!metrics.length&&!signals.length&&(signalFirst||!rows.length)?missing:null};
 }
 function card(panels,hourly=[]){
  if(!asCard||!panels.some(p=>!p.missing))return null;
  return {area:fa?areaFa:areaEn,place:cityLabel??text('هوای اطراف شما','Your local weather'),
   rangeLabel,panels,hourly,fa,caption:text('پیش‌بینی، نه اندازه‌گیری لحظه‌ای','Forecast, not a live reading')};
 }
 if(mode==='at'){
  const key=addDays(reference,request.offset??0),requested=request.minute;
  const minute=ts=>{const [h,m]=digits(format(ts)).split(':').map(Number);return h*60+m;};
  const rows=points.filter(p=>p.ts>=futureMin&&p.localDay===key&&Math.abs(minute(p.ts)-requested)<=180)
   .sort((a,b)=>Math.abs(minute(a.ts)-requested)-Math.abs(minute(b.ts)-requested));
  const p=rows[0];
  if(asCard)return p?card([panel(text(`نزدیک‌ترین پیش‌بینی به ساعت درخواستی: ${format(p.ts)}`,`Nearest forecast: ${format(p.ts)}`),[p],false)]):null;
  return p?text(`پیش‌بینیِ نزدیک به ساعت درخواستی، ${format(p.ts)} (${rangeLabel}) برای ${areaFa}: ${describe([p])}`,`Nearest forecast to the requested time: ${format(p.ts)} (${rangeLabel}) for ${areaEn}: ${describe([p])}`):missing;
 }
 if(mode==='now'){
  const point=points.filter(p=>Math.abs(p.ts-nowTs)<=10800000).sort((a,b)=>Math.abs(a.ts-nowTs)-Math.abs(b.ts-nowTs))[0];
  if(asCard)return point?card([panel(text(`پیش‌بینی ساعت ${format(point.ts)}`,`Forecast at ${format(point.ts)}`),[point],false)]):null;
  return point?text(`پیش‌بینیِ ساعت ${format(point.ts)} (${rangeLabel}) برای ${areaFa}: ${describe([point])}`,`Forecast at ${format(point.ts)} (${rangeLabel}) for ${areaEn}: ${describe([point])}`):missing;
 }
 const intro=text(`پیش‌بینی برای ${areaFa}، ${rangeLabel}:`,`Forecast for ${areaEn}, ${rangeLabel}:`);
 if(mode==='hours'){
  const count=Math.max(1,Math.min(request.count??6,24)),until=nowTs+count*3600000;
  const rows=points.filter(p=>p.ts>=futureMin&&p.ts<=until);
  if(!rows.length)return asCard?null:missing;
  const lead=text(`${num(count)} ساعت پیش‌رو`,`Next ${num(count)} hours`);
  if(asCard)return card([panel(lead,rows)],field==='all'?rows.slice(0,6).map(p=>({time:format(p.ts),temperature:num(p.temperature),condition:condition(p.condition,fa)})):[]);
  if(fields.length>1||field!=='all')return `${intro}\n${lead}: ${describe(rows,true)}`;
  return [intro,lead,...rows.slice(0,6).map(p=>`${format(p.ts)}: ${describe([p])}`)].join('\n');
 }
 if(mode==='tonight'){
  const date2=addDays(reference,1);
  const hh=t=>+digits(format(t,zone)).slice(0,2);
  const rows=points.filter(p=>p.ts>=futureMin&&((p.localDay===reference&&hh(p.ts)>=18)||(p.localDay===date2&&hh(p.ts)<6)));
  if(asCard)return card([panel(text('امشب','Tonight'),rows)]);
  return `${intro}\n${text('امشب','Tonight')}: ${describe(rows,true)}`;
 }
 const result=[intro],panels=[];
 for(let i=0;i<Math.max(1,Math.min(request.count??1,limit));i++){
  const offset=(request.offset??0)+i,key=addDays(reference,offset);
  const rows=points.filter(p=>p.localDay===key&&p.ts>=futureMin);
  const label=offset===0?text('باقی امروز','Rest of today'):offset===1?text('فردا','Tomorrow'):offset===2?text('پس‌فردا','Day after tomorrow'):
   new Intl.DateTimeFormat(fa?'fa-IR':'en-GB',{timeZone:'UTC',weekday:'long',month:'short',day:'numeric'}).format(Date.parse(key+'T12:00Z'));
  if(asCard)panels.push(panel(label,rows));else result.push(`${label}: ${describe(rows,true)}`);
 }
 return asCard?card(panels):result.join('\n');
}
