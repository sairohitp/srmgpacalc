#!/usr/bin/env sh
# Build the project page and serve it at http://localhost:8000
set -e
cd "$(dirname "$0")/.."
python3 scripts/build_site.py --out _site
cd _site && python3 -m http.server "${PORT:-8000}"
