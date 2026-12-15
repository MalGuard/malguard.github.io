import {icon} from './icons.mjs';

function byteInspector($, result) {
  $(result).attr('aria-live','polite').after(`
    <div class="mg-hex" hidden>
      <button type="button" class="copy-digest">${icon('copy')}Copy SHA-256</button>
      <output aria-live="polite"></output>
      <details>
        <summary>Inspect the 32 bytes</summary>
        <div aria-hidden="true" dir="ltr"></div>
        <label><span dir="ltr"></span>
          <input type="range" min="1" max="32" value="1" aria-label="Inspect a fingerprint byte">
        </label>
      </details>
    </div>`);
}

export function workbench($) {
  const panel=$('.mg-workspace').addClass('one-work');
  $('main').addClass('workbench workspace-page');
  panel.find('> .eyebrow,> .lede').remove();
  panel.find('h1').text('Workspace').wrap('<div class="one-top"></div>')
    .after('<a href="/results.html">Sample results '+icon('arrow')+'</a>');
  const grid=panel.find('.workspace-grid');
  grid.append($('#agent-guard').addClass('workspace-pane'));
  const nav=panel.find('.workspace-jumps');
  nav.find('[href="#assistant"]').text('Ask AI');
  nav.find('[href="#agent-guard"]').text('Agents');
  nav.find('a').each((_,a)=>{
    const key=$(a).attr('href').slice(1);
    $(a).prepend(icon(key)).attr('aria-controls',key);
    $('#'+key).attr({'aria-labelledby':key+'-heading',tabindex:'-1'}).find('h2').attr('id',key+'-heading');
  });
  nav.prepend('<div class="bench-brand"><img width="34" height="34" alt="" src="/assets/unified-web/malguard.svg">MalGuard</div>');
  nav.add(grid).wrapAll('<div class="one-console"></div>');

  $('#links .eyebrow,#files .eyebrow').html(icon('lock')+'On this device');
  $('#links h2').text('Check a link');
  $('#links h2+p').text('Inspect the address without opening it. The site’s content and reputation remain unknown.');
  $('#workspace-link-form').attr('novalidate','');
  $('#workspace-link-input').attr({placeholder:'Paste a link or domain','aria-describedby':'workspace-link-result',autocapitalize:'off',dir:'ltr'});
  $('#workspace-link-form button').text('Check link');
  $('#workspace-link-form label').after('<a class="one-example" href="#example-link">Try a sample</a>');
  $('#links .workspace-deep').text('Open Game Scam Guard').before(
    '<p class="next-step">Compare the hostname with the publisher’s official site before you sign in or download.</p>');
  $('#files h2').text('Fingerprint a file');
  $('#files h2+p').text('Calculate SHA-256 for a file up to 20 MiB. Your file stays in this browser.');
  $('#workspace-file').attr('aria-describedby','workspace-file-result');
  $('#workspace-fingerprint').text('Calculate SHA-256').insertAfter('#workspace-file');
  $('#workspace-file,#workspace-fingerprint').wrapAll('<div class="file-choice"></div>');
  $('#workspace-sample').text('Original · 49 bytes').after('<button type="button" class="btn a-action" id="workspace-short">Edited · 48 bytes</button>');
  $('.workspace-actions').attr({'role':'group','aria-label':'Compare a sample'}).prepend('<span>Try a sample</span>');
  $('#workspace-sample,#workspace-short').attr('aria-pressed','false');
  byteInspector($, '#workspace-file-result');
  $('#files .mg-hex').after(`<p class="file-note">The edited sample omits the final line break. Compare the two hashes to see how a single byte changes the result.</p>
    <a class="workspace-deep" href="/trust.html#compare-digests">Compare fingerprints ${icon('arrow')}</a>`);
  $('#mods h2').text('Inspect GTA V mods');
  $('#assistant h2').text('Ask about a check');
  $('#agent-guard h2').text('MalGuard for AI agents');
  $('#agent-guard h2+p').text('Try the permission simulation. The demo checks the requested action, folder and approval. It cannot grant real access.');
  $('#agent-guard a').before('<a href="/#agent-demo" class="a-action main">Try the demo</a> ').text('Development status');
}

export function tools($) {
  const page=$('main').addClass('workbench local-tools');
  page.find('.a-intro').remove();
  $('#link-inspector').insertBefore('#file-fingerprint');
  const link=$('#link-inspector');
  const file=$('#file-fingerprint');
  link.find('h2').replaceWith('<h1>Inspect a link</h1>');
  link.find('.badge').text('Browser tools');
  link.find('p').first().text('Look for unusual ports, embedded usernames and names that resemble gaming brands. Only the address is read.');
  link.find('label').text('Domain or web address');
  $('#inspectButton').after('<button type="button" class="btn a-action" id="tools-example">Try a sample</button>');
  $('#urlInput').attr({autocapitalize:'off',autocorrect:'off',dir:'ltr',placeholder:'example.org or a full link','aria-describedby':'urlResult'});
  $('#urlResult').attr('aria-live','polite').text('The link stays in this browser. No page is opened.');
  link.append('<a class="tool-jump" href="#file-fingerprint">Check a file '+icon('arrow')+'</a>');
  link.wrapInner('<div class="tool-copy"></div>').append(`
    <figure class="tool-loupe" aria-hidden="true">
      <img width="900" height="900" alt="" src="/assets/atlas/loupe.webp">
      <figcaption><span>Example host</span><bdi>example.org</bdi></figcaption>
    </figure>`);
  file.find('.badge').text('Local calculation');
  file.find('h2').text('Fingerprint a file');
  file.find('p').first().text('Choose a file up to 512 MiB to calculate its SHA-256 here. Compare the result with a trusted publisher’s hash.');
  file.append('<a class="tool-jump" href="/trust.html#compare-digests">Compare fingerprints '+icon('arrow')+'</a>');
  file.wrapInner('<div class="tool-copy"></div>').append(`
    <figure class="tool-file"><img alt="" width="640" height="640" loading="lazy" src="/assets/atlas/mods.webp"></figure>`);
  byteInspector($,'#hashResult');
  $('.notice').text('A matching fingerprint confirms that the bytes agree. It cannot tell you whether a file is safe.');
  $('#deeper-analysis h2').text('Checking a GTA V mod?');
  $('#deeper-analysis .section-head p').text('Explore static checks for supported GTA V mods in the Windows preview.');
}
