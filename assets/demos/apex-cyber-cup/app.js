const start = Date.now();
const units = ['days', 'hours', 'min', 'sec'];
function updateClock() {
  let remaining = 44*86400 + 2*3600 + 14*60 + 8 - Math.floor((Date.now() - start) / 1000);
  remaining = Math.max(0, remaining);
  [86400, 3600, 60, 1].forEach((size, index) => {
    const cell = document.querySelector('[data-' + units[index] + ']');
    if (cell) cell.textContent = String(Math.floor(remaining / size)).padStart(2, '0');
    remaining %= size;
  });
}
updateClock();
setInterval(updateClock, 1000);
const form = document.querySelector('#register');
form?.addEventListener('submit', event => {
  event.preventDefault();
  const team = String(new FormData(form).get('team') ?? '').trim();
  const output = form.querySelector('output');
  if (output) output.textContent = team ? team + ' registered in this demo.' : 'Enter a sample team name.';
});
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  event.preventDefault();
  const target = document.getElementById(link.getAttribute('href').slice(1));
  target?.scrollIntoView({block:'start'});
});
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.data?.type !== 'malguard-preview-tone') return;
  if (event.data.tone === 'light' || event.data.tone === 'dark') {
    document.documentElement.dataset.demoTone = event.data.tone;
  }
});

const tour = {
  run: 0,
  timers: new Set(),
  paused: false,
  activeControl: null
};

function endTour() {
  tour.run += 1;
  for (const item of tour.timers) window.clearTimeout(item.timer);
  tour.timers.clear();
  if (tour.activeControl) {
    tour.activeControl.classList.remove('tour-press');
  }
  tour.activeControl = null;
}

function scheduleTourItem(item) {
  item.deadline = performance.now() + item.remaining;
  item.timer = window.setTimeout(() => {
    tour.timers.delete(item);
    if (item.run === tour.run) item.action();
  }, item.remaining);
}

function later(run, delay, action) {
  const item = {run, action, remaining: delay, deadline: 0, timer: null};
  tour.timers.add(item);
  if (!tour.paused) scheduleTourItem(item);
}

function pauseTour(paused) {
  if (tour.paused === paused) return;
  tour.paused = paused;
  for (const item of tour.timers) {
    if (paused) {
      window.clearTimeout(item.timer);
      item.remaining = Math.max(0, item.deadline - performance.now());
    } else scheduleTourItem(item);
  }
}
function showFeedback(run, control) {
  if (!control) return;
  if (tour.activeControl) {
    tour.activeControl.classList.remove('tour-press');
  }
  tour.activeControl = control;
  control.scrollIntoView({block: 'center', behavior: 'smooth'});
  control.classList.add('tour-press');
  later(run, 430, () => {
    control.click();
    control.classList.remove('tour-press');
    if (tour.activeControl === control) tour.activeControl = null;
  });
}

function runTour() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  endTour();
  const run = tour.run;
  const bracket = document.querySelector('.masthead a[href="#bracket"]');
  const register = document.querySelector('.hero a[href="#register"]');
  const submit = document.querySelector('#register button[type="submit"]');
  later(run, 550, () => showFeedback(run, bracket));
  later(run, 1920, () => showFeedback(run, register));
  later(run, 3320, () => showFeedback(run, submit));
  later(run, 3950, () => {
    const confirmation = document.querySelector('#register output');
    if (confirmation?.textContent.includes('registered in this demo.')) {
      confirmation.scrollIntoView({block: 'center', behavior: 'smooth'});
      window.parent.postMessage({type: 'malguard-demo-tour-complete'}, '*');
    }
  });
}

window.addEventListener('message', event => {
  if (event.source !== window.parent) return;
  if (event.data?.type === 'malguard-demo-tour') {
    pauseTour(event.data.paused === true);
    runTour();
  } else if (event.data?.type === 'malguard-demo-tour-visibility') {
    pauseTour(event.data.paused === true);
  }
});

document.addEventListener('pointerdown', event => {
  if (event.isTrusted && tour.timers.size) endTour();
});

document.addEventListener('keydown', event => {
  if (event.isTrusted && tour.timers.size) endTour();
});

const sampleMatches = {
  group: 'Group stage',
  playoff: 'Playoffs',
  finals: 'Finals'
};

