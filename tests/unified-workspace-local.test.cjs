const {test}=require('node:test');
const assert=require('node:assert/strict');
const {inspect}=require('../assets/unified-web/link-check.js');
const {fingerprint,SAMPLE,MAX_BYTES}=require('../assets/unified-web/workspace.js');
const {webcrypto,createHash}=require('node:crypto');
test('the link check works on actual user-provided address text and flags HTTP',()=>{
 assert.equal(inspect('https://malguard.site').checks.filter(c=>c.ok).length,3);
 assert.equal(inspect('http://malguard.site').checks[0].ok,false);
 assert.equal(inspect('not a link').checks.length,0);
});
test('sample and arbitrary file checks produce real SHA-256 locally',async()=>{
 for(const value of [SAMPLE,'abc','']) {
  assert.equal(await fingerprint(new TextEncoder().encode(value),webcrypto),createHash('sha256').update(value).digest('hex'));
 }
});
test('fingerprint is bounded and fails closed if cryptography is unavailable',async()=>{
 await assert.rejects(fingerprint(new Uint8Array(MAX_BYTES+1),webcrypto),/20 MiB/);
 await assert.rejects(fingerprint(new Uint8Array(),null),/unavailable/);
});
