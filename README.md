<h1 align="center">Notepad4Mac customization</h1>

<p align="center">
  Plugins and skins for <a href="https://github.com/jurek-zsl/Notepad4Mac">Notepad4Mac</a>, made by the app's author and by you.<br>
  Download one, drop it in, and your text editor is something else.
</p>

<p align="center">
  <a href="https://github.com/jurek-zsl/notepad4mac-customization/actions/workflows/validate.yml"><img src="https://github.com/jurek-zsl/notepad4mac-customization/actions/workflows/validate.yml/badge.svg" alt="Validate"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="Pull requests welcome"></a>
</p>

<p align="center"><img src="assets/plugins/notecode-dark.png" width="720" alt="NoteCode turns Notepad4Mac into a code editor"><br><sub><b>NoteCode</b>, a plugin: explorer, tabs, syntax colours, quick open, a run panel.</sub></p>

## Contents

[Install](#install) · [Plugins](#plugins) · [Skins](#skins) · [Make your own](#make-your-own) · [Contribute](#contribute) · [Ideas](#ideas-wanted)

## Install

You need [Notepad4Mac 1.3.0 or later](https://github.com/jurek-zsl/Notepad4Mac/releases/latest).

**A plugin**

1. Download its `.n4mplugin` file from the table below (or clone this repo and use the folder in `plugins/`).
2. In Notepad4Mac choose **Plugins > Install Plugin…** and pick it.
3. Open **Plugins > Manage Plugins…**, tick it, and read what it asks for. Nothing runs until you accept.

**A skin**

1. Download its `.npsz` file from the gallery below.
2. Choose **View > Skins > Install Skin…** and pick it. It is listed in **View > Skins**; hovering one previews it.

Plugins are off until you turn them on, and a plugin that later asks for more permissions is switched off until you
accept again. Start the app with `NOTEPAD_NOPLUGINS=1` to run with none.

## Plugins

A plugin is a folder with a `plugin.json` and, usually, a JavaScript file. It can add commands, menus, shortcuts,
sidebars, themes and more, and, if you allow it, read files or run programs. ⚠️ marks plugins that can write files, run
programs or use the internet: install only ones you trust, and read the source (it is all in [`plugins/`](plugins)).

<!-- PLUGINS:START -->
| Plugin | What it does | Asks for | Get it |
|---|---|---|---|
| **[Blackletter](plugins/blackletter)** 1.0.0<br>by Notepad4Mac | A retro first-person shooter played inside the page. You are locked in a haunted print works and the ink is alive. Every pixel is a coloured character cell, and it needs no permissions. | nothing | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/blackletter.n4mplugin) · [preview](assets/plugins/blackletter.png) |
| **[Zen Window](plugins/chrome-zen)** 1.0.0<br>by Notepad4Mac | Uses the real macOS title bar, hides the menu strip (the menu bar at the top of the screen still works) and moves the status bar to the top. | changes the window | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/chrome-zen.n4mplugin) · [preview](assets/plugins/chrome-zen.png) |
| **[Code City](plugins/code-city)** 1.0.0<br>by Notepad4Mac | Your project as a pixel town at night. Folders are districts, files are buildings, and the lights are on where you worked lately. Click a building to open the file. | changes the window, reads files in folders you open for it | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/code-city.n4mplugin) · [preview](assets/plugins/code-city.png) |
| **[Emberwick](plugins/emberwick)** 1.0.0<br>by Notepad4Mac | A storybook adventure played inside the page. The Great Lamp has gone out, and you type or choose what to do next while the pixel art is drawn from coloured characters. | changes the window | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/emberwick.n4mplugin) · [preview](assets/plugins/emberwick.png) |
| **[Hello Command](plugins/hello-command)** 1.0.0<br>by Notepad4Mac | The smallest useful plugin: one command, one menu item, one shortcut. | nothing | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/hello-command.n4mplugin) |
| **[Local History](plugins/local-history)** 1.0.0<br>by Notepad4Mac | Keeps a version of a file every time you save it, shows what changed since, and brings back one part or the whole file. The versions stay on this Mac. | reads files, writes files ⚠️ | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/local-history.n4mplugin) · [preview](assets/plugins/local-history.png) |
| **[Markdown Editor](plugins/markdown-editor)** 1.0.0<br>by Notepad4Mac | Write Markdown with a preview that looks the way GitHub shows it: editor, split and preview views, a toolbar you can switch off, tables, tasks, alerts, footnotes and formulas. | changes the window, shows web pages, reads files | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/markdown-editor.n4mplugin) · [preview](assets/plugins/markdown-editor.png) |
| **[NoteCode](plugins/notecode)** 1.0.0<br>by Notepad4Mac | Turns Notepad4Mac into a code editor: folder explorer, tabs, line numbers, syntax colours, quick open, command palette, find in files, a task runner and Dark+/Light+ themes. | changes the window, reads files in folders you open for it, writes files there, runs programs, replaces shortcuts ⚠️ | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/notecode.n4mplugin) · [preview](assets/plugins/notecode-dark.png) |
| **[Sidebar Demo](plugins/sidebar-demo)** 1.0.0<br>by Notepad4Mac | A left sidebar with a button, a list and a tree, and a bottom panel, to show what panels can do. | changes the window | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/sidebar-demo.n4mplugin) · [preview](assets/plugins/sidebar-demo.png) |
| **[Songsheet](plugins/songsheet)** 2.0.0<br>by Notepad4Mac | A music studio on a page. Type beats, bass lines, chords and melodies and hear them play, with 27 instruments, 6 drum kits, cut-up breaks, effects, a mixer and a beat grid. Saves songs as sound files. | runs programs, shows web pages ⚠️ | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/songsheet.n4mplugin) · [preview](assets/plugins/songsheet.png) |
| **[Midnight Theme](plugins/theme-midnight)** 1.0.0<br>by Notepad4Mac | A dark blue theme. A plugin with only a theme needs no JavaScript and no permissions. | nothing | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/theme-midnight.n4mplugin) · [preview](assets/plugins/theme-midnight.png) |
| **[Word Goal](plugins/word-goal)** 1.0.0<br>by Notepad4Mac | A status bar counter that shows how far you are from a word goal. Click it to change the goal. | nothing | [Download](https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/plugins/word-goal.n4mplugin) · [preview](assets/plugins/word-goal.png) |
<!-- PLUGINS:END -->

