#!/usr/bin/env python3
"""Rebuilds the plugin table and skin gallery in README.md, and list.json, from plugins/*/plugin.json and skins/*/*.txt.

    scripts/update-readme.py            rewrite README.md and list.json
    scripts/update-readme.py --check    exit 1 if either is out of date (CI does this)

In README.md only the text between the <!-- ...:START --> and <!-- ...:END --> markers is generated. list.json is
generated whole: it is what the hub page on the Notepad4Mac site reads, so a plugin or skin missing there is not shown.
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
COLOUR = re.compile(r"#[0-9a-fA-F]{6}")
SYNTAX = ("keyword", "string", "comment", "number", "type", "function")


def esc(text: str) -> str:
    return " ".join(text.split()).replace("|", "\\|")


def asks_for(data: dict) -> list[str]:
    """What the plugin's permissions mean, in words."""
    perms = data.get("permissions", [])
    words = [PERMISSIONS.get(p, p) for p in perms]
    if data.get("fileScope") == "workspace" and "files:read" in perms:
        scoped = {"reads files": "reads files in folders you open for it", "writes files": "writes files there"}
        words = [scoped.get(w, w) for w in words]
    return words


def plugin_rows() -> list[str]:
    rows = []
    for manifest in sorted(ROOT.glob("plugins/*/plugin.json"), key=lambda p: p.parent.name):
        folder = manifest.parent.name
        data = json.loads(manifest.read_text(encoding="utf-8"))
        perms = data.get("permissions", [])
        needs = ", ".join(asks_for(data)) or "nothing"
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


def clean(pairs: dict) -> dict:
    """Drops what is missing, and colours that are not #RRGGBB."""
    return {k: v for k, v in pairs.items() if v and (not str(v).startswith("#") or COLOUR.fullmatch(v))}


def theme_look(theme: dict) -> dict:
    look = clean({
        "name": theme.get("label"), "page": theme.get("page"), "text": theme.get("pageText"),
        "title": theme.get("titleBar"), "menu": theme.get("menuStrip"), "menuText": theme.get("menuText"),
        "status": theme.get("statusBar"), "statusText": theme.get("statusText"), "border": theme.get("border"),
        "selection": theme.get("selection"), "accent": theme.get("accent"), "font": theme.get("editorFont"),
    })
    syntax = clean({k: theme.get("syntax", {}).get(k) for k in SYNTAX})
    return {**look, "syntax": syntax} if syntax else look


def list_items() -> list[dict]:
    items = []
    for notepad in sorted(ROOT.glob("skins/*/notepad.txt"), key=lambda p: p.parent.name.lower()):
        folder = notepad.parent.name
        text = notepad.read_text(encoding="utf-8", errors="replace")
        winamp = notepad.with_name("pledit.txt")
        page = winamp.read_text(encoding="utf-8", errors="replace") if winamp.exists() else ""
        name = skin_field(text, "Name") or folder
        menu, menu_text = (skin_field(text, a) or skin_field(page, b) for a, b in (("MenuBG", "mbBG"), ("MenuFG", "mbFG")))
        items.append({
            "type": "skin", "name": name, "author": skin_field(text, "Author") or "?",
            "source": f"skins/{folder}", "download": f"downloads/skins/{folder}.npsz",
            "looks": [clean({
                "name": name, "page": skin_field(page, "NormalBG"), "text": skin_field(page, "Normal"),
                "title": menu, "menu": menu, "menuText": menu_text,
                "status": skin_field(text, "StatusBG"), "statusText": skin_field(text, "StatusFG"),
                "border": skin_field(text, "Border"), "selection": skin_field(page, "SelectedBG"),
                "accent": skin_field(page, "Current"), "font": skin_field(text, "EditorFont"),
            })],
        })
    for manifest in sorted(ROOT.glob("plugins/*/plugin.json"), key=lambda p: p.parent.name):
        folder, data = manifest.parent.name, json.loads(manifest.read_text(encoding="utf-8"))
        adds = data.get("contributes", {})
        keys = {k["command"]: k["key"] for k in reversed(adds.get("keybindings", [])) if "command" in k and "key" in k}
        looks = [theme_look(json.loads((manifest.parent / t["file"]).read_text(encoding="utf-8")) | {"label": t["label"]})
                 for t in adds.get("themes", [])]
        item = {
            "type": "plugin" if data.get("main") or not looks else "theme", "name": data["name"],
            "author": data.get("author", "?"), "version": data.get("version", ""),
            "description": " ".join(data.get("description", "").split()),
            "source": f"plugins/{folder}", "download": f"downloads/plugins/{folder}.n4mplugin",
            "asks": asks_for(data), "careful": bool(RISKY & set(data.get("permissions", []))),
        }
        titles = {c.get("id"): c.get("title") for c in adds.get("commands", [])}
        menus = {menu: [clean({"title": titles[e["command"]], "key": keys.get(e["command"])})
                        for e in entries if titles.get(e.get("command"))] for menu, entries in adds.get("menus", {}).items()}
        extras = {"menus": {m: rows for m, rows in menus.items() if rows}, "chrome": adds.get("chrome"), "looks": looks}
        items.append({**item, **{k: v for k, v in extras.items() if v}})
    return items


def list_json() -> str:
    # One item per line: small to fetch, and a pull request changes only the lines of its own plugin or skin.
    rows = ",\n".join("    " + json.dumps(i, ensure_ascii=False, separators=(",", ":")) for i in list_items())
    return '{\n  "format": 1,\n  "items": [\n' + rows + "\n  ]\n}\n"


def replace(text: str, tag: str, lines: list[str]) -> str:
    pattern = re.compile(rf"(<!-- {tag}:START -->\n).*?(<!-- {tag}:END -->)", re.S)
    if not pattern.search(text):
        sys.exit(f"README.md has no <!-- {tag}:START --> ... <!-- {tag}:END --> markers")
    return pattern.sub(lambda m: m.group(1) + "\n".join(lines) + "\n" + m.group(2), text)


def main() -> int:
    readme, listing = ROOT / "README.md", ROOT / "list.json"
    current = readme.read_text(encoding="utf-8")
    wanted = {
        readme: replace(replace(current, "PLUGINS", plugin_rows()), "SKINS", skin_cells()),
        listing: list_json(),
    }
    stale = [p for p, text in wanted.items() if not p.exists() or p.read_text(encoding="utf-8") != text]
    if "--check" in sys.argv:
        for p in stale:
            print(f"  ✗ {p.name} is out of date: run scripts/update-readme.py and commit it", file=sys.stderr)
        if not stale:
            print("  ✓ README.md and list.json match plugins/ and skins/")
        return 1 if stale else 0
    for p in stale:
        p.write_text(wanted[p], encoding="utf-8")
    print("updated " + ", ".join(p.name for p in stale) if stale else "README.md and list.json are up to date")
    return 0


if __name__ == "__main__":
    sys.exit(main())
