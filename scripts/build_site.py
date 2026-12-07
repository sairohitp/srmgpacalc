"""Build the project page into an output folder.

Usage: python3 scripts/build_site.py [--out _site]
Reads site/project.json and README.md, lists the repository files and
writes manifest.json next to a copy of the page (site/*).
"""
import argparse
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", "_site", "dist", "build", "__pycache__", ".next", ".astro"}


def list_files(root: Path) -> list[dict]:
    """Tracked files with sizes; falls back to a directory walk outside git (for example in Docker)."""
    try:
        out = subprocess.run(["git", "ls-files", "-z"], cwd=root, capture_output=True, check=True).stdout
        paths = [p for p in out.decode().split("\0") if p]
    except (OSError, subprocess.CalledProcessError):
        paths = [
            str(p.relative_to(root)).replace("\\", "/")
            for p in root.rglob("*")
            if p.is_file() and not SKIP_DIRS.intersection(p.relative_to(root).parts)
        ]
    files = []
    for p in sorted(paths):
        full = root / p
        if full.is_file():
            files.append({"p": p, "s": full.stat().st_size})
    return files


def find_readme(root: Path) -> str:
    for name in ("README.md", "Readme.md", "readme.md"):
        if (root / name).is_file():
            return (root / name).read_text(encoding="utf-8", errors="replace")
    return ""


def build(root: Path, out: Path) -> dict:
    project = json.loads((root / "site" / "project.json").read_text(encoding="utf-8"))
    for key in ("repo", "branch", "title", "description"):
        if not project.get(key):
            raise ValueError(f"site/project.json is missing {key!r}")
    out.mkdir(parents=True, exist_ok=True)
    for name in ("index.html", "style.css", "app.js"):
        shutil.copy2(root / "site" / name, out / name)
    manifest = {**project, "readme": find_readme(root), "files": list_files(root)}
    (out / "manifest.json").write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", default="_site", help="output folder (default: _site)")
    args = parser.parse_args()
    manifest = build(ROOT, (ROOT / args.out).resolve())
    print(f"Built {args.out}/ with {len(manifest['files'])} files listed.")


if __name__ == "__main__":
    main()
