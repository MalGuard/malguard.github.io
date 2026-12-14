// Two pre-rendered fingerprints of the built-in sample. No sensor or file access.
(() => {
  const panel = document.querySelector('.a-print');
  const picture = panel.querySelector('.a-impression');
  const scene = panel.querySelector('.a-sculpture');
  const options = [...panel.querySelectorAll('.a-switch button')];
  const radios = [...document.querySelectorAll('.a-versions input')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.min(1, Math.max(0, n));
  let selected = 0;
  let amount = 0;
  let frame;
  let gesture;
  let dragged = false;

  function paint(value) {
    amount = value;
    scene.style.setProperty('--split', (value * 100) + '%');
    scene.classList.toggle('is-split', value > 0 && value < 1);
  }

  function sweep(to) {
    cancelAnimationFrame(frame);
    const from = amount;
    if (reduced.matches || document.hidden || document.documentElement.classList.contains('motion-paused') || from === to) {
      return paint(to);
    }
    const start = performance.now();
    const duration = 240 + 560 * Math.abs(to - from);
    function tick(now) {
      const t = clamp((now - start) / duration);
      const mix = t * t * (3 - 2 * t);
      if (t >= 1 || reduced.matches) return paint(to);
      paint(from + (to - from) * mix);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  // The range's thumb is one bar wide. Keep one position when switching hashes.
  const range = document.querySelector('#digest-byte');
  const charts = [...document.querySelectorAll('.a-digests > div')];
  const fields = document.querySelectorAll('.a-byte b');
  const hashes = charts.map(chart => chart.querySelector('code').textContent);
  function inspect() {
    const index = range.valueAsNumber - 1;
    const offset = index * 2;
    const chart = charts[selected];
    const hex = hashes[selected];
    const pair = hex.slice(offset, offset + 2);
    const decimal = String(parseInt(pair, 16));
    chart.querySelector('.is-picked')?.classList.remove('is-picked');
    chart.querySelector('svg').children[index].classList.add('is-picked');
    const mark = document.createElement('mark');
    mark.textContent = pair;
    chart.querySelector('code').replaceChildren(hex.slice(0, offset), mark, hex.slice(offset + 2));
    fields[0].textContent = range.value.padStart(2, '0');
    fields[1].textContent = pair.toUpperCase();
    fields[2].textContent = decimal;
    range.setAttribute('aria-valuetext', 'Byte ' + range.value + ' of 32, hex ' + pair + ', decimal ' + decimal);
  }
  range.addEventListener('input', inspect);
  range.hidden = document.querySelector('.a-byte').hidden = document.querySelector('#probe-help').hidden = false;

  function select(index, announce = true) {
    selected = index;
    radios[index].checked = true;
    inspect();
    const {summary, bytes} = options[index].dataset;
    picture.setAttribute('aria-pressed', String(index === 1));
    options.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    panel.querySelector('code').textContent = summary;
    panel.querySelector('.a-file-size').textContent = bytes + ' bytes';
    if (announce) panel.querySelector('output').textContent =
      (index ? 'Final line break removed. ' : 'Original sample. ') + bytes + ' bytes. SHA-256 ' + summary;
    sweep(index);
  }

  options.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener('click', () => select(i));
    radios[i].addEventListener('change', () => select(i, false));
  });
  // WebKit can reject decode() before a lazy image has started loading.
  // Hide only on a real image error. The digest controls remain usable.
  for (const image of picture.querySelectorAll('img')) {
    image.addEventListener('error', () => { scene.hidden = true; }, {once:true});
    if (image.complete && !image.naturalWidth) scene.hidden = true;
  }
  picture.disabled = false;
  picture.addEventListener('click', event => {
    if (!dragged || !event.detail) select(1 - selected);
  });
  picture.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    gesture = {id:event.pointerId, x:event.clientX, bounds:picture.getBoundingClientRect()};
    picture.setPointerCapture(event.pointerId);
  });
  picture.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    if (!dragged && Math.abs(event.clientX - gesture.x) < 6) return;
    dragged = true;
    cancelAnimationFrame(frame);
    const {left,width} = gesture.bounds;
    paint(clamp((event.clientX - left) / width));
  });
  picture.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    gesture = null;
    if (dragged) select(Math.round(amount));
  });
  picture.addEventListener('lostpointercapture', event => {
    if (gesture?.id !== event.pointerId) return;
    gesture = null;
    sweep(selected);
  });
  const restore = () => select(Number(radios[1].checked), false);
  restore();
  window.addEventListener('pageshow', restore);
})();
