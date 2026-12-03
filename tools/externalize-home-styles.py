"""Externalize the reviewed homepage style attributes in the release artifact."""
from pathlib import Path
import re
import sys

STYLE_CLASSES = {
    "display:inline-block;vertical-align:middle;flex:none": "mg-arrow-inline",
    "--angle:0deg": "mg-orbit-angle-0",
    "--angle:45deg": "mg-orbit-angle-1",
    "--angle:90deg": "mg-orbit-angle-2",
    "--angle:135deg": "mg-orbit-angle-3",
    "--angle:180deg": "mg-orbit-angle-4",
    "--angle:225deg": "mg-orbit-angle-5",
    "--angle:270deg": "mg-orbit-angle-6",
    "--angle:315deg": "mg-orbit-angle-7",
    "display:inline-block;max-width:100%": "mg-listing-link",
    "display:block;max-width:100%;height:auto": "mg-listing-image"
}
CSS_LINK = '<link rel="stylesheet" href="/assets/precision/home-inline-policy.css">'
TAG = re.compile(r'<[A-Za-z][^<>]*>')
STYLE = re.compile(r'\sstyle="([^"]*)"')
CLASS = re.compile(r'\bclass="([^"]*)"')

def externalize_home(out):
    home = Path(out) / "index.html"
    raw = home.read_bytes().decode("utf-8")
    def replace_tag(match):
        tag = match.group()
        attr = STYLE.search(tag)
        if not attr:
            return tag
        name = STYLE_CLASSES.get(attr.group(1))
        if not name:
            raise RuntimeError("Review new inline homepage style")
        tag = STYLE.sub("", tag, count=1)
        if CLASS.search(tag):
            return CLASS.sub(lambda m: 'class="' + m.group(1) + ' ' + name + '"', tag, count=1)
        return tag.replace(">", ' class="' + name + '">', 1)
    result = TAG.sub(replace_tag, raw)
    if any(STYLE.search(m.group()) for m in TAG.finditer(result)):
        raise RuntimeError("Inline homepage style remains")
    if result.count("</head>") != 1 or CSS_LINK in result:
        raise RuntimeError("Review homepage stylesheet insertion")
    if not (Path(out) / "assets/precision/home-inline-policy.css").is_file():
        raise RuntimeError("Missing external homepage stylesheet")
    home.write_bytes(result.replace("</head>", CSS_LINK + "</head>", 1).encode("utf-8"))

if __name__ == "__main__":
    externalize_home(sys.argv[1])
