import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../assets/precision/shared-card-videos.js',import.meta.url),'utf8');
function fixture({reduced=false,saveData=false,hidden=false}={}){
 const listeners={},mediaListeners={},buttonListeners={};
 const button={addEventListener:(event,fn)=>buttonListeners[event]=fn,setAttribute(){}};
 const card={};
 const video={paused:true,preload:'none',loads:0,plays:0,muted:true,closest:selector=>selector.includes('art')?{querySelector:()=>button}:card,addEventListener(){},load(){this.loads++},pause(){this.paused=true},play(){this.plays++;this.paused=false;return Promise.resolve()}};
 const media={matches:reduced,addEventListener:(event,fn)=>mediaListeners[event]=fn};
 const document={hidden,querySelectorAll:()=>[video],addEventListener:(event,fn)=>listeners[event]=fn};
 const navigator={connection:{saveData}};
 const callbacks=[];
 runInNewContext(source,{document,navigator,matchMedia:()=>media,window:{},setTimeout:fn=>{callbacks.push(fn);return callbacks.length},clearTimeout(){}});
 return {video,media,document,listeners,mediaListeners,buttonListeners,callbacks};
}
test('reduced motion, data saver and hidden page defer media initialization',()=>{
 for(const option of [{reduced:true},{saveData:true},{hidden:true}]){
  const f=fixture(option);assert.equal(f.video.preload,'none');assert.equal(f.video.loads,0);assert.equal(f.video.plays,0);
 }
});
test('normal motion preserves early buffering without duplicate loads',()=>{
 const f=fixture();assert.equal(f.video.loads,1);assert.equal(f.video.preload,'auto');f.callbacks.at(-1)();assert.equal(f.video.plays,1);assert.equal(f.video.loads,1);
});
test('explicit playback remains available with reduced motion and saves no duplicate loads',()=>{
 const f=fixture({reduced:true});f.buttonListeners.click();assert.equal(f.video.loads,1);assert.equal(f.video.plays,1);f.buttonListeners.click();assert.equal(f.video.paused,true);f.buttonListeners.click();assert.equal(f.video.loads,1);assert.equal(f.video.plays,2);
});
test('changing to reduced motion pauses automatic playback',()=>{
 const f=fixture();f.callbacks.at(-1)();assert.equal(f.video.paused,false);f.media.matches=true;f.mediaListeners.change();assert.equal(f.video.paused,true);
});
