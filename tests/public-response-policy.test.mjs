import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const config=JSON.parse(read('vercel.json'));
const headers=source=>Object.fromEntries((config.headers.find(x=>x.source===source)?.headers||[]).map(h=>[h.key.toLowerCase(),h.value]));
test('HTTPS response baseline covers all public routes without unverified subdomain preload',()=>{
 assert.equal(headers('/(.*)')['strict-transport-security'],'max-age=63072000');
 for(const route of config.headers)assert.ok(route.headers.filter(h=>h.key.toLowerCase()==='strict-transport-security').length<=1);
});
test('public documents only declare the canonical origin',()=>{
 for(const route of ['/','/index.html'])assert.equal(headers(route)['access-control-allow-origin'],'https://malguard.site');
});
test('unreleased preview is excluded from production inventory, builds and public navigation',()=>{
 const inventory=JSON.parse(read('tests/unified-source-inventory.json'));
 assert.equal(inventory.publicRouteCount,inventory.routes.length);
 assert.ok(!inventory.routes.some(r=>r.path.startsWith('ios-preview/')));
 for(const path of ['about.html','tools.html','assets/contextual-header.js'])assert.ok(!read(path).includes('/ios-preview/'),path);
 assert.ok(!read('.github/workflows/static.yml').includes('cp -R ios-preview'));
 assert.ok(read('.github/workflows/static.yml').includes('test ! -e _site/ios-preview'));
 assert.ok(read('.github/workflows/experience-validation.yml').includes('test ! -e _site/ios-preview'));
 assert.doesNotMatch(read('robots.txt'),/^Disallow:\s*\/ios-preview\//m);
 assert.match(read('ios-preview/index.html'),/<meta name="robots" content="noindex,nofollow">/);
 assert.equal(headers('/ios-preview/(.*)')['x-robots-tag'],'noindex, nofollow, noarchive');
});
test('existing restrictive AI policy remains intact',()=>{
 const policy=headers('/ai/(.*)')['content-security-policy'];
 assert.match(policy,/script-src 'self' 'wasm-unsafe-eval';/);
 assert.match(policy,/style-src 'self';/);
 assert.match(policy,/frame-ancestors 'none'/);
 assert.match(policy,/object-src 'none'/);
});

test('retired administrator entry is outside the public inventory',()=>{
 const inventory=JSON.parse(read('tests/unified-source-inventory.json'));
 assert.ok(!inventory.routes.some(r=>r.surface==='Private console'));
 assert.ok(read('tools/build-public-site.py').includes('retire-public-admin.py'));
 assert.ok(read('.github/workflows/static.yml').includes('python3 tools/retire-public-admin.py _site'));
});

test('homepage style policy excludes unsafe-inline while preserving existing script restrictions',()=>{
 const baseline=headers('/(.*)')['content-security-policy'];
 for(const path of ['/','/index.html'])assert.equal(headers(path)['content-security-policy'],baseline.replace("style-src 'self' 'unsafe-inline';","style-src 'self';"));
 for(const path of ['tools/build-public-site.py','.github/workflows/static.yml'])assert.ok(read(path).includes('externalize-home-styles.py'));
});

test('About and Founder use the homepage policy and an external stylesheet',()=>{
 const source='/:page(about|founder).html';
 const policy=headers(source);
 assert.deepEqual(policy,headers('/index.html'));
 assert.equal(policy['access-control-allow-origin'],'https://malguard.site');
 assert.match(policy['content-security-policy'],/style-src 'self';/);
 const css=read('assets/precision/profile-pages.css');
 const hero=read('assets/malguard-unified.js');
 assert.doesNotMatch(hero,/class="mg-art-frame"\s+style=/);
 assert.match(hero,/frame\.style\.setProperty\("--i",String\(index\)\)/);
 for(const page of ['about','founder']){
  const html=read(page+'.html');
  assert.doesNotMatch(html,/<style\b|<[^<>]+\sstyle\s*=/i,page);
  assert.match(html,/<link rel="stylesheet" href="\/assets\/precision\/profile-pages\.css">/);
  const layout=page==='about'?'about-founder-layout':'founder-profile-layout';
  assert.ok(html.includes('class="'+layout+'"'),page);
  assert.ok(css.includes('.'+layout+' {'),page);
 }
});
