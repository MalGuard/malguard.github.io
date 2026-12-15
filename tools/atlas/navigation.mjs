// A single route catalogue for both header generations and the footer.
// Keep the original menu buttons, dialogs and authentication destinations.
import {icon} from './icons.mjs';

const routes={
  home:['/','Home','خانه'],
  agent:['/#agent-demo','Agent demo','دموی ایجنت'],
  workspace:['/workspace/','Workspace','فضای کار'],
  tools:['/tools.html','Local tools','ابزارهای محلی'],
  results:['/results.html','Sample results','نتایج نمونه'],
  ask:['/ai/','Ask AI','Ask AI'],
  examples:['/examples.html','Examples','نمونه‌ها'],
  gallery:['/gallery.html','Gallery','گالری'],
  docs:['/docs.html','Documentation','مستندات'],
  products:['/products.html','Products','محصولات'],
  gta:['/gta-guard.html','GTA Guard','GTA Guard'],
  vi:['/gta6-security.html','GTA VI Security','امنیت GTA VI'],
  game:['/game-scam-guard.html','Game Scam Guard','Game Scam Guard'],
  download:['/download.html','Downloads','دانلودها'],
  labs:['/labs.html','Research','پژوهش'],
  trust:['/trust.html','Trust Center','مرکز اعتماد'],
  privacy:['/privacy.html','Privacy','حریم خصوصی'],
  policy:['/security-policy.html','Security policy','سیاست امنیتی'],
  about:['/about.html','About','دربارهٔ ما'],
  code:['/source.html','Source code','کد منبع'],
  contribute:['/contributing.html','Contribute','مشارکت'],
  contact:['/contact.html','Contact','تماس'],
  support:['/support.html','Support','پشتیبانی'],
  report:['/report.html','Report a concern','گزارش مشکل'],
  account:['/ai/','Sign in / Create account','ورود یا ساخت حساب']
};
const families=[
  ['Check','بررسی',['agent','workspace','tools','ask']],
  ['Explore','کاوش',['docs','results','examples','gallery','vi','gta','game','products','labs','download']],
  ['MalGuard','MalGuard',['trust','about','support','contact','home','report','account']]
];
const columns=[
  ['Tools','ابزارها',['agent','workspace','tools','gta','vi','game','ask']],
  ['Resources','راهنما',['docs','results','examples','gallery','labs','code','contribute']],
  ['MalGuard','مالگارد',['trust','privacy','policy','support','contact','about','report']]
];
function group([en,fa,keys],language,menu) {
  const name=language===2?fa:en;
  const label=menu?'<span class="mg-menu-label">'+name+'</span>':'<strong>'+name+'</strong>';
  const links=keys.map(key=>{
    const item=routes[key];
    return '<a href="'+item[0]+'"'+(key==='ask'?' data-ask aria-haspopup="dialog"':'')+(key==='account'?' class="menu-account"':'')+'>'+item[language]+'</a>';
  }).join('');
  return menu?label+links:'<nav aria-label="'+name+'">'+label+links+'</nav>';
}

function footer($,lang){
  const grid=$('.a-footer .mg-footer-grid').first();
  if (!grid.length) return;
  const fa=lang===2;
  const brand=$('<div class="site-signature"></div>').append(`
    <a class="a-brand" href="/"><img alt="" src="/assets/unified-web/malguard.svg" width="36" height="36">MalGuard</a>
    <p>${fa?'دموی مجوز ایجنت و ابزارهای امنیتی':'Agent permissions and security tools.'}</p>`);
  const existing=new Set(Object.values(routes).map(([href])=>href));
  const extra=$('<div class="extra-pages"></div>');
  // Keep page-specific resources, credits and contact links.
  const bottom=grid.children('.live-footer-bottom').remove();
  const partner=grid.find('.footer-4tify').remove();
  grid.find('a').each((_,a)=>{
    const href=$(a).attr('href');
    if (href && !existing.has(href)) {
      existing.add(href);
      extra.append($(a));
    }
  });
  const notes=grid.hasClass('a-compact-footer')?grid.clone().find('a,nav').remove().end().text().trim():'';
  if(extra.children().length){
    brand.append($('<details><summary></summary></details>').append(extra));
    brand.find('summary').text(fa?'پیوندهای مرتبط':'Related links');
  }
  brand.append(partner);
  grid.removeClass('a-compact-footer').addClass('site-index').empty()
    .append(brand,columns.map(section=>group(section,lang,false)).join(''));
  if(notes)grid.append($('<p class="page-note">').text(notes));
  if(bottom.length)grid.append(bottom);
  $('.a-tail a[href="#navbar"]').html(icon('up'));
}

export function navigation($) {
  const lang=$('html').attr('lang')==='fa'?2:1;
  const menu=$('.a-mast .home-menu nav,.a-mast #navLinks').first();
  if(menu.length){
    menu.attr({'data-atlas-menu':'','aria-label':lang===2?'همهٔ صفحات':'All MalGuard pages'})
      .html(families.map(section=>group(section,lang,true)).join(''));
    if(menu.is('#navLinks'))menu.attr('hidden','');
  }
  const search=$('.search-links');
  search.find('[href="/products.html#agent-guard"]').remove();
  if(search.length) {
    const suggested=[
      ['agent','Simulate an AI permission check','malguard agent guard policy ایجنت گارد مجوز'],
      ['workspace','Check links and files','فضای کار فایل لینک'],
      ['results','Repeat a local check','results sample نتایج'],
      ['examples','Try the interactive tools','demo interactive نمونه'],
      ['gallery','See real MalGuard results','gallery screenshots تصاویر']
    ];
    search.prepend(suggested.map(([key,desc,terms])=>`
      <a href="${routes[key][0]}" data-search-terms="${terms}"><strong>${routes[key][1]}</strong><small>${desc}</small></a>`).join(''));
    const ask=search.find('[href="/ai/"]').attr({'data-ask':'','aria-haspopup':'dialog'});
    ask.find('strong').text('Ask AI');
    ask.find('small').text('Ask the site guide in English or Persian');
    for (const link of search.find('a')) {
      $(link).wrapInner('<span></span>').append(icon('arrow'));
    }
    $('.search-heading .eyebrow').remove();
    $('#site-search-title').text(lang===2?'جست‌وجو در مالگارد':'Search MalGuard');
    $('.search-inner [for=site-query]').addClass('sr-only');
    $('#site-query').attr({placeholder:lang===2?'ابزار، راهنما یا موضوع':'Search tools, guides and pages',dir:'auto'});
  }
  footer($,lang);
}
