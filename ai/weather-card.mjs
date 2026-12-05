import {renderWeather} from './local-weather.mjs?v=6';

const make=(tag,cls,value)=>{
 const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n;
};
const marks={
 rain:['M6 17h12a4 4 0 0 0 .4-8 6 6 0 0 0-10.9 1.2A3.5 3.5 0 0 0 6 17','M9 19l-1 2m5-2-1 2m5-2-1 2'],
 snow:['M12 3v18M4.2 7.5l15.6 9m0-9L4.2 16.5','m9 5 3 3 3-3m-6 14 3-3 3 3'],
 thunder:['M6 15h12a4 4 0 0 0 .4-8 6 6 0 0 0-10.9 1.2A3.5 3.5 0 0 0 6 15','m13 14-3 4h3l-2 4'],
 clear:['M12 2v3m0 14v3M2 12h3m14 0h3m-3-7-2 2M7 17l-2 2M5 5l2 2m10 10 2 2','M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
 default:['M10 14.5V6a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0Z','M12 12v5m5-9h3m-3 4h3']
};
function icon(kind){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [k,v]of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.4','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);
 for(const d of marks[kind]??marks.default){const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);svg.append(p);}
 return svg;
}
function metricValue(metric,{primary=false}={}){
 const row=make('div',primary?'wx-primary':'wx-metric-value');
 row.append(make('bdi','wx-number',metric.value));
 if(metric.unit){const u=make('span','wx-unit',metric.unit);u.dir=/[a-z%°]/i.test(metric.unit)?'ltr':'rtl';row.append(u);}
 return row;
}
function metricList(metrics){
 const dl=make('dl','wx-metrics');
 for(const metric of metrics){
  const pair=make('div','wx-metric');const dd=make('dd');dd.append(metricValue(metric));
  pair.append(make('dt',null,metric.name),dd);dl.append(pair);
 }
 return dl;
}
function signals(items){
 const parent=make('ul','wx-signals');
 for(const data of items){
  const li=make('li','wx-signal');const pin=make('span','wx-signal-pin');pin.setAttribute('aria-hidden','true');
  const copy=make('div','wx-signal-copy');copy.append(make('strong',null,data.summary));
  if(data.detail)copy.append(make('p',null,data.detail));
  li.append(pin,copy);parent.append(li);
 }
 return parent;
}
const source=(url,title,fa)=>{
 const a=make('a','wx-source');a.href=url;a.target='_blank';a.rel='noopener noreferrer';
 const name=make('bdi',null,title);name.dir='ltr';
 a.setAttribute('aria-label',fa?`${title}، منبع داده، مجوز CC BY 4.0`:`${title}, data source, CC BY 4.0`);
 const arrow=make('span','wx-source-arrow','↗︎');arrow.setAttribute('aria-hidden','true');a.append(name,arrow);return a;
};
export function buildWeatherCard({intent,result,fa,now=new Date()}){
 const view=renderWeather({weather:result.weather,status:result.weatherStatus,cityLabel:result.city?.[fa?'fa':'en'],
  request:intent.weatherQuery,zone:result.zone,zoneFromPosition:result.zoneFromPosition,now,fa,asCard:true});
 if(!view)return null;
 const card=make('section','wx-card');card.dir=fa?'rtl':'ltr';card.lang=fa?'fa':'en';
 card.setAttribute('aria-label',fa?'پیش‌بینی هوا':'Weather forecast');
 const first=view.panels[0];
 const header=make('header','wx-head');const top=make('div','wx-head-copy');
 top.append(make('span','wx-kicker',fa?'پیش‌بینی هوا':'WEATHER FORECAST'),make('h3','wx-city',view.place));
 const badge=make('p','wx-period',first.label);top.append(badge);
 const graphic=make('div','wx-symbol');graphic.dataset.condition=first.icon??'cloud';graphic.append(icon(first.icon));
 header.append(top,graphic);card.append(header);
 const showPanel=(p,firstPanel)=>{
  const panel=make('div',firstPanel?'wx-lead':'wx-day');
  if(!firstPanel)panel.append(make('h4','wx-day-title',p.label));
  if(p.missing){panel.append(make('p','wx-empty',p.missing));return panel;}
  if(p.primary){
   const lead=make('div','wx-lead-metric');
   lead.append(metricValue(p.primary,{primary:firstPanel}),make('span','wx-primary-label',p.primary.name));
   if(p.condition)lead.append(make('span','wx-condition',p.condition));panel.append(lead);
  }
  if(p.signals.length)panel.append(signals(p.signals));
  if(p.metrics.length)panel.append(metricList(p.metrics));
  return panel;
 };
 card.append(showPanel(first,true));
 for(const p of view.panels.slice(1))card.append(showPanel(p,false));
 if(view.hourly.length){
  const wrap=make('div','wx-hourly');wrap.append(make('p','wx-kicker',fa?'پیش‌بینی ساعتی':'HOURLY'));
  const list=make('ol','wx-hour-list');
  for(const entry of view.hourly){
   const li=make('li','wx-hour');li.append(make('bdi','wx-hour-time',entry.time),make('strong','wx-hour-value',entry.temperature+'°'));
   if(entry.condition)li.append(make('span','wx-hour-condition',entry.condition));list.append(li);
  }
  wrap.append(list);card.append(wrap);
 }
 const footer=make('footer','wx-foot');
 const meta=make('p','wx-meta',view.rangeLabel+' · '+view.caption);
 const sources=make('div','wx-sources');sources.setAttribute('aria-label',fa?'منابع':'Sources');
 sources.append(source('https://api.met.no/weatherapi/locationforecast/2.0/documentation','MET Norway',fa));
 if(result.city)sources.append(source('https://www.geonames.org/'+result.city.id+'/','GeoNames',fa));
 footer.append(meta,sources);card.append(footer);
 return card;
}
