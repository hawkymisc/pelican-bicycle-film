#!/usr/bin/env bash
# Downloads the VSCO 2 CE samples that are listed in samples/manifest.tsv but not bundled here.
# Not needed for the score as it is: only when you change notes, dynamics or instruments.
set -euo pipefail; cd "$(dirname "$0")/.."
BASE=https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e
DIR=samples/VSCO-2-CE; got=0
while IFS=$'\t' read -r sha path; do
  [ -f "$DIR/$path" ] && continue
  [ -n "${1:-}" ] && [[ "$path" != *"$1"* ]] && continue
  url=${path//%/%25}; url=${url// /%20}; url=${url//#/%23}
  mkdir -p "$(dirname "$DIR/$path")"
  curl -fsSL --retry 3 -o "$DIR/$path.part" "$BASE/$url"
  if [ "$(git hash-object --no-filters "$DIR/$path.part")" != "$sha" ]; then rm -f "$DIR/$path.part"; echo "checksum mismatch: $path" >&2; exit 1; fi
  mv "$DIR/$path.part" "$DIR/$path"; got=$((got+1)); echo "$path"
done < samples/manifest.tsv
echo "downloaded $got file(s)"
