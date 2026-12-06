"""Build the static Pages artifact from the reviewed explicit public boundary."""
from pathlib import Path
import json,os,re,shutil,subprocess,sys
root=Path(__file__).resolve().parents[1]
# Pages providers may invoke this script directly; produce both app bundles first.
npm=shutil.which('npm.cmd' if sys.platform == 'win32' else 'npm')
if not npm: raise RuntimeError('npm is required to build the public applications')
for target in ('build:ai','build:game-scam-guard'):
 subprocess.run([npm,'run',target],cwd=root,check=True)
subprocess.run([sys.executable,str(root/'tests/validate-site.py')],check=True)
out=root/'_site'
if out.exists():shutil.rmtree(out)
out.mkdir()
routes=json.loads((root/'tests/unified-source-inventory.json').read_text())['routes']
for record in routes:
 p=Path(record['path']);(out/p).parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/p,out/p)
for name in ['robots.txt','sitemap.xml','llms.txt','favicon.ico','favicon-96.png','favicon-192.png','og-image-blue.png','og-image.png','favicon-blue-96.png','favicon-blue-192.png','apple-touch-icon-blue.png']:
 shutil.copy2(root/name,out/name)
for name in ['assets','release','data','research','demos']:
 shutil.copytree(root/name,out/name,dirs_exist_ok=True)
(out/'.well-known').mkdir(exist_ok=True)
shutil.copy2(root/'.well-known/security.txt',out/'.well-known/security.txt')
shutil.copytree(root/'services/game-scam-guard/dist',out/'game-scam-guard')
guard_home=out/'game-scam-guard/index.html'
guard_doc=guard_home.read_text(encoding='utf-8')
guard_home.write_text(guard_doc.replace('</head>','<link rel="stylesheet" href="/assets/editorial/claude-style.css?v=phosphor-release"></head>',1),encoding='utf-8')

shutil.copytree(root/'ai',out/'ai')
subprocess.run(['node',str(root/'tools/bundle-ai-entry.mjs'),str(out/'ai')],cwd=root,check=True)
shutil.copytree(root/'code-preview',out/'code-preview')
subprocess.run([sys.executable,str(root/'tools/retire-public-admin.py'),str(out)],check=True)
subprocess.run([sys.executable,str(root/'tools/externalize-home-styles.py'),str(out)],check=True)
# Preserve the standalone preview added to main while this feature was developed.
shutil.copy2(root/'malguard-ai-motion.html',out/'malguard-ai-motion.html')
subprocess.run([sys.executable,str(root/'tools/apply-shared-header.py'),str(out)],check=True)
subprocess.run([sys.executable,str(root/'tools/optimize-public-entry.py'),str(out)],check=True)
for forbidden in ['services','api','private-download-service','tests','tools','.git','node_modules','agent-runtime-test-v1','malware-ai-preview-v02','ios-preview',"console-8d42b69fda13705cc47a.html",'assets/site-entry.js']:
 assert not (out/forbidden).exists(),forbidden+' must never be a Pages artifact'
release=json.loads((root/'release/malguard-current-release.json').read_text())
assert sorted(out.rglob('*.exe'))==[out/release['serviceUrl'].lstrip('/')], 'Only the reviewed public installer may ship'
# The public website uses still previews and written guides only. Preserve the
# original source media for authors, but exclude it from the deployed site.
video_formats={'.mp4','.webm','.mov','.ogv','.avi','.m4v','.mkv','.mpeg','.mpg'}
excluded=[p for p in out.rglob('*') if p.is_file() and p.suffix.lower() in video_formats]
for media in excluded:
 media.unlink()
(out/'assets/precision/ai-platform-video.js').unlink(missing_ok=True)
for page in out.rglob('*.html'):
 html=page.read_text(encoding='utf-8')
 assert not re.search(r'<video\b|\b(?:src|href)\s*=\s*["\'][^"\']+\.(?:mp4|webm|mov|ogv|avi|m4v|mkv|mpeg|mpg)(?=[?"\'])',html,re.I), f'Video reference in {page}'
print(f'PASS static media: excluded {len(excluded)} video files; public HTML has no video references.')

# Cloudflare Pages rejects assets above 25 MiB. The reviewed installer stays on
# the official GitHub Pages origin; Cloudflare builds redirect its exact URL.
if os.environ.get('CF_PAGES') == '1':
 installer=out/release['serviceUrl'].lstrip('/')
 installer.unlink()
 (out/'_redirects').write_text(release['serviceUrl']+' https://malguard.site'+release['serviceUrl']+' 302\n',encoding='utf-8')
 print('Cloudflare: public installer redirects to the official GitHub Pages origin.')
print(f'PASS build: {len(routes)} public HTML routes; public assets only; server and test sources excluded.')
