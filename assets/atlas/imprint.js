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

  function select(index, announce = true) {
    selected = index;
    radios[index].checked = true;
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
  // Decode the alternate after the lead image, before a visitor starts dragging.
  const [original, alternate] = picture.querySelectorAll('img');
  original.decode().then(() => alternate.decode()).catch(() => {
    // The full digest remains usable even if an illustration fails to load.
    scene.hidden = true;
  });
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
  window.addEventListener('pageshow', () => select(Number(radios[1].checked), false));
})();
