import {fileImprint} from './imprint.mjs';
import {scanner, assistant} from './studio.mjs';
import {evidence, fingerprintChart, samples} from './evidence.mjs';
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
  const ticker = $('.ticker');
  const research = $('main > aside');
  const products = $('#products');
  const method = $('#technology');
  const sample = scanner($, ticker.find('.ticker-head .eyebrow').text());
  ticker.find('.ticker-head').remove();
  const [sentence,...context] = lead.text().split(/(?<=\.)\s+/);
  lead.text(sentence);
  const approach = ctas.children('a[href="#technology"]').remove().text('Our approach ↓');
  ctas.append(`<a href="#product-demo" class="btn a-try">
    <svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
      <circle cx="14" cy="14" r="12"/><path d="M14 8v12m-5-5 5 5 5-5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>Try the demo</a>`);
  const titleBlock = $('<div class="a-story"></div>').append(title, lead, ctas);
  const stage = $('<section class="a-hero" aria-labelledby="hero-title"><div class="a-wrap"></div></section>');
  stage.children().append(titleBlock,fileImprint($,pair));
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
  const ai = assistant($,products.find('#malguard-ai-preview').remove());
  const lineup = $('<div class="a-lineup">').append(rest);
  products.children('.cards').remove();
  const more = $('<details class="a-index"><summary>Tools and project references</summary></details>');
  // Let visitors read all references at their own pace, even on a narrow phone.
  const list = $('<dl class="a-references"></dl>');
  ticker.find('.ticker-group').first().children().each((_, node) => {
    const item = $(node);
    if (item.hasClass('ticker-kicker')) list.append($('<dt>').text(item.text()),$('<dd>'));
    else list.children('dd').last().append(item);
  });
  more.append(eyebrow,$('<p>').text(context.join(' ')),list,ticker.find('.ticker-sources'),star,approach);
  products.addClass('a-wrap a-products').append(lineup,more);
  method.addClass('a-method a-wrap');
  const intro = $('<div class="a-method-copy"></div>').append(method.children(':not(ol,.section-note)'));
  method.prepend(intro);
  method.find('ol').first().after(fingerprintChart($,pair));
  $('main').empty().append(stage, sample, ai, products, await evidence($), method, research);
  return pair[0].art;
}
