#!/usr/bin/env bash
# Whole film: soundtrack, frames, final mp4. WORKERS=n sets how many browsers render at once (default 1).
set -euo pipefail; cd "$(dirname "$0")/.."
PY=python3; [ -x .venv/bin/python ] && PY=$PWD/.venv/bin/python
case "${1:-all}" in all|audio) (cd audio && $PY score.py && $PY sfx.py && $PY master.py);; esac
case "${1:-all}" in all|video)
  find scenes -maxdepth 1 -name '.lock*' -exec rmdir {} + 2>/dev/null || true
  pids=(); for i in $(seq 1 "${WORKERS:-1}"); do node tools/render.mjs "w$i" & pids+=($!); sleep 2; done
  for p in "${pids[@]}"; do wait "$p"; done;; esac
case "${1:-all}" in all|mux)
  mkdir -p out; n=$(find scenes -maxdepth 1 -name '[0-9]*.mp4' ! -name '*.tmp.mp4' | wc -l); [ "$n" -eq 14 ] || { echo "expected 14 shots in scenes/, found $n" >&2; exit 1; }
  (cd scenes && ls [0-9]*.mp4 | grep -v tmp | sed "s/.*/file '&'/" > list.txt)
  ffmpeg -loglevel error -y -f concat -safe 0 -i scenes/list.txt -i audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 20 -maxrate 14M -bufsize 28M -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -movflags +faststart out/film.mp4
  echo "out/film.mp4";; esac
