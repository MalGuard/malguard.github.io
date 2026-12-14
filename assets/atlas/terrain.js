/* Each summit represents one structural rule, never a risk score. */
(() => {
  const panel=document.querySelector('.terrain');
  if(!panel) return;
  const canvas=panel.querySelector('canvas'), ctx=canvas.getContext('2d');
  if(!ctx)return;
  const labels=[...panel.querySelectorAll('[data-peak]')];
  const note=panel.querySelector('output');
  const samples=['http://example.org','https://example.org','https://player@example.org','https://192.0.2.1'];
  const peaks=[[8,28,0],[14,14,2],[29,9,1]];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let sample=0,selected=-1,report;
  let heights=[0,0,0];
  const anchors=[];
  const cells=[];
  for(let x=0;x<=40;x+=.5)for(let y=0;y<=40;y+=.5){
    const dx=x-20,dy=y-20;
    const wave=6*Math.sin(.29*x-.38*y)+4*Math.cos(.4*x+.28*y);
    const noise=(Math.cos(x*61.51+y*193.38)*1783)%1;
    const base=13+wave+1.25*noise;
    const weights=peaks.map(([i,j])=>Math.exp(-((x-i)**2+(y-j)**2)/53));
    cells.push({x:340+(x-y)*7.65,y:165+(x+y)*3.5,base,weights,noise,
      edge:Math.min(20-Math.abs(dx),20-Math.abs(dy))});
  }
  cells.sort((a,b)=>a.y-b.y);
  function paint() {
    const dark=document.documentElement.dataset.theme==='dark';
    ctx.setTransform(canvas.width/680,0,0,canvas.height/494,0,0);
    ctx.clearRect(0,0,680,494);
    ctx.lineWidth=1;
    ctx.strokeStyle=dark?'#8dc0b44d':'#51786a44';
    for(let i=0;i<2;i++){
      const y=159+i*12;
      ctx.beginPath();ctx.moveTo(340,y);ctx.lineTo(13,y+150);ctx.lineTo(340,y+300);ctx.lineTo(667,y+150);ctx.closePath();ctx.stroke();
    }
    function face(x,y,w,h,depth,tone){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y-h);ctx.lineTo(x+w,y-h+depth);ctx.lineTo(x,y+depth);ctx.closePath();
      ctx.fillStyle=tone;ctx.fill();
    }
    const tips=[0,0,0];
    ctx.lineWidth=.55;
    for(const cell of cells){
      const {x,y,base,weights,noise,edge}=cell;
      const weight=Math.max(...weights),peak=weights.indexOf(weight);
      const signal=report.checks[peaks[peak][2]];
      const rise=weights.reduce((sum,w,k)=>sum+w*heights[k],0);
      const z= Math.max(2,base+rise);
      const top=y-z;
      tips[peak]=Math.max(tips[peak],z);
      const active=selected<0||selected===peak;
      const warning=signal&&!signal.ok;
      const heat=warning?Math.min(1,Math.max(0,(weight-.59)*3)):0;
      const hue=173+10*Math.cos(.012*x)-19*weight;
      const amount=32+Math.sin(.044*cell.y)*5+noise*3+weight*34;
      const alpha=active?1:.33;
      ctx.globalAlpha=alpha;
      const light=dark?4:0;
      const width=edge<1?2.45:3.68;
      const h=width*.46;
      const a=amount+light;
      const tone=(v,s=69)=>'hsl('+Math.round(heat>.5?29:hue)+','+Math.round((heat>.5?91:s)*(1-2.6*heat*(1-heat)))+'%,'+Math.round(v+heat*(1-heat)*37)+'%)';
      face(x,top+h,-width,h,z,tone(a-12));
      face(x,top+h,width,h,z,tone(a-21));
      ctx.beginPath();ctx.moveTo(x,top-h);ctx.lineTo(x+width,top);ctx.lineTo(x,top+h);ctx.lineTo(x-width,top);ctx.closePath();
      ctx.fillStyle=tone(a+12+Math.cos((x-y)*.018)*9,50+weight*23);ctx.fill();
      ctx.strokeStyle=dark?'#befffa40':'#f6fff985';ctx.stroke();
    }
    ctx.globalAlpha=1;
    for(const [k,[i,j,id]] of peaks.entries()){
      const x=340+(i-j)*7.65,y=165+(i+j)*3.5-tips[k]-4;
      anchors[k]={x,y};
      const tx=[102,340,578][k],ty=[110,49,110][k];
      ctx.strokeStyle=dark?'#b8e3d6':'#2c6054';ctx.lineWidth=1.35;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-18);ctx.lineTo(tx,ty+12);ctx.lineTo(tx,ty);ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,12,0,2*Math.PI);
      ctx.strokeStyle=dark?'#fff9':'#163f386e';ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,6,0,2*Math.PI);
      ctx.fillStyle=report.checks[id].ok?'#00694a':'#b44007';ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke();
    }
  }
  function describe(){
    const detail=selected<0?'':report.checks[peaks[selected][2]].detail;
    note.textContent=detail?detail+' Height does not measure risk.':(sample>=0?'Sample · '+samples[sample]:report.summary);
    labels.forEach((b,k)=>b.setAttribute('aria-pressed',String(selected===k)));
  }
  function update(data){
    report=data;
    selected=-1;
    const previous=heights;
    heights=peaks.map(([, ,id],k)=>{
      const check=data.checks[id];
      labels[k].classList.toggle('review',!check.ok);
      labels[k].querySelector('span').textContent=check.ok?'Pass':'Review';
      return [81,145,111][k]+(check.ok?0:32);
    });
    describe();
    if(sample>=0) document.querySelector('#quick-sample').dataset.addressExample=samples[sample];
    else document.querySelector('#quick-sample').removeAttribute('data-address-example');
    paint();
    if(!reduced.matches && previous[0] && heights.some((v,i)=>v!==previous[i])){
      canvas.animate([{opacity:.63,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
    }
  }
  function nearest(event){
    const bounds=canvas.getBoundingClientRect();
    const x=(event.clientX-bounds.left)*680/bounds.width;
    const y=(event.clientY-bounds.top)*494/bounds.height;
    return anchors.findIndex(a=>Math.hypot(x-a.x,y-a.y-23)<78);
  }
  canvas.addEventListener('pointermove',event=>{canvas.style.cursor=nearest(event)<0?'default':'pointer'});
  canvas.addEventListener('click',event=>{labels[nearest(event)]?.click()});
  labels.forEach((b,k)=>b.onclick=()=>{selected=selected===k?-1:k;describe();paint()});
  const show=()=>update(window.MalGuardLinkPreview.inspect(samples[sample]));
  panel.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
    const input=document.querySelector('#quick-url');
    const sync=sample>=0&&input.value===samples[sample]&&!document.querySelector('#quick-output').hidden;
    sample=sample<0?0:(sample+samples.length+Number(b.dataset.step))%samples.length;
    if(sync){
      input.value=samples[sample];
      input.form.requestSubmit();
    }else show();
  });
  document.querySelector('.quick-check').addEventListener('address-result',e=>{
    if(!e.detail?.checks.length){sample=0;show();return}
    sample=samples.indexOf(document.querySelector('#quick-url').value.trim());
    update(e.detail);
  });
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  show();
})();
