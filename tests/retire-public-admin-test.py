"""Isolated packaging regression tests; never contacts live services."""
from pathlib import Path
from tempfile import TemporaryDirectory
import importlib.util
import unittest

spec = importlib.util.spec_from_file_location("retirement", Path(__file__).resolve().parents[1] / "tools/retire-public-admin.py")
retirement = importlib.util.module_from_spec(spec)
spec.loader.exec_module(retirement)

class RetirementTests(unittest.TestCase):
    def fixture(self, path):
        out = Path(path)
        (out / "assets").mkdir()
        (out / retirement.LEGACY_SCRIPT).write_text("synthetic client", encoding="utf-8")
        home = out / "index.html"
        home.write_text("<html>" + retirement.HOME_SCRIPT + retirement.HOME_BADGE + "<main>Public content</main></html>", encoding="utf-8")
        return out, home

    def test_retirement(self):
        with TemporaryDirectory() as path:
            out, home = self.fixture(path)
            retirement.retire_public_admin(out)
            self.assertEqual(home.read_text(encoding="utf-8"), "<html><main>Public content</main></html>")
            self.assertFalse((out / retirement.LEGACY_SCRIPT).exists())

    def test_accidental_console_is_rejected(self):
        with TemporaryDirectory() as path:
            out, home = self.fixture(path)
            (out / retirement.LEGACY_PAGE).touch()
            with self.assertRaises(RuntimeError):
                retirement.retire_public_admin(out)
            self.assertTrue((out / retirement.LEGACY_SCRIPT).exists())

    def test_changed_markup_is_rejected(self):
        with TemporaryDirectory() as path:
            out, home = self.fixture(path)
            home.write_text("<html>Changed layout</html>", encoding="utf-8")
            with self.assertRaises(RuntimeError):
                retirement.retire_public_admin(out)

    def test_other_public_reference_is_rejected(self):
        with TemporaryDirectory() as path:
            out, home = self.fixture(path)
            (out / "other.html").write_text(retirement.HOME_SCRIPT, encoding="utf-8")
            with self.assertRaises(RuntimeError):
                retirement.retire_public_admin(out)

if __name__ == "__main__":
    unittest.main()
