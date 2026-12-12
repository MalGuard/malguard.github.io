from pathlib import Path
from tempfile import TemporaryDirectory
import importlib.util
import re
import unittest

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("externalize", root / "tools/externalize-home-styles.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class HomepageStyles(unittest.TestCase):
    def fixture(self, path, source):
        out = Path(path)
        css = out / "assets/precision/home-inline-policy.css"
        css.parent.mkdir(parents=True)
        css.write_bytes((root / "assets/precision/home-inline-policy.css").read_bytes())
        home = out / "index.html"
        home.write_text(source, encoding="utf-8")
        return out, home

    def test_reviewed_homepage(self):
        with TemporaryDirectory() as path:
            out, home = self.fixture(path, (root / "index.html").read_text(encoding="utf-8"))
            mod.externalize_home(out)
            data = home.read_text(encoding="utf-8")
            self.assertFalse(any(mod.STYLE.search(m.group()) for m in mod.TAG.finditer(data)))
            self.assertIn(mod.CSS_LINK, data)
            self.assertIn('id="product-demo"', data)
            self.assertIn('/assets/unified-web/home-phosphor.css', data)

    def test_legacy_orbit_styles_are_externalized(self):
        raw = '<html><head></head><body><span class="orbit-item" style="--angle:0deg"></span><span class="orbit-item" style="--angle:315deg"></span></body></html>'
        with TemporaryDirectory() as path:
            out, home = self.fixture(path, raw)
            mod.externalize_home(out)
            data = home.read_text(encoding="utf-8")
            self.assertIn('class="orbit-item mg-orbit-angle-0"', data)
            self.assertIn('class="orbit-item mg-orbit-angle-7"', data)

    def test_unreviewed_style_fails_closed(self):
        with TemporaryDirectory() as path:
            raw = '<html><head></head><body style="color:red"></body></html>'
            out, home = self.fixture(path, raw)
            with self.assertRaises(RuntimeError):
                mod.externalize_home(out)
            self.assertEqual(home.read_text(encoding="utf-8"), raw)

    def test_build_output_if_available(self):
        home = root / "_site/index.html"
        if not home.exists():
            self.skipTest("build output unavailable")
        data = home.read_text(encoding="utf-8")
        self.assertIn(mod.CSS_LINK, data)
        self.assertFalse(any(mod.STYLE.search(m.group()) for m in mod.TAG.finditer(data)))
        self.assertNotIn('id="adminSessionBadge"', data)

if __name__ == "__main__":
    unittest.main()
