"""Confirm Pages serves the exact reviewed production documents and assets."""
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import URLError
from hashlib import sha256
import os, time
root = Path(__file__).resolve().parents[1]
base = "https://malguard.site/"
import json
paths=[r['path'] for r in json.loads((root/'tests/unified-source-inventory.json').read_text())['routes']]
paths += [str(p.relative_to(root)) for p in (root/'ai').rglob('*') if p.is_file()]
paths += ['assets/ai/local-worker.js']
paths += [str(p.relative_to(root)) for p in (root/'assets/unified-web').rglob('*') if p.is_file()]
paths += ['assets/malguard-unified.css','assets/malguard-unified.js','assets/contextual-header.js','assets/i18n.mjs','assets/public-release.mjs','assets/public-release-model.mjs','release/malguard-current-release.json','release/malguard-release-history.json']
paths += [str(p.relative_to(root)) for p in (root/'assets/fusion').rglob('*') if p.is_file()]
paths += ['assets/secure-forms.css','assets/secure-forms.js','assets/report-form.js','assets/report-proof.worker.js','assets/phone-country.js','assets/i18n-catalog.mjs','assets/flags/US.svg','assets/flags/IR.svg','assets/flags/AF.svg']
paths += ['robots.txt','sitemap.xml','llms.txt','og-image-blue.png','og-image.png','favicon.ico','favicon-blue-96.png','favicon-blue-192.png','apple-touch-icon-blue.png']
paths += ['release/MalGuard-Setup-x64.exe','release/MalGuard-Setup-x64.exe.sha256']
revision = os.environ["GITHUB_SHA"]
for path in paths:
    reviewed = root / '_site' / path if path == 'index.html' else root / path
    expected = sha256(reviewed.read_bytes()).hexdigest()
    url = base + ("" if path == "index.html" else path) + "?verified=" + revision
    deadline = time.monotonic() + 45
    while True:
        try:
            request = Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "MalGuard-Pages-Verification"})
            with urlopen(request, timeout=15) as response:
                digest = sha256()
                received = 0
                for chunk in iter(lambda: response.read(1024 * 1024), b''):
                    received += len(chunk)
                    if received > reviewed.stat().st_size:
                        raise ValueError('Published file exceeds reviewed size')
                    digest.update(chunk)
                actual = digest.hexdigest()
            if actual == expected and received == reviewed.stat().st_size:
                print("PASS published", path)
                break
            error = "Content differs from reviewed checkout"
        except (URLError, TimeoutError, ValueError) as exc:
            error = str(exc)
        if time.monotonic() >= deadline:
            raise SystemExit("Published verification failed for " + path + ": " + error)
        time.sleep(3)
print("PASS: published pages, scripts, visuals, public installer and release metadata match the reviewed commit")
