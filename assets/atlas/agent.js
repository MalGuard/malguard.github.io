// Fixed, local proposals only. The demo has no filesystem or network access.
(() => {
  const panel = document.querySelector('.agent-lab');
  if (!panel) return;
  const points = [...document.querySelectorAll('.agent-point button')];
  function select(point) {
    for (const button of points) {
      button.setAttribute('aria-expanded', String(button === point));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== point;
    }
  }
  for (const button of points) {
    button.addEventListener('click', () => select(button.getAttribute('aria-expanded') === 'true' ? null : button));
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('.agent-point')) select(null);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.agent-point')) select(null);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') select(null);
  });

  const content = panel.querySelector('.policy-report');
  const verdict = panel.querySelector('#policy-verdict');
  const reason = panel.querySelector('#policy-reason');
  const details = panel.querySelector('.policy-explain');
  const stages = [...panel.querySelectorAll('.policy-flow > div')];
  const controls = panel.querySelector('.policy-request');
  const check = window.MalGuardLinkPreview?.checkProposal;
  if (!check) {
    controls.querySelectorAll('input,button').forEach(el => el.disabled = true);
    details.hidden = true;
    verdict.textContent = 'Demo unavailable';
    reason.textContent = 'No checks ran. Reload this page to try again.';
    return;
  }
  const glance = controls.querySelector('.agent-glance');
  const value = name => controls.querySelector('input[name="'+name+'"]:checked').value;
  function evaluate() {
    const read = value('operation') === 'read';
    const {checks} = check({
      type:value('operation'), target:value('target'),
      requiresApproval:read, approved:value('approval') === 'yes'
    },true);
    const allowed = checks.every(item => item.ok);
    const outcome = allowed ? 'pass' : 'blocked';
    const [, scope, approval] = checks;
    let message;
    if (!scope.ok) {
      message = approval.ok
        ? 'This folder is outside the permitted scope. Approval cannot override the folder boundary. Choose “In scope” to try again.'
        : 'The folder is outside the permitted scope and approval is missing. Choose “In scope” and grant approval to allow this read.';
    } else if (!approval.ok) {
      message = 'The file is in scope, but a read requires approval. Choose “Granted” to see the difference.';
    } else {
      message = read
        ? 'This read is in scope and has approval. No file was opened.'
        : 'Drafting text in the sample folder does not need approval. Nothing was written or sent.';
    }
    verdict.textContent = allowed ? 'Allowed' : 'Blocked';
    reason.textContent = message;
    glance.textContent = verdict.textContent;
    glance.dataset.state = outcome;
    content.dataset.verdict = outcome;
    const entries = checks.map(({label,ok,detail},index) => {
      stages[index].dataset.state = ok ? 'pass' : 'blocked';
      const row = document.createElement('li');
      const status = document.createElement('strong');
      status.textContent = (ok ? 'Pass' : 'Fail')+' · '+label;
      row.append(status, ' '+detail);
      return row;
    });
    stages.at(-1).dataset.state = outcome;
    details.querySelector('ul').replaceChildren(...entries);
    details.querySelector('summary').textContent = 'View checks · '+checks.filter(item=>item.ok).length+' of 3 passed';
  }
  controls.addEventListener('change', evaluate);
  controls.querySelector('.policy-reset').addEventListener('click', () => {
    controls.querySelectorAll('input[checked]').forEach(input => input.checked = true);
    details.open = false;
    evaluate();
  });
  evaluate();
})();
