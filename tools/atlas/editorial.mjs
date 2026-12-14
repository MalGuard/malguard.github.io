// Alternate reading, product and tool layouts without moving interactive elements out of their forms.
const subjects = {
  'docs':'pages','support':'pages','privacy':'agent','security-evidence':'lens','trust':'agent',
  'labs':'orbit','about':'orbit','press':'pages','download':'mods','tools':'lens'
};

export function editorial($, page) {
  const name=page.replace(/\.html$/,'');
  const main=$('main').first();
  if (!main.length) return;
  if (subjects[name]) main.addClass('edition');
  const opener=main.find('.a-spread:not(.a-with-object)').first();
  const research=name.startsWith('research/');
  if(opener.length && !opener.hasClass('a-with-object') && !opener.find('form').length) {
    const subject=/link|url/.test(name)?'links':/signature|code|download|mod|gta/.test(name)?'mods':/privacy|policy|security|trust/.test(name)?'agent':research?'lens':'pages';
    opener.addClass('a-with-object').append(
      $('<div class="a-illustration" aria-hidden="true"><img width="800" height="800" alt="" decoding="async"></div>')
        .find('img').attr('src','/assets/atlas/'+subject+'.webp').end()
    );
  }
  if(research && main.hasClass('a-article')) {
    main.addClass('story');
    main.find('.a-spread .a-illustration').addClass('macro');
  }
  // An article finder in the actual collection, independent of global navigation search.
  if (['docs','labs','support','security-evidence'].includes(name) && main.find('.a-list article').length>2) {
    main.addClass('directory');
    const finder=$('<search class="mg-finder"><label for="mg-filter">Find a topic</label><input id="mg-filter" type="search" autocomplete="off" placeholder="Search this page"><output for="mg-filter"></output></search>');
    main.find('.a-intro').after(finder);
    main.find('.a-list article').attr('data-topic','');
  }
  if (name==='tools'||name==='workspace/index') {
    main.addClass('workbench');
    main.find('.a-tools').children().slice(0,2).each((_,e)=>{
      const card=$(e);
      const file=card.find('input[type=file]').length;
      const image=$('<img loading="lazy" alt="" class="mg-symbol" width="160" height="144">');
      card.prepend(image.attr('src','/assets/atlas/studio/'+(file?'file':'link')+'.webp'));
    });
    main.find('#workspace-file-result,#hashResult').after('<div hidden class="mg-hex" dir="ltr"><div aria-hidden="true"></div><label>SHA-256 · <span></span><input type="range" min="1" max="32" value="1" aria-label="Inspect a fingerprint byte"></label></div>');
  }
  if(name==='workspace/index') {
    $('#assistant .eyebrow').text('Site assistant');
    $('#assistant p:not(.eyebrow)').text('Ask about your next step in English or Persian. No account needed.');
    $('#assistant a').first().attr({'data-ask':'','aria-haspopup':'dialog'}).text('Ask AI');
  }
  if(name==='trust') {
    const compare=$('<section class="mg-verify"><div><h2>Do the fingerprints match?</h2><p>Compare a published SHA-256 with the one from your file. Both values stay here. Matching bytes alone cannot establish that a download is safe.</p><a href="/workspace/#files">Get a file fingerprint</a></div><div><label>Published SHA-256<input spellcheck="false" autocomplete="off" maxlength="96" dir="ltr"></label><label>Your file’s SHA-256<input spellcheck="false" autocomplete="off" maxlength="96" dir="ltr"></label><output>Enter both values to compare.</output></div></section>');
    main.find('.a-intro').after(compare);
  }
  if(name==='products'){
    main.find('.a-collection article#agent-guard, .a-collection article:last-child').addClass('a-wide');
    main.find('.a-help-row .a-label').text('Site assistant');
  }
  const link=main.find('.mg-jump');
  if (link.length && (!link.find('a').length || main.find('.workspace-jumps').length)) link.remove();
}
