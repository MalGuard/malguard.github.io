import {icon} from './icons.mjs';

// Take only public, authored prose at build time. Never index the live DOM or visitor input.
export function collect($, page, library) {
  const title = $('main h1').first().text().trim().replace(/\s+/g,' ');
  if (!title || /^(404|report|release\/|ai-product|index\.html)/.test(page)) return;
  const seen = new Set();
  $('main p, main article li').each((_, node) => {
    const p = $(node);
    if (p.closest('form, dialog, [hidden], [aria-live], [role=status], pre, code, .a-contents').length) return;
    const text = p.text().trim().replace(/\s+/g, ' ');
    if (text.length < 45 || text.length > 500 || seen.has(text) || seen.size >= 24) return;
    seen.add(text);
    const section = p.closest('section, article');
    const heading = section.find('h2,h3').first().text().trim().replace(/\s+/g,' ');
    const anchor = section.attr('id');
    library.push([title, heading, text, '/'+page.replace(/index\.html$/,'')+(anchor ? '#'+anchor : '')]);
  });
}

export const ask = '<a class="mg-ask" href="/ai/" data-ask aria-haspopup="dialog">'+icon('assistant')+'Ask AI</a>';
export const loadAssistant = '<link rel="stylesheet" href="/assets/atlas/assistant.css"><script defer src="/assets/atlas/assistant.js"></script>';

export function connect($, page) {
  $('.a-actions').first().prepend(ask);
  $('a[href="/ai/"]').each((_, node) => {
    const a = $(node);
    if (['MalGuard AI','AI assistant','Open MalGuard AI ↗','Open MalGuard AI','AI assistant ↗'].includes(a.text().trim())) {
      a.text('Ask AI').attr({'data-ask':'','aria-haspopup':'dialog'});
    }
  });
  const ai = $('.a-collection #malguard-ai');
  if (ai.length) {
    ai.find('.a-illustration,.a-index').remove();
    ai.find('.a-label').text('SITE ASSISTANT');
    ai.find('h2+p').text('Ask the guest guide about a check in English or Persian. It uses public MalGuard pages. No sign-in is required.');
    ai.find('a[href="/ai-product.html"]').attr({'data-ask':'','aria-haspopup':'dialog'}).text('Ask AI');
    ai.addClass('a-help-row');
    $('.a-collection').after(ai);
    $('.a-compare strong').filter((_,e)=>$(e).text().trim()==='MalGuard AI').parent().remove();
  }
  if (page==='ai-product.html') {
    $('title').text('MalGuard AI · Site assistant');
    $('.ai-product-hero h1').text('Ask MalGuard.');
    $('.ai-product-hero .eyebrow').text('MalGuard AI · Site assistant');
    $('.ai-product-hero a[href="/ai/"]').first().attr({'data-ask':'','aria-haspopup':'dialog'}).text('Ask AI');
  }
  const main=$('main').first();
  const fa=main.attr('lang')==='fa'||$('html').attr('lang')==='fa';
  const sections=main.find('h2').filter((_,e)=>!$(e).closest('dialog,nav,[hidden],form,.a-tools,.a-contents,.a-sr').length && $(e).text().trim().length>0);
  if (!main.hasClass('a-reader') && !main.find('.toc').length && !['index.html','examples.html'].includes(page) && sections.length>=3) {
    const wrap=$('<details class="mg-jump"><summary></summary><nav></nav></details>');
    wrap.find('summary').text(fa?'در این صفحه':'On this page');
    wrap.find('nav').attr('aria-label',fa?'بخش‌ها':'Sections');
    sections.each((i,el)=>{
      const h=$(el),id=h.attr('id')||'mg-section-'+i;
      h.attr('id',id);
      wrap.find('nav').append($('<a>').attr('href','#'+id).text(h.text().trim()));
    });
    const heading=main.find('h1').first();
    const lead=heading.next('p');
    (lead.length ? lead : heading).after(wrap);
  }
  if (!['index.html','examples.html','products.html','ai-product.html'].includes(page)) {
    const help=$('<aside class="mg-help a-wrap"><div><strong>MalGuard AI</strong><p></p></div>'+ask+'</aside>');
    help.attr('dir',fa?'rtl':'ltr').find('p').text(fa?'دربارهٔ این صفحه سؤال دارید؟':'Questions about this page?');
    main.after(help);
  }
  $('head').append(loadAssistant);
}
