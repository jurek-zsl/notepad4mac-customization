#!/bin/bash
# Checks every plugin in plugins/ and every skin in skins/ the way a reviewer would, so a pull request can be
# trusted before anyone opens it. CI runs this; run it yourself before you push:
#
#   scripts/validate.sh                  everything
#   scripts/validate.sh plugins/my-plugin skins/MySkin
#
# Needs only what ships with macOS (bash, zip, plutil, sips) and python3.
set -uo pipefail
cd "$(dirname "$0")/.."

problems=0
bad() { echo "  ✗ $*" >&2; problems=$((problems + 1)); }
tmp="$(mktemp -d)"; trap 'rm -rf "${tmp:?}"' EXIT

targets=("$@")
if [ ${#targets[@]} -eq 0 ]; then
  for d in plugins/*/ skins/*/; do [ -d "$d" ] && targets+=("${d%/}"); done
fi

seen_ids=""
for dir in "${targets[@]}"; do
  dir="${dir%/}"; name="$(basename "$dir")"
  case "$dir" in
    plugins/*)
      echo "plugin $name"
      printf '%s' "$name" | grep -Eq '^[a-z0-9][a-z0-9-]*$' || bad "folder name must be lowercase letters, digits and dashes"
      [ -f "$dir/plugin.json" ] || { bad "no plugin.json"; continue; }
      scripts/pack-plugin.sh "$dir" -o "$tmp/$name.n4mplugin" >/dev/null 2>"$tmp/err" || { bad "$(cat "$tmp/err")"; continue; }
      for key in author description; do
        value="$(plutil -extract "$key" raw -o - "$dir/plugin.json" 2>/dev/null || true)"
        [ -n "$value" ] || bad "plugin.json needs a \"$key\" (people read it in the list and the consent dialog)"
      done
      id="$(plutil -extract id raw -o - "$dir/plugin.json" 2>/dev/null || true)"
      case " $seen_ids " in *" $id "*) bad "id \"$id\" is used by another plugin here" ;; esac
      seen_ids="$seen_ids $id"
      ;;
    skins/*)
      echo "skin $name"
      printf '%s' "$name" | grep -Eq '^[A-Za-z0-9][A-Za-z0-9_-]*$' || bad "folder name must be letters, digits, dashes and underscores"
      [ -f "$dir/notepad.txt" ] || { bad "no notepad.txt (it holds the name and author)"; continue; }
      scripts/pack-skin.sh "$dir" -o "$tmp/$name.npsz" >/dev/null 2>"$tmp/err" || { bad "$(cat "$tmp/err")"; continue; }
      for key in Name Author; do
        grep -Eiq "^[[:space:]]*$key[[:space:]]*=[[:space:]]*[^[:space:]]" "$dir/notepad.txt" || bad "notepad.txt needs $key="
      done
      ;;
    *) bad "$dir is not under plugins/ or skins/" ;;
  esac
done

echo "readme and list"
python3 scripts/update-readme.py --check || problems=$((problems + 1))

if [ "$problems" -gt 0 ]; then echo "validate: $problems problem(s)" >&2; exit 1; fi
echo "validate: ok"
