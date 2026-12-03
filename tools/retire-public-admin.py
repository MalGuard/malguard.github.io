"""Remove retired administrator UI from a reviewed public build, not the source tree."""
from pathlib import Path
import sys

LEGACY_PAGE = "console-8d42b69fda13705cc47a.html"
LEGACY_SCRIPT = "assets/site-entry.js"
HOME_SCRIPT = "<script src=\"/assets/site-entry.js?v=20261022-preserve-private-console\" defer></script>"
HOME_BADGE = "<span class=\"admin-session-badge\" id=\"adminSessionBadge\" role=\"status\" hidden><span class=\"admin-session-label\">ADMIN SESSION ACTIVE</span><a class=\"button quiet\" href=\"/ai/\">Open MalGuard AI <span aria-hidden=\"true\"><svg width=\"15\" height=\"15\" viewBox=\"0 0 20 20\" fill=\"none\" aria-hidden=\"true\" style=\"display:inline-block;vertical-align:middle;flex:none\"><path d=\"M5 15 15 5M5 5h10v10\" stroke=\"currentColor\" stroke-width=\"1.4\"/></svg></span></a></span>"

def retire_public_admin(out):
    out = Path(out)
    if (out / LEGACY_PAGE).exists():
        raise RuntimeError("Retired administrator page is in the public inventory")
    home = out / "index.html"
    raw = home.read_bytes().decode("utf-8")
    for fragment in (HOME_SCRIPT, HOME_BADGE):
        if raw.count(fragment) != 1:
            raise RuntimeError("Review retired administrator markup before building")
        raw = raw.replace(fragment, "", 1)
    # Fail closed if another HTML document still loads the retired client.
    for path in out.rglob("*.html"):
        data = raw if path == home else path.read_text(encoding="utf-8")
        if LEGACY_SCRIPT in data or LEGACY_PAGE in data or 'id="adminSessionBadge"' in data:
            raise RuntimeError("Retired administrator UI referenced in public HTML: " + str(path.relative_to(out)))
    (out / LEGACY_SCRIPT).unlink()
    home.write_bytes(raw.encode("utf-8"))
    print("PASS: retired administrator UI and browser session client excluded")

if __name__ == "__main__":
    retire_public_admin(Path(sys.argv[1]))
