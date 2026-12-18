#!/bin/bash
# Packs every plugin and skin into downloads/ (.n4mplugin and .npsz). Files get a fixed date so the same sources always
# give the same bytes; CI runs this on main and commits the result, so you normally do not need to.
#
#   scripts/build-downloads.sh
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p downloads/plugins downloads/skins
find downloads -type f \( -name '*.n4mplugin' -o -name '*.npsz' \) -delete
stage="$(mktemp -d)"; trap 'rm -rf "${stage:?}"' EXIT
pack() { # kind folder
  local kind="$1" dir="${2%/}" name; name="$(basename "$2")"
  mkdir -p "$stage/$kind"; cp -R "$dir" "$stage/$kind/$name"
  find "$stage/$kind/$name" -exec touch -t 202001010000 {} +
  if [ "$kind" = plugins ]; then
    scripts/pack-plugin.sh "$stage/$kind/$name" -o "downloads/plugins/$name.n4mplugin" >/dev/null
  else
    scripts/pack-skin.sh "$stage/$kind/$name" -o "downloads/skins/$name.npsz" >/dev/null
  fi
}
for d in plugins/*/; do [ -f "$d/plugin.json" ] && pack plugins "$d"; done
for d in skins/*/; do [ -f "$d/notepad.txt" ] && pack skins "$d"; done
ls downloads/plugins downloads/skins
