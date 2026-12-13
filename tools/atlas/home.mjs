import {walkthrough, evidence, fingerprintChart} from './evidence.mjs';
// Recompose the reviewed content and both simulations without duplicating their data.
export async function landing($) {
  const title = $('.home-intro h1').addClass('a-title');
  const [first, second] = $('.home-intro h2').text().split(/(?<=\.)\s+/, 2);
  if (!second) throw Error('Review the landing headline line breaks');
  title.wrapInner('<span class="a-sr"></span>').append($('<span>').text(first), $('<em>').text(second));
  const lead = $('.home-intro .lede');
  const ctas = $('.home-intro .ctas');
  const star = ctas.children('a[href^="https://github.com/"]').remove();
  const eyebrow = $('.home-intro .eyebrow');
  const demo = $('#product-demo');
  const ticker = $('.ticker');
  const research = $('main > aside');
  const products = $('#products');
  const method = $('#technology');
  const sample = $('<section class="a-sample" aria-labelledby="sample-title"><div class="a-wrap"></div></section>');
  const demoHeader = $('<div class="a-section-head"></div>');
  const demoTitle = ticker.find('.ticker-head .eyebrow').text();
  ticker.find('.ticker-head').remove();
  demoHeader.append($('<h2 id="sample-title">').text(demoTitle), star);
  sample.children().append(demoHeader, walkthrough($), ticker);
  const titleBlock = $('<div class="a-story"></div>').append(eyebrow, title, lead, ctas);
  const stage = $(`<section class="a-hero" aria-labelledby="hero-title">
    <div class="a-wrap">
      <div class="a-landscape">
        <div class="a-window"></div>
        <dialog class="a-theater" aria-label="Interactive demo"></dialog>
      </div>
    </div>
  </section>`);
  stage.children().prepend(titleBlock);
  stage.find('.a-window').append(demo);
  ctas.find('a[href="#technology"]').text('Our approach').append('<span aria-hidden="true">↓</span>');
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
  intro.append(await fingerprintChart($));
  method.prepend(intro);
  $('main').empty().append(stage, sample, products, await evidence($), method, research);
}
