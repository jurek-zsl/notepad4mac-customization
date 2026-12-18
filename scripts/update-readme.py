#!/usr/bin/env python3
"""Rebuilds the plugin table and skin gallery in README.md from plugins/*/plugin.json and skins/*/notepad.txt.

    scripts/update-readme.py            rewrite README.md
    scripts/update-readme.py --check    exit 1 if README.md is out of date (CI does this)

Only the text between the <!-- ...:START --> and <!-- ...:END --> markers is generated.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = "https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads"

PERMISSIONS = {
    "window": "changes the window",
    "files:read": "reads files",
    "files:write": "writes files",
    "process": "runs programs",
    "network": "uses the internet",
    "clipboard": "uses the clipboard",
    "keys:override": "replaces shortcuts",
    "ui:html": "shows web pages",
}
RISKY = {"files:write", "process", "network"}


def esc(text: str) -> str:
    return " ".join(text.split()).replace("|", "\\|")


def plugin_rows() -> list[str]:
    rows = []
    for manifest in sorted(ROOT.glob("plugins/*/plugin.json"), key=lambda p: p.parent.name):
        folder = manifest.parent.name
        data = json.loads(manifest.read_text(encoding="utf-8"))
        perms = data.get("permissions", [])
        needs = ", ".join(PERMISSIONS.get(p, p) for p in perms) or "nothing"
        if data.get("fileScope") == "workspace" and "files:read" in perms:
            needs = needs.replace("reads files", "reads files in folders you open for it").replace(
                "writes files", "writes files there")
        warn = " ⚠️" if RISKY & set(perms) else ""
        shot = ""
        for candidate in (f"assets/plugins/{folder}.png", f"assets/plugins/{folder}-dark.png"):
            if (ROOT / candidate).exists():
                shot = f" · [preview]({candidate})"
                break
        rows.append(
            f"| **[{esc(data['name'])}](plugins/{folder})** {esc(data.get('version', ''))}<br>by {esc(data.get('author', '?'))} "
            f"| {esc(data.get('description', ''))} | {needs}{warn} "
            f"| [Download]({RAW}/plugins/{folder}.n4mplugin){shot} |"
        )
    head = ["| Plugin | What it does | Asks for | Get it |", "|---|---|---|---|"]
    return head + rows


def skin_field(text: str, key: str) -> str:
    match = re.search(rf"^\s*{key}\s*=\s*(.+?)\s*$", text, re.I | re.M)
    return match.group(1) if match else ""


def skin_cells() -> list[str]:
    cells = []
    for notepad in sorted(ROOT.glob("skins/*/notepad.txt"), key=lambda p: p.parent.name.lower()):
        folder = notepad.parent.name
        text = notepad.read_text(encoding="utf-8", errors="replace")
        name, author = skin_field(text, "Name") or folder, skin_field(text, "Author") or "?"
        image = f'<img src="assets/skins/{folder}.png" width="280" alt="{esc(name)} skin"><br>' if (
            ROOT / f"assets/skins/{folder}.png").exists() else ""
        cells.append(
            f'<td align="center" valign="top">{image}<b><a href="skins/{folder}">{esc(name)}</a></b><br>'
            f'by {esc(author)}<br><a href="{RAW}/skins/{folder}.npsz">Download</a></td>'
        )
    rows = ["<table>"]
    for i in range(0, len(cells), 3):
        rows.append("<tr>" + "".join(cells[i:i + 3]) + "</tr>")
    rows.append("</table>")
    return rows


def replace(text: str, tag: str, lines: list[str]) -> str:
    pattern = re.compile(rf"(<!-- {tag}:START -->\n).*?(<!-- {tag}:END -->)", re.S)
    if not pattern.search(text):
        sys.exit(f"README.md has no <!-- {tag}:START --> ... <!-- {tag}:END --> markers")
    return pattern.sub(lambda m: m.group(1) + "\n".join(lines) + "\n" + m.group(2), text)


def main() -> int:
    readme = ROOT / "README.md"
    current = readme.read_text(encoding="utf-8")
    updated = replace(replace(current, "PLUGINS", plugin_rows()), "SKINS", skin_cells())
    if "--check" in sys.argv:
        if updated != current:
            print("  ✗ README.md is out of date: run scripts/update-readme.py and commit it", file=sys.stderr)
            return 1
        print("  ✓ README.md matches plugins/ and skins/")
        return 0
    readme.write_text(updated, encoding="utf-8")
    print("README.md updated")
    return 0


if __name__ == "__main__":
    sys.exit(main())
