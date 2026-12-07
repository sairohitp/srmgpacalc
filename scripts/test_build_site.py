import json
import tempfile
import unittest
from pathlib import Path

from build_site import build


class BuildSiteTest(unittest.TestCase):
    def make_repo(self, tmp: Path, project: dict) -> Path:
        (tmp / "site").mkdir()
        for name in ("index.html", "style.css", "app.js"):
            (tmp / "site" / name).write_text(name)
        (tmp / "site" / "project.json").write_text(json.dumps(project))
        (tmp / "README.md").write_text("## Hello")
        return tmp

    def test_writes_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            root = self.make_repo(Path(d), {"repo": "a/b", "branch": "main", "title": "B", "description": "x"})
            manifest = build(root, root / "_out")
            self.assertEqual(manifest["readme"], "## Hello")
            self.assertTrue((root / "_out" / "manifest.json").is_file())
            self.assertIn("README.md", [f["p"] for f in manifest["files"]])

    def test_rejects_incomplete_project(self):
        with tempfile.TemporaryDirectory() as d:
            root = self.make_repo(Path(d), {"repo": "a/b"})
            with self.assertRaises(ValueError):
                build(root, root / "_out")


if __name__ == "__main__":
    unittest.main()
