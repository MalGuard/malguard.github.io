"""Publish the public site header skin without rewriting local app toolbars."""
from pathlib import Path
import re
import sys

STYLE = '<link rel="stylesheet" href="/assets/unified-web/shared-header.css?v=6">'
MAIN_JS = '<script defer src="/assets/unified-web/shared-header.js?v=2"></script>'
HOME_JS = '<script defer src="/assets/unified-web/site.js"></script>'
# These hand-authored headers are site navigation, not document titles.
STANDALONE = {
    'ai-product.html': None, 'start.html': None, 'contribute.html': None,
    'ai/help/index.html': ('/ai/', 'Back to MalGuard AI'),
    'game-scam-guard/learn/index.html': ('/game-scam-guard/', 'Back to Game Scam Guard'),
    'game-scam-guard/learn/fa.html': ('/game-scam-guard/', 'بازگشت به برنامه'),
}
HEADER = re.compile(r'<header\b[^>]*>.*?</header>', re.S | re.I)
SEARCH = re.compile(r'<dialog\b[^>]*\bid="site-search"[^>]*>.*?</dialog>', re.S)
PUBLIC_NAV = re.compile(r'<header\b[^>]*\bid="navbar"[^>]*>', re.I)
def apply(out):
    home = (out / 'index.html').read_text(encoding='utf-8')
    canonical = HEADER.search(home).group()
    dialog = SEARCH.search(home).group()
    seen = 0
    for page in sorted(out.rglob('*.html')):
        rel = page.relative_to(out).as_posix()
        doc = page.read_text(encoding='utf-8')
        nav = PUBLIC_NAV.search(doc)
        kind = None
        if rel in STANDALONE:
            header = canonical
            extra = STANDALONE[rel]
            if extra:
                href, label = extra
                header = header.replace('</nav></details>',f'<a href="{href}">{label}</a></nav></details>',1)
            doc = HEADER.sub(lambda m: header,doc,count=1)
            doc = doc.replace('</body>',dialog+HOME_JS+'</body>',1)
            nav = PUBLIC_NAV.search(doc)
            kind = 'home'
        elif nav and 'home-nav' in nav.group():
            kind = 'home'
        elif nav and 'mg-context-header' in nav.group():
            kind = 'legacy'
        if not kind:
            continue
        if not nav or '</head>' not in doc or STYLE in doc:
            raise RuntimeError(f'Could not apply shared public header: {rel}')
        tagged = nav.group()[:-1]+f' data-shared-header="{kind}">'
        doc = doc[:nav.start()]+tagged+doc[nav.end():]
        style = STYLE
        if rel == 'index.html' and '/assets/unified-web/home-phosphor.css?' in doc:
            style = '<link rel="stylesheet" href="/assets/unified-web/home-phosphor-header.css?v=20261209-home">'
        doc = doc.replace('</head>',style+MAIN_JS+'</head>',1)
        page.write_text(doc,encoding='utf-8')
        seen += 1
    print(f'Shared public navigation: {seen} pages; app toolbars untouched.')

if __name__ == '__main__':
    apply(Path(sys.argv[1]))
