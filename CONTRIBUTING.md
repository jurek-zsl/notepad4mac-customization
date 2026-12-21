# Contributing

Thank you for adding to Notepad4Mac. A plugin or a skin is a good first pull request: it is a folder, it can't break
the app, and CI tells you if you broke a rule.

## Before you start

- You need [Notepad4Mac 1.3.0 or later](https://github.com/jurek-zsl/Notepad4Mac/releases/latest) to try your work.
- Open an [issue](../../issues/new/choose) first if you plan something big, or want to check that the API can do it.
- Everything here is [MIT licensed](LICENSE). Submit only what you made, or have the right to share under MIT.
  **No Winamp skins by other people, no artwork or fonts you don't own, no trademarked logos.**

## Add a plugin

1. Make a folder `plugins/<name>/`. The name is lowercase letters, digits and dashes (`word-goal`).
2. Put a `plugin.json` in it. The [manifest reference](https://github.com/jurek-zsl/Notepad4Mac/blob/main/docs/making-plugins.md#pluginjson)
   lists every key. A contribution also needs:
   - `id`: unique, in reverse-domain style, e.g. `io.github.yourname.word-goal`
   - `name`, `version`, `author` (your name or GitHub user) and a one-sentence `description` (people read it in the
     list and in the consent dialog)
   - `apiVersion: 1`
3. Add `main.js` and anything else it needs (themes, grammars). Start from [`plugins/hello-command`](plugins/hello-command).
4. Test it for real: `scripts/pack-plugin.sh plugins/<name> --watch`, then tick it in *Plugins > Manage Plugins*.
5. Run `scripts/validate.sh plugins/<name>`, then `scripts/update-readme.py` to add your plugin to the README and to
   `list.json`, which the website's hub page reads. Commit both.
6. If it has something to look at, add `assets/plugins/<name>.png` (about 900 px wide).
7. Open the pull request.

### What reviewers look for

A plugin is a program, so a plugin pull request is a code review.

- **Least permission.** Ask only for what the plugin uses. Each of these needs a reason in the pull request:
  `files:write`, `process`, `network` (with the narrowest `hosts`), `keys:override`, `ui:html`.
  `"fileScope": "workspace"` is expected for anything that edits files.
- **Readable source.** No minified, obfuscated or generated code, and no code that is fetched and run from the internet.
- **No surprises.** No telemetry, no sending text or file names anywhere the description doesn't say, nothing that
  writes outside what the plugin is for.
- **Behaves.** Callbacks finish quickly (a callback over 2 seconds switches the plugin off). Errors are caught and
  `console.log`ged, not thrown into the void. Turning the plugin off leaves nothing behind.
- **Small.** A plugin folder is limited to 32 MB and 256 files by the app; under 1 MB is the norm.
- **Honest description and version.** Raise `version` in every change. If an update asks for more permissions, say
  so in the pull request: users will be asked to accept again.

## Add a skin

1. Make a folder `skins/<Name>/` (letters, digits, dashes, underscores). Copy an existing skin to start.
2. `notepad.txt` must have `Name=` and `Author=`. The [skin reference](https://github.com/jurek-zsl/Notepad4Mac/blob/main/docs/making-skins.md)
   lists every file, size and key.
3. Test it: `scripts/pack-skin.sh skins/<Name> --watch`, then choose it in *View > Skins*. Open windows update
   when you save.
4. Check that text stays readable in light and dark system appearance, and in a small window.
5. Add `assets/skins/<Name>.png` (a screenshot of the window with some text in it, about 900 px wide).
6. Run `scripts/validate.sh skins/<Name>`, then `scripts/update-readme.py`. Commit the README and `list.json` it writes
   (the website's hub page reads `list.json`), and open the pull request.

Skins can't run code, so review is about the artwork and the licence: draw your own pictures.

## Rules for every pull request

- One plugin or skin per pull request, plus its screenshot and the README rows and `list.json` that
  `scripts/update-readme.py` writes.
- **Don't commit `downloads/`.** A workflow builds the `.n4mplugin` and `.npsz` files after your pull request merges.
- Changing someone else's plugin or skin: tell the author in the pull request (they are named in the file) and keep
  the change small.
- Be kind. See the [Code of Conduct](CODE_OF_CONDUCT.md).

## Reporting a problem

- A plugin or skin that misbehaves: open an issue naming it.
- A plugin that does something harmful, or anything that looks like a security problem: please **don't** open a public
  issue. Use [Report a vulnerability](../../security/advisories/new) on this repository.
- A bug in Notepad4Mac itself belongs in the [app's issues](https://github.com/jurek-zsl/Notepad4Mac/issues).