function one(selector, parent = document) {
  return parent.querySelector(selector);
}

function many(selector, parent = document) {
  return Array.from(parent.querySelectorAll(selector));
}

function normal(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function matchesTerms(value, query) {
  const hay = normal(value);
  const words = normal(query).split(' ').filter(Boolean);
  return words.every(word => hay.includes(word));
}

function plural(count, singular) {
  return count === 1 ? singular : singular + (singular.endsWith('ch') ? 'es' : 's');
}

function announced(output, count, label, active) {
  if (!output) return;
  const itemCount = count + ' ' + plural(count, label);
  const suffix = active ? ' with these filters' : ' in the sample';
  const sentence = itemCount + suffix + '.';
  if (output.textContent !== sentence) {
    output.textContent = sentence;
  }
}

function showEmpty(output, count) {
  if (output) {
    output.hidden = count !== 0;
  }
}

function getStage(card) {
  for (const stage of Object.keys(sampleMatches)) {
    if (card.classList.contains('stage-' + stage)) {
      return stage;
    }
  }
  return 'group';
}

function getMatchRecord(card) {
  const time = one('time[datetime]', card);
  const stage = getStage(card);
  const venue = one('.match-venue', card)?.textContent.trim() || '';
  const label = one('h3', card)?.textContent.trim() || 'Match';
  const names = many('.match-pair li', card).map(node => node.textContent.trim());
  const millis = time ? Date.parse(time.getAttribute('datetime')) : NaN;
  return {
    card,
    time,
    stage,
    label,
    names,
    venue,
    millis,
    search: [sampleMatches[stage], venue, label, ...names].join(' ')
  };
}

function getTeamRecord(card) {
  const title = one('h3', card)?.textContent.trim() || '';
  const region = one('.team-region', card)?.textContent.trim() || '';
  const seed = one('.team-seed', card)?.textContent.trim() || '';
  const style = one('.team-style', card)?.textContent.trim() || '';
  const captain = one('.team-captain strong', card)?.textContent.trim() || '';
  return {
    card,
    title,
    region,
    search: [title, region, seed, style, captain].join(' ')
  };
}

const clockFormats = new Map();

function getDisplayFormatter(mode) {
  const key = mode === 'local' ? 'local' : 'utc';
  if (clockFormats.has(key)) {
    return clockFormats.get(key);
  }
  const options = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'short'
  };
  if (key === 'utc') {
    options.timeZone = 'UTC';
  }
  const formatter = new Intl.DateTimeFormat('en-GB', options);
  clockFormats.set(key, formatter);
  return formatter;
}

function applyScheduleTimes(records, mode) {
  const formatter = getDisplayFormatter(mode);
  for (const record of records) {
    if (!record.time || !Number.isFinite(record.millis)) {
      continue;
    }
    const display = formatter.format(record.millis);
    record.time.textContent = display;
    record.time.setAttribute('aria-label', display);
  }
}

function setMatchSelection(records, record, output) {
  for (const item of records) {
    const selected = item === record;
    item.card.classList.toggle('is-match-selected', selected);
    if (item.button) {
      item.button.setAttribute('aria-pressed', String(selected));
    }
  }
  if (!output) {
    return;
  }
  if (!record) {
    output.hidden = true;
    output.textContent = '';
    return;
  }
  const when = record.time?.textContent || 'Time to be confirmed';
  const teams = record.names.join(' vs ');
  output.textContent = record.label + ': ' + teams + ' · ' + when + ' · ' + record.venue;
  output.hidden = false;
}

function makeMatchSelection(root, records, state) {
  const detail = document.createElement('p');
  detail.className = 'filter-feedback match-selection';
  detail.setAttribute('role', 'status');
  detail.hidden = true;
  one('#match-list', root)?.before(detail);
  for (const record of records) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quiet-action match-action';
    button.textContent = 'Match details';
    button.setAttribute('aria-label', 'Match details: ' + record.label);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      state.selection = state.selection === record ? null : record;
      setMatchSelection(records, state.selection, detail);
    });
    record.button = button;
    record.card.append(button);
  }
  return detail;
}

