from pathlib import Path
import re
root = Path(__file__).resolve().parents[1]
home = (root / 'index.html').read_text()
assert re.search(r'href="/workspace/"[^>]*>Open MalGuard', home), 'missing unified homepage entry'
products = (root / 'products.html').read_text()
assert 'href="/workspace/"' in products
workspace = (root / 'workspace/index.html').read_text()
for part in ('links','files','mods','assistant','agent-guard'):
    assert f'id="{part}"' in workspace
for route in ('/ai/','/game-scam-guard/','/download.html'):
    assert f'href="{route}"' in workspace
for page in (home,products,workspace):
    assert 'Private MalGuard design preview' not in page
    assert 'data-tone="day"' in page
ai = (root / 'ai/index.html').read_text()
assert '/assets/unified-web/account.css' in ai
assert 'id="entry-signin"' in ai and 'id="entry-signup"' in ai
print('PASS: unified homepage, product compatibility, workspace, original account buttons')
