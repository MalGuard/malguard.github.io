import test from 'node:test';
import assert from 'node:assert/strict';
import {composerKeyboardOffset} from '../ai/composer-keyboard.mjs';
const mobile={layoutHeight:844,visibleHeight:511,visibleTop:12,scale:1,bottom:750,focused:true,touch:true};
test('moves the focused touch composer just above the occluding keyboard',()=>{
 assert.equal(composerKeyboardOffset(mobile),235);
 assert.equal(composerKeyboardOffset({...mobile,bottom:515,previousLift:235}),235);
 assert.equal(composerKeyboardOffset({...mobile,bottom:485}),0);
});
test('uses the visual viewport scroll offset and removes stale lift after native scrolling',()=>{
 assert.equal(composerKeyboardOffset({...mobile,visibleTop:56}),191);
 assert.equal(composerKeyboardOffset({...mobile,bottom:290,previousLift:224}),0);
});
test('does not alter desktop, unfocused, zoomed or closed-keyboard composers',()=>{
 for(const patch of [{focused:false},{touch:false},{scale:1.5},{visibleHeight:798},{visibleHeight:844}])assert.equal(composerKeyboardOffset({...mobile,...patch,previousLift:235}),0);
});