<details>
<summary>More previews</summary>
<br>

| | |
|---|---|
| ![NoteCode, light](assets/plugins/notecode-light.png)<br>NoteCode with the Light+ theme | ![Sidebar demo](assets/plugins/sidebar-demo.png)<br>Sidebar demo: panels from a few lines of JavaScript |
| ![Midnight theme](assets/plugins/theme-midnight.png)<br>Midnight theme | ![Paper theme](assets/plugins/paper.png)<br>The same plugin's Paper theme |
| ![Zen window](assets/plugins/chrome-zen.png)<br>Zen window: quiet chrome | ![Word goal](assets/plugins/word-goal.png)<br>Word goal in the status bar |

</details>

## Skins

A skin changes how the window looks: frame, colours, fonts, and pixel-art pictures behind the text. Skins can't run code.

<!-- SKINS:START -->
<table>
<tr><td align="center" valign="top"><img src="assets/skins/Amber.png" width="280" alt="Amber skin"><br><b><a href="skins/Amber">Amber</a></b><br>by Notepad4Mac<br><a href="https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/skins/Amber.npsz">Download</a></td><td align="center" valign="top"><img src="assets/skins/Blueprint.png" width="280" alt="Blueprint skin"><br><b><a href="skins/Blueprint">Blueprint</a></b><br>by Notepad4Mac<br><a href="https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/skins/Blueprint.npsz">Download</a></td><td align="center" valign="top"><img src="assets/skins/Midnight.png" width="280" alt="Midnight skin"><br><b><a href="skins/Midnight">Midnight</a></b><br>by Notepad4Mac<br><a href="https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/skins/Midnight.npsz">Download</a></td></tr>
<tr><td align="center" valign="top"><img src="assets/skins/Paper.png" width="280" alt="Paper skin"><br><b><a href="skins/Paper">Paper</a></b><br>by Notepad4Mac<br><a href="https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/skins/Paper.npsz">Download</a></td><td align="center" valign="top"><img src="assets/skins/Phosphor.png" width="280" alt="Phosphor skin"><br><b><a href="skins/Phosphor">Phosphor</a></b><br>by Notepad4Mac<br><a href="https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/skins/Phosphor.npsz">Download</a></td><td align="center" valign="top"><img src="assets/skins/Sakura.png" width="280" alt="Sakura skin"><br><b><a href="skins/Sakura">Sakura</a></b><br>by Notepad4Mac<br><a href="https://github.com/jurek-zsl/notepad4mac-customization/raw/main/downloads/skins/Sakura.npsz">Download</a></td></tr>
</table>
<!-- SKINS:END -->

