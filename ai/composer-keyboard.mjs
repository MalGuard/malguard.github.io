// iOS often resizes only the visual viewport, not the document behind it.
export function composerKeyboardOffset({layoutHeight,visibleHeight,visibleTop,scale=1,bottom,previousLift=0,focused,touch}){
 if(!focused||!touch||Math.abs(scale-1)>.02||layoutHeight-visibleHeight<100)return 0;
 return Math.max(0,Math.ceil(bottom+previousLift-(visibleTop+visibleHeight-8)));
}
export function keepComposerAboveKeyboard({win=window,doc=document,viewport=win.visualViewport,touch=win.matchMedia('(any-pointer: coarse)')}={}){
 const area=doc.querySelector('.composer-area'),editor=doc.getElementById('message'),form=doc.getElementById('composer');
 if(!viewport||!area||!editor||!form)return;
 let pending=0,lift=0,keyboard=false;
 const update=()=>{
  pending=0;
  const layoutHeight=doc.documentElement.clientHeight,visibleHeight=viewport.height,visibleTop=viewport.offsetTop,scale=viewport.scale,focused=doc.activeElement===editor;
  const active=focused&&touch.matches&&Math.abs(scale-1)<=.02&&layoutHeight-visibleHeight>=100;
  if(active!==keyboard){
   keyboard=active;area.toggleAttribute('data-soft-keyboard',active);
  }
  if(active)area.style.setProperty('--mg-keyboard-visible-height',visibleHeight+'px');
  else area.style.removeProperty('--mg-keyboard-visible-height');
  const next=active?composerKeyboardOffset({layoutHeight,visibleHeight,visibleTop,scale,bottom:form.getBoundingClientRect().bottom,previousLift:lift,focused,touch:touch.matches}):0;
  if(next!==lift){lift=next;if(lift)area.style.setProperty('--mg-composer-lift',lift+'px');else area.style.removeProperty('--mg-composer-lift');}
 };
 const schedule=()=>{if(!pending)pending=win.requestAnimationFrame(update);};
 viewport.addEventListener('resize',schedule,{passive:true});viewport.addEventListener('scroll',schedule,{passive:true});
 win.addEventListener('resize',schedule,{passive:true});win.addEventListener('scroll',schedule,{passive:true});
 editor.addEventListener('focus',schedule);editor.addEventListener('blur',schedule);editor.addEventListener('input',schedule);
 if(win.ResizeObserver)new win.ResizeObserver(schedule).observe(form);
 schedule();
}
