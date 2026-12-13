import {fileImprint} from './imprint.mjs';
import {walkthrough, evidence, fingerprintChart, samples} from './evidence.mjs';
// Recompose the reviewed content and both simulations without duplicating their data.
export async function landing($) {
  const pair = await samples();
  const title = $('.home-intro h1').addClass('a-title');
  const [first, second] = $('.home-intro h2').text().split(/(?<=\.)\s+/, 2);
  if (!second) throw Error('Review the landing headline line breaks');
  title.wrapInner('<span class="a-sr"></span>').append($('<span>').text(first), $('<em>').text(second));
  const lead = $('.home-intro .lede');
  const ctas = $('.home-intro .ctas');
  const star = ctas.children('a[href^="https://github.com/"]').remove();
  const eyebrow = $('.home-intro .eyebrow');
  const demo = $('#product-demo').attr({role:'region','aria-label':'Interactive scan simulation'});
  const ticker = $('.ticker');
  const research = $('main > aside');
  const products = $('#products');
  const method = $('#technology');
  const sample = $('<section class="a-sample" aria-labelledby="sample-title"><div class="a-wrap"></div></section>');
  const demoHeader = $('<div class="a-section-head"></div>');
  const demoTitle = ticker.find('.ticker-head .eyebrow').text();
  ticker.find('.ticker-head').remove();
  const [sentence,...context] = lead.text().split(/(?<=\.)\s+/);
  lead.text(sentence);
  const approach = ctas.children('a[href="#technology"]').remove().text('Our approach ↓');
  ctas.append(`<a href="#product-demo" class="btn a-try">
    <svg viewBox="0 0 28 28" aria-hidden="true" fill="none"><circle cx="14" cy="14" r="12" stroke="currentColor" stroke-width="1.6"/><path fill="currentColor" d="M11 8.7v10.6l8-5.3z"/></svg>Try the demo</a>`);
  demoHeader.append($('<h2 id="sample-title">').text(demoTitle),approach);
  const demoStage = $(`<div class="a-landscape">
      <img class="a-horizon" src="/assets/atlas/horizon.webp" alt="" width="1696" height="1280" loading="lazy" decoding="async">
      <div class="a-window"></div>
      <dialog class="a-theater" aria-label="Interactive demo"></dialog>
    </div>`);
  demoStage.find('.a-window').append(demo);
  const gallery = walkthrough($);
  const tourTitle = $('<div class="a-section-head a-tour-head"><h2>Product walkthrough</h2></div>').append(star);
  sample.children().append(eyebrow,demoHeader,demoStage,tourTitle,$('<p class="a-demo-lead">').text(context.join(' ')),gallery,ticker);
  const titleBlock = $('<div class="a-story"></div>').append(title, lead, ctas);
  const stage = $('<section class="a-hero" aria-labelledby="hero-title"><div class="a-wrap"></div></section>');
  stage.children().append(titleBlock,fileImprint($,pair));
  const tools = demo.find('.demo-tools');
  const brand = demo.find('.demo-brand');
  const topline = demo.find('.demo-topline');
  const toolsBar = $('<div class="a-toolbar"></div>').append(brand, topline, tools);
  tools.append(`<button class="a-expand" type="button" aria-label="Expand demo" aria-haspopup="dialog">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
        <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/>
      </svg></button>`);
  demo.prepend(toolsBar);
  const mark = demo.find('[data-idle-shield]').empty().addClass('a-signal');
  const bars = Array.from({length: 65}, (_, i) => {
    const t = (i - 32) / 32;
    const h = 2 + (Math.cos(11*t)**2 * 36 + 8) * (1 - Math.abs(t))**1.4;
    return `<rect x="${4*i}" y="${(24-h/2).toFixed(1)}" width="2.2" height="${h.toFixed(1)}" rx="1"/>`;
  }).join('');
  const signal = `<svg viewBox="0 0 259 48" aria-hidden="true" fill="currentColor">${bars}</svg>`;
  mark.append(signal);
  demo.find('.scan-stage').html(signal);
  demo.find('.demo-verdict').before(mark, demo.find('.scan-stage'));
  demo.find('.demo-nav-btn').each((_,node) => $(node).attr('title',$(node).text()));
  demo.find('.demo-topline span:first-child').remove();
  topline.removeAttr('aria-hidden').prepend(demo.find('.demo-phone-label'));
  demo.find('.demo-verdict .eyebrow').prependTo('.demo-home');
  research.addClass('a-research a-wrap');
  const poster = products.find('[data-card-kind="mods"] img').remove();
  research.prepend($('<div class="a-poster">').append(poster));
  const rest = products.find('article:not(#malguard-ai-preview)');
  rest.each((i, el) => {
    const row = $(el);
    const kind = row.attr('data-card-kind');
    const art = row.find('.lux-visual').attr('class','a-feature-art');
    art.prepend($('<img class="a-object" width="640" height="640" alt="" loading="lazy">').attr('src', '/assets/atlas/'+kind+'.webp'));
    row.addClass('a-feature').removeClass('lux-product-card');
    const details = art.children('div');
    if (kind === 'mods' && details.length) {
      // The file caption has no additional detail. Link directly to the real walkthrough.
      const link = $('<a class="a-spec" href="/gta-guard.html#scanner"></a>');
      link.text(details.find('strong').text()).attr('aria-label',details.text().replace('GUARD','Guard · '));
      row.find('.product-copy').append(link);
      details.remove();
    } else if (details.length) {
      // Preserve the original example text as an optional figure caption.
      const box = $('<details class="a-spec"><summary></summary></details>');
      box.find('summary').text(details.find('strong').first().text() || 'Example');
      art.removeAttr('aria-hidden');
      row.find('.product-copy').append(box.append(details));
    }
  });
  const ai = products.find('#malguard-ai-preview').removeAttr('data-guided-shell data-hero-rim').remove();
  const lineup = $('<div class="a-lineup">').append(rest);
  products.children('.cards').remove();
  products.addClass('a-wrap a-products').append(ai, lineup);
  method.addClass('a-method a-wrap');
  const intro = $('<div class="a-method-copy"></div>').append(method.children(':not(ol,.section-note)'));
  method.prepend(intro);
  method.find('ol').first().after(fingerprintChart($,pair));
  $('main').empty().append(stage, sample, products, await evidence($), method, research);
  return pair[0].art;
}