## Make your own

You don't need anything but a text editor.

- **Plugin:** read [Making plugins](https://github.com/jurek-zsl/Notepad4Mac/blob/main/docs/making-plugins.md)
  (manifest, permissions, the whole JavaScript API) and start from [`plugins/hello-command`](plugins/hello-command),
  the smallest working one. [`plugins/sidebar-demo`](plugins/sidebar-demo) shows panels,
  [`plugins/theme-midnight`](plugins/theme-midnight) shows a plugin that is only a theme, and
  [`plugins/notecode`](plugins/notecode) is a big real one.
- **Skin:** read [Making skins](https://github.com/jurek-zsl/Notepad4Mac/blob/main/docs/making-skins.md) and copy a
  folder from [`skins/`](skins). A skin is a folder of colours, small bitmaps and optional pictures.

Try it while you work:

```bash
scripts/pack-plugin.sh plugins/my-plugin --watch   # installs it, and again on every save; the app reloads it
scripts/pack-skin.sh skins/MySkin --watch          # same for a skin; open windows update when you save
scripts/validate.sh                                # the checks a pull request has to pass
```

## Contribute

Pull requests adding a plugin or a skin are welcome. The short version:

1. Fork, then add your folder under `plugins/<name>/` or `skins/<Name>/`.
2. **Update the list:** run `scripts/update-readme.py`. It rewrites [`list.json`](list.json) and the tables above; commit
   both files. See [`list.json`](#listjson).
3. Run `scripts/validate.sh`, and add a screenshot to `assets/` if it looks like something.
4. Open a pull request. CI checks the folder against the app's limits; a maintainer reads the code.

### `list.json`

The hub page on the Notepad4Mac website shows what is in [`list.json`](list.json) and nothing else, so **a plugin, theme
or skin that is not in `list.json` does not appear there**. It has to be updated in every pull request that adds,
changes or removes one.

Don't edit it by hand. `scripts/update-readme.py` writes it from your `plugin.json`, or your skin's `notepad.txt` and
`pledit.txt`, including the colours the hub draws its previews with. `scripts/validate.sh` and CI fail if it is out of date.

The full rules, including what we look for in a plugin's permissions, are in [CONTRIBUTING.md](CONTRIBUTING.md).
Everything here is MIT licensed, so only submit work you made or have the right to share.

## Ideas wanted

Things that fit the plugin API today and nobody has made yet:

- a Markdown notebook with a file tree and a live outline
- a log viewer that colours levels and follows a file
- a Git status panel (`git` through `process`)
- a JSON or CSV inspector in the sidebar
- snippets, a pomodoro timer, a daily-journal file creator, a translate-selection command (`network`)
- more themes: Solarized, Gruvbox, Nord, high contrast
- skins: more pixel-art ones; a skin is the easiest first contribution

Open an [issue](../../issues/new/choose) to claim one or to ask for something the API can't do yet.

## What is in this repo

```
plugins/    one folder per plugin (the source people read and review)
skins/      one folder per skin
downloads/  the packed .n4mplugin and .npsz files, rebuilt by CI; don't edit by hand
assets/     screenshots used by this README
list.json   everything above in one small file, read by the website's hub; written by update-readme.py
scripts/    pack-plugin.sh, pack-skin.sh, validate.sh, build-downloads.sh, update-readme.py
```

## License

[MIT](LICENSE). Each plugin and skin is credited to its author in its own `plugin.json` or `notepad.txt`.
