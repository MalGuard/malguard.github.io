"""Remove obsolete first-paint requests from the built public documents."""
import re
import sys
from pathlib import Path

PREFLIGHT = re.compile(r'<script\s+src="/assets/precision/preflight\.js\?v=instant-20261101"></script>')
SPACE_PRELOAD = re.compile(r'<link rel="preload" href="/assets/precision/(?:stars\.svg|obsidian-space\.webp)\?v=20261028-4k" as="image" fetchpriority="(?:high|low)"\s*/?>')
HTML = re.compile(r'<html\b[^>]*>', re.I)
BODY = re.compile(r'<body\b[^>]*>', re.I)
CLASS = re.compile(r'\bclass=["\']([^"\']*)["\']', re.I)

def classes(tag):
    value = CLASS.search(tag.group()) if tag else None
    return value.group(1).split() if value else []

def optimize(out):
    parser_requests = decorative_requests = 0
    for page in sorted(out.rglob('*.html')):
        original = page.read_text(encoding='utf-8')
        head, sep, body = original.partition('</head>')
        if not sep:
            continue
        if 'type-system' not in classes(HTML.search(head)):
            head, n = PREFLIGHT.subn('', head)
            parser_requests += n
        # The shared editorial surface replaces this legacy body backdrop.
        # Keep the actual CSS intact; this only removes unconditional requests.
        if ('/assets/editorial/sitewide.css?' in head
                and {'mg-sitewide-page','mg-precision-shared'} <= set(classes(BODY.search(body)))):
            head, n = SPACE_PRELOAD.subn('', head)
            decorative_requests += n
        updated = head + sep + body
        updated = re.sub(r'(src="/assets/contextual-header\.js)(?:\?[^"]*)?"', r'\1?v=public-startup1"', updated)
        if updated != original:
            page.write_text(updated,encoding='utf-8')
    print(f'Public startup: removed {parser_requests} parser-blocking and {decorative_requests} decorative preload requests across routes.')

if __name__ == '__main__':
    optimize(Path(sys.argv[1]))
