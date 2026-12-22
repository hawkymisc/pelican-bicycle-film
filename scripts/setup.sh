#!/usr/bin/env bash
# Installs the project's dependencies and reports what is missing on this machine.
set -euo pipefail; cd "$(dirname "$0")/.."
npm ci
python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt
miss=0
command -v ffmpeg >/dev/null || { echo "missing: ffmpeg (with libx264)"; miss=1; }
if [ -z "${CHROME_PATH:-}" ] && ! ls /usr/bin/google-chrome* /usr/bin/chromium* "/Applications/Google Chrome.app" >/dev/null 2>&1; then echo "missing: Google Chrome or Chromium (or set CHROME_PATH)"; miss=1; fi
if command -v fc-list >/dev/null; then [ -n "$(fc-list ":family=Noto Serif CJK JP")" ] || { echo "missing: font 'Noto Serif CJK JP' (Debian/Ubuntu: apt install fonts-noto-cjk) - the title falls back to another font"; miss=1; }; fi
[ $miss = 0 ] && echo "ready: npm run build" || echo "install the items above, then: npm run build"
