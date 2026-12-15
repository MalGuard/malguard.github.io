import {icon} from './icons.mjs';

const layers = [
  ['action','Action','What does the agent want to do?','The sample policy recognizes two actions, reading a file and drafting text.'],
  ['scope','Scope','Which files can it reach?','Only the sample folder is in scope. Approval cannot override that boundary.'],
  ['approval','Approval','Does it need permission?','Reading a file requires approval. Drafting text inside the sample folder does not.']
];

function layer([id,label,title,description]) {
  return `<div class="agent-point point-${id}">
    <button type="button" aria-controls="layer-${id}" aria-expanded="false">
      <span>${label}</span><i aria-hidden="true"></i>
    </button>
    <div id="layer-${id}" hidden><strong>${title}</strong><p>${description}</p></div>
  </div>`;
}

export function agentIntro($){
  $('head').append('<link rel="stylesheet" href="/assets/atlas/agent.css"><script defer src="/assets/atlas/agent.js"></script>');
  return `<section class="a-hero" id="agent-guard" aria-labelledby="hero-title">
    <div class="agent-lead a-wrap">
      <div class="agent-message">
        <p class="agent-status">In development</p>
        <h1 class="a-title" id="hero-title">Security for<br><em>AI agents.</em></h1>
        <p class="agent-copy">Try a sample request to see how MalGuard would limit file access and require your approval.</p>
        <div class="agent-actions">
          <a class="a-action main" href="#agent-demo">${icon('play')}Try the demo</a>
          <a class="agent-tools" href="#browser-tools">Explore tools ${icon('arrow')}</a>
        </div>
      </div>
      <div class="agent-model" role="group" aria-label="Explore the three layers of the sample policy">
        <picture><source media="(max-width:760px)" srcset="/assets/atlas/agent-stack-small.webp">
          <img width="1280" height="1280" alt="" fetchpriority="high" src="/assets/atlas/agent-stack.webp">
        </picture>
        ${layers.map(layer).join('')}
      </div>
    </div>
  </section>`;
}

function choice(id, label, options) {
  return `<fieldset>
    <legend>${label}</legend>
    <div>${options.map(([value,text],i)=>`<label>
      <input type="radio" name="${id}" value="${value}" ${i===0?'checked':''}>
      <span>${text}</span>
    </label>`).join('')}</div>
  </fieldset>`;
}

export function agentDemo(){
  return `<section class="agent-lab a-wrap" id="agent-demo" aria-labelledby="demo-heading" tabindex="-1">
    <header>
      <div><p class="signal-label">Interactive simulation</p>
        <h2 id="demo-heading">Would it be allowed?</h2>
      </div>
      <p>Change the request to test the sample policy. This demo runs in your browser. It never opens a file or controls a real agent.</p>
    </header>
    <div class="policy-console">
      <div class="policy-request">
        <h3>${icon('agent-guard')}Agent request<span class="agent-glance" aria-hidden="true"></span></h3>
        ${choice('operation','Action',[['read','Read file'],['draft','Draft text']])}
        ${choice('target','Target folder',[['outside-preview','Outside scope'],['local-preview','In scope']])}
        ${choice('approval','User approval',[['no','Missing'],['yes','Granted']])}
        <button type="button" class="policy-reset">${icon('reset')}Reset sample</button>
      </div>
      <div class="policy-report">
        <div class="policy-summary">
          <h3>Policy decision</h3><span>Simulation</span>
        </div>
        <div class="policy-flow" aria-hidden="true">
          ${layers.map(([id,label],i)=>`<div><i>${icon(['files','folder','lock'][i])}</i>${label}</div>`).join('')}
          <div><i>${icon('agent-guard')}</i>Decision</div>
        </div>
        <div role="status" aria-atomic="true">
          <h4 id="policy-verdict"></h4>
          <p id="policy-reason">Enable JavaScript to run the simulation.</p>
        </div>
        <details class="policy-explain">
          <summary>View all checks</summary><ul></ul>
        </details>
      </div>
    </div>
    <div class="agent-context">
      <p>MalGuard, previously called Agent Guard, is in development. Live enforcement is unavailable.</p>
      <a href="/products.html#agent-guard">Development status ${icon('arrow')}</a>
    </div>
  </section>`;
}
