'use strict';
// The client sends an explicitly approved 0.1-degree grid cell. Never log the body.
const tiles=new Map(),pending=new Map();
let recent=[];
const provider='https://api.met.no/weatherapi/locationforecast/2.0/complete';
function tileBody(value){
 if(typeof value==='string'){
  if(value.length>128)return null;
  try{value=JSON.parse(value);}catch{return null;}
 }
 if(!value||Object.keys(value).sort().join(',')!=='lat,lon')return null;
 const {lat,lon}=value;
 const valid=(n,max)=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=max&&Math.abs(n*10-Math.round(n*10))<1e-8;
 return valid(lat,90)&&valid(lon,180)?{lat:lat.toFixed(1),lon:lon.toFixed(1)}:null;
}
function forecastAt(data,now){
 const series=data?.properties?.timeseries;
 if(!Array.isArray(series))return null;
 const limited=(n,max,min=0)=>Number.isFinite(n)&&n>=min&&n<=max?n:null;
 const tidySymbol=value=>{
  if(typeof value!=='string')return null;
  const code=value.replace(/_(?:day|night|polartwilight)$/u,'');
  if(['clearsky','fair','partlycloudy','cloudy','fog'].includes(code))return code==='clearsky'?'clear':code;
  for(const key of ['sleet','snow','rain','thunder'])if(code.includes(key))return key;
  return null;
 };
 const hours=[],seen=new Set();
 for(const row of series.slice(0,240)){
  const ts=Date.parse(row?.time),d=row?.data?.instant?.details;
  if(!Number.isFinite(ts)||ts<now-10800000||ts>now+8*86400000||seen.has(ts)||limited(d?.air_temperature,70,-100)===null)continue;
  const blocks=[[1,row.data.next_1_hours],[6,row.data.next_6_hours],[12,row.data.next_12_hours]];
  const [periodHours,block]=blocks.find(([,p])=>p?.summary?.symbol_code||Number.isFinite(p?.details?.precipitation_amount))||[null,null];
  hours.push({validAt:new Date(ts).toISOString(),temperature:d.air_temperature,
   humidity:limited(d.relative_humidity,100),wind:limited(d.wind_speed,150),windDir:limited(d.wind_from_direction,360),
   clouds:limited(d.cloud_area_fraction,100),fog:limited(d.fog_area_fraction,100),pressure:limited(d.air_pressure_at_sea_level,1200,700),
   uv:limited(d.ultraviolet_index_clear_sky,30),apparent:limited(d.apparent_air_temperature,85,-110),thunder:typeof block?.summary?.symbol_code==='string'&&block.summary.symbol_code.includes('thunder'),condition:tidySymbol(block?.summary?.symbol_code),periodHours,
   rainMm:limited(block?.details?.precipitation_amount,300),rainChance:limited(block?.details?.probability_of_precipitation,100)});
  seen.add(ts);
 }
 hours.sort((a,b)=>a.validAt.localeCompare(b.validAt));
 if(!hours.length)return null;
 const current=hours.reduce((best,p)=>Math.abs(Date.parse(p.validAt)-now)<Math.abs(Date.parse(best.validAt)-now)?p:best);
 return {...current,hours};
}
function createHandler(fetchImpl=globalThis.fetch,clock=Date.now){
 return async function localWeather(req,res){
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const error=(status,code)=>res.status(status).json({error:code});
  if(req.method!=='POST')return error(405,'method_not_allowed');
  const host=String(req.headers.host||'').toLowerCase();
  if(!/^(?:www\.)?malguard\.site$|^[a-z0-9-]+\.vercel\.app$/.test(host)||req.headers.origin!==`https://${host}`)return error(403,'origin_denied');
  if(!/^application\/json(?:;|$)/i.test(String(req.headers['content-type']||'')))return error(415,'invalid_request');
  const tile=tileBody(req.body);
  if(!tile)return error(400,'invalid_grid_cell');
  const now=clock(),key=`${tile.lat},${tile.lon}`,old=tiles.get(key);
  if(old&&old.until>now)return res.status(200).json(old.value);
  try{
   if(!pending.has(key)){
    recent=recent.filter(t=>now-t<1000);
    if(recent.length>=3||pending.size>=6)return error(429,'weather_busy');
    recent.push(now);
    const url=new URL(provider);
    url.search=new URLSearchParams(tile).toString();
    const flight=(async()=>{
     const r=await fetchImpl(url,{headers:{'User-Agent':'MalGuardWeather/1.0 (+https://malguard.site/)','Accept':'application/json'},redirect:'error',signal:AbortSignal.timeout(6000)});
     if(!r.ok||Number(r.headers?.get('content-length'))>900000)throw Error('weather_unavailable');
     const source=await r.text();
     if(source.length>900000)throw Error('weather_unavailable');
     const value=forecastAt(JSON.parse(source),now);
     if(!value)throw Error('weather_unavailable');
     const expiry=Date.parse(r.headers?.get('expires'));
     // Honor the upstream expiry whenever provided, with a small per-cell cache.
     while(tiles.size>=128)tiles.delete(tiles.keys().next().value);
     tiles.set(key,{value,until:Number.isFinite(expiry)&&expiry>now?expiry:now+3*60*60*1000});
     return value;
    })().finally(()=>pending.delete(key));
    pending.set(key,flight);
   }
   return res.status(200).json(await pending.get(key));
  }catch{return error(503,'weather_unavailable');}
 };
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