function initSchedule(root) {
  if (!root) return;
  const filter = one('#schedule-filter', root);
  const zone = one('#schedule-zone', root);
  const search = one('#schedule-search', root);
  const reset = one('#schedule-reset', root);
  const result = one('#schedule-count', root);
  const empty = one('#schedule-empty', root);
  if (!filter || !zone || !search || !reset) return;
  const records = many('.match-card', root).map(getMatchRecord);
  const state = {
    selection: null
  };
  const detail = makeMatchSelection(root, records, state);
  function refresh() {
    const stage = filter.value;
    const query = search.value;
    let count = 0;
    for (const item of records) {
      const byStage = stage === 'all' || stage === item.stage;
      const visible = byStage && matchesTerms(item.search, query);
      item.card.hidden = !visible;
      if (visible) count += 1;
    }
    if (state.selection?.card.hidden) {
      state.selection = null;
    }
    setMatchSelection(records, state.selection, detail);
    showEmpty(empty, count);
    announced(result, count, 'match', stage !== 'all' || Boolean(normal(query)));
  }
  function changeZone() {
    applyScheduleTimes(records, zone.value);
    setMatchSelection(records, state.selection, detail);
  }
  reset.addEventListener('click', () => {
    filter.value = 'all';
    zone.value = 'utc';
    search.value = '';
    state.selection = null;
    changeZone();
    refresh();
  });
  search.addEventListener('input', refresh);
  filter.addEventListener('change', refresh);
  zone.addEventListener('change', changeZone);
  changeZone();
  refresh();
}

function initTeams(root) {
  if (!root) return;
  const region = one('#team-region', root);
  const search = one('#team-search', root);
  const reset = one('#team-reset', root);
  const output = one('#team-count', root);
  const empty = one('#team-empty', root);
  if (!region || !search || !reset) return;
  const records = many('.team-card', root).map(getTeamRecord);
  function refresh() {
    let count = 0;
    const query = search.value;
    const pick = region.value;
    for (const record of records) {
      const byRegion = pick === 'all' || record.region === pick;
      const visible = byRegion && matchesTerms(record.search, query);
      record.card.hidden = !visible;
      if (visible) count += 1;
    }
    announced(output, count, 'team', pick !== 'all' || Boolean(normal(query)));
    showEmpty(empty, count);
  }
  reset.addEventListener('click', () => {
    region.value = 'all';
    search.value = '';
    refresh();
  });
  search.addEventListener('input', refresh);
  region.addEventListener('change', refresh);
  refresh();
}

function initRules(root) {
  const items = root ? many('.rules-list details', root) : [];
  for (const item of items) {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      for (const sibling of items) {
        if (sibling !== item) {
          sibling.open = false;
        }
      }
    });
  }
}

function initEntryReset(entry) {
  if (!entry) return;
  const output = one('output', entry);
  const reset = one('#entry-reset', entry);
  const name = one('[name="team"]', entry);
  if (!output || !reset || !name) return;
  entry.addEventListener('submit', () => {
    reset.hidden = !normal(name.value);
  });
  reset.addEventListener('click', () => {
    entry.reset();
    output.value = '';
    output.textContent = '';
    reset.hidden = true;
    name.focus({preventScroll:true});
  });
}

function trackCurrentSections() {
  const nav = one('.masthead nav');
  if (!nav || !('IntersectionObserver' in window)) {
    return;
  }
  const controls = many('a[href^="#"]', nav);
  const entries = new Map();
  for (const control of controls) {
    const section = document.getElementById(control.getAttribute('href').slice(1));
    if (section) {
      entries.set(section, control);
    }
  }
  const ratios = new Map();
  function markActive(changes) {
    for (const change of changes) {
      ratios.set(change.target, change.intersectionRatio);
    }
    let top = null;
    let best = .12;
    for (const [section, ratio] of ratios) {
      if (ratio > best) {
        top = section;
        best = ratio;
      }
    }
    for (const [section, control] of entries) {
      if (section === top) {
        control.setAttribute('aria-current', 'location');
      } else {
        control.removeAttribute('aria-current');
      }
    }
  }
  const observer = new IntersectionObserver(markActive, {
    threshold: [0, .13, .25, .6]
  });
  for (const section of entries.keys()) {
    observer.observe(section);
  }
}

initSchedule(one('#schedule'));
initTeams(one('#teams'));
initRules(one('#rules'));
initEntryReset(form);
trackCurrentSections();
