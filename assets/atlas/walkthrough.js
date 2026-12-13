(() => {
  const panel = document.querySelector('.a-tour');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const frames = Array.from(panel.querySelectorAll('.a-frame'));
  const choices = Array.from(panel.querySelectorAll('.a-tour-index button'));
  const progress = panel.querySelector('.a-track i');
  const play = panel.querySelector('.a-play');
  const zoom = panel.querySelector('dialog');
  const slideDeck = panel.querySelector('.a-slides');
  const magnify = zoom.querySelector('.a-magnify');
  const counter = panel.querySelector('.a-counter');
  const format = n => String(n).padStart(2, '0');
  // One clock drives the visible indicator and the advance, with no second timer.
  const interval = 8000;
  panel.querySelector('.a-duration').textContent = interval/1000 + 's per view';
  let index = 0;
  let running = false;
  let complete = false;
  let visible = !('IntersectionObserver' in window);
  let clock;

  function sync() {
    if (!clock || complete) return;
    if (running && visible && !document.hidden && !zoom.open) clock.play();
    else clock.pause();
  }
  function toggle(value) {
    running = value;
    const label = value ? 'Pause walkthrough' :
      complete ? 'Replay walkthrough' : 'Play walkthrough';
    play.setAttribute('aria-pressed',String(value));
    play.setAttribute('aria-label',label);
    play.querySelector('span').textContent = label;
    if (!clock && running) startClock();
    sync();
  }
  function startClock() {
    clock = progress.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
      {duration:interval,fill:'both',easing:media.matches?'steps(8)':'linear'});
    sync();
    clock.onfinish = () => {
      if (!running) return;
      if (index === frames.length - 1) {
        complete = true;
        toggle(false);
      } else show(index + 1);
    };
  }
  function show(next, manual = false) {
    complete = false;
    if (manual) toggle(false);
    if (clock) {
      clock.onfinish = null;
      clock.cancel();
      clock = null;
    }
    index = (next + frames.length) % frames.length;
    frames.forEach((frame, i) => {
      frame.setAttribute('aria-hidden',String(i !== index));
      frame.inert = i !== index;
      choices[i].setAttribute('aria-pressed',String(i === index));
    });
    counter.textContent = format(index+1)+' / '+format(frames.length);
    if (running) startClock();
  }
  choices.forEach((button, i) => button.addEventListener('click',() => show(i,true)));
  panel.querySelector('.a-next').addEventListener('click',() => show(index+1,true));
  panel.querySelector('.a-prev').addEventListener('click',() => show(index-1,true));
  play.addEventListener('click',() => {
    if (complete) show(0);
    // When only the transport is on screen, bring the slide back into view.
    if (!running && !visible) slideDeck.scrollIntoView({block:'center', behavior:'instant'});
    toggle(!running);
  });
  panel.addEventListener('keydown', e => {
    if (zoom.open || !['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    show(index + (e.key === 'ArrowRight' ? 1 : -1),true);
    choices[index].focus({preventScroll:true});
  });
  slideDeck.addEventListener('focusin',() => toggle(false));
  function setZoom(on) {
    zoom.classList.toggle('is-magnified',on);
    magnify.setAttribute('aria-pressed',String(on));
    magnify.textContent = on ? 'Fit image' : 'Zoom in';
    zoom.querySelector('div').scrollTo(0,0);
  }
  magnify.addEventListener('click',() => setZoom(!zoom.classList.contains('is-magnified')));
  panel.querySelectorAll('.a-photo').forEach(button => {
    button.addEventListener('click', () => {
      toggle(false);
      const photo = button.querySelector('img').cloneNode();
      photo.loading = 'eager';
      zoom.querySelector('div').replaceChildren(photo);
      setZoom(false);
      zoom.showModal();
    });
  });
  zoom.addEventListener('click', e => { if (e.target === zoom) zoom.close(); });
  document.addEventListener('visibilitychange',sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
      sync();
    },{threshold:0.1}).observe(slideDeck);
  }
  show(0);
  panel.classList.add('is-ready');

  const bars = Array.from(document.querySelectorAll('.a-bars button'));
  const traces = document.querySelectorAll('.a-trace');
  function select(index) {
    bars.forEach((bar,i) => {
      bar.setAttribute('aria-pressed',String(i === index));
      traces[i].setAttribute('aria-hidden',String(i !== index));
      traces[i].inert = i !== index;
    });
  }
  bars.forEach((bar,i) => bar.addEventListener('click',() => select(i)));
  select(bars.length - 1);
  document.querySelectorAll('[data-sample-mode],[data-demo-reports]').forEach(link => {
    link.addEventListener('click',e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const panel = document.getElementById('product-demo');
      if (link.hasAttribute('data-demo-reports')) {
        panel.querySelector('[data-demo-view="reports"]').click();
        return;
      }
      panel.querySelector('[data-demo-view="scan"]').click();
      const choice = Array.from(panel.querySelectorAll('[data-mode]')).find(el => el.dataset.mode === link.dataset.sampleMode);
      choice.click();
      choice.focus({preventScroll:true});
    });
  });
})();
