# ExcaliSave

[![CI](https://github.com/callmegautam/ExcaliSave/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/callmegautam/ExcaliSave/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/callmegautam/ExcaliSave?sort=semver)](https://github.com/callmegautam/ExcaliSave/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Chrome and Firefox extension for [excalidraw.com](https://excalidraw.com/): save named snapshots of your canvas, restore them later, and keep updating the same "file" as you draw. Images included. No server, no account needed.

<p align="center">
  <img src="docs/panel.png" alt="ExcaliSave panel on excalidraw.com" width="300" />
</p>

## Why

There are plenty of drawing tools, but Excalidraw is the one I keep coming back to. What kept pushing me toward other tools was saving: Excalidraw's own solution sits behind a paid plan. So I built this, for me first and for anyone in the same boat.

## Features

- Floating launcher on excalidraw.com that opens a small, draggable panel
- **New**, **Save** (update the linked file) and **Save as** (create a new one)
- **Ctrl+S** (Cmd+S on Mac) saves the linked file without opening the panel
- Unsaved-changes dot on the launcher and a **Saved / Unsaved** marker next to the linked file
- Optional **autosave** of the linked file every 2, 5 or 10 minutes
- Thumbnail preview of every save, plus **search** and **sort** (recent, created, name)
- Organize saves in **folders**
- **History** keeps up to 20 earlier versions of each save
- Optional **sync** between browsers through a gist in your own GitHub account
- Restore any save; theme, zoom, background and grid come back with it
- Pasted images are saved with the snapshot and restored correctly
- Warns before **New** or **Restore** would throw away unsaved changes
- **Undo** right after deleting a save
- **Export all** saves (images included) to one JSON file, **Import** them back on any machine
- Clear error messages when something goes wrong instead of failing silently

## Install

ExcaliSave is not on the Chrome Web Store or Firefox Add-ons yet, so Chrome installs it unpacked.

### From a release (easiest)

1. Download `excalisave-vX.Y.Z.zip` from the [latest release](https://github.com/callmegautam/ExcaliSave/releases/latest) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**.
3. Click **Load unpacked** and pick the unzipped folder.
4. Open [excalidraw.com](https://excalidraw.com/). The launcher sits in the top right corner.

### From source

```bash
git clone https://github.com/callmegautam/ExcaliSave.git
cd ExcaliSave
pnpm install
pnpm build
```

Then load the `dist` folder with **Load unpacked** as above.

### Firefox

Firefox 140 or later. Run `pnpm build:firefox`, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick `dist-firefox/manifest.json`. Firefox removes temporary add-ons when it closes, along with their saves, so export first until the signed add-on is published.

### Updating

Replace the folder with the new version and click the reload icon on the ExcaliSave card in `chrome://extensions`. Your saves live in extension storage and are kept across updates.

## How it works

Excalidraw keeps the current scene in the page's `localStorage` and pasted images in IndexedDB. A save copies the scene, its app state (theme, zoom, grid) and every image it references into the extension's own storage (`chrome.storage.local` with the `unlimitedStorage` permission). Restore writes them back and reloads the page.

- **Nothing leaves your browser unless you turn on sync.** No server, no analytics. See the [privacy policy](PRIVACY.md).
- Saves survive clearing excalidraw.com's site data, but are removed if you uninstall the extension. Use **Export all** for backups.
- Saves made with v0.0.1 (stored in excalidraw.com's `localStorage`) are moved to extension storage automatically the first time v0.1 runs. Images were never captured by v0.0.1, so those saves stay image-less.
- The "linked" file is tracked per browser profile on excalidraw.com, so **Save** always updates the file you last restored or created.

## Sync

Press **Sync** in the panel (or click the toolbar icon), then paste a [GitHub token](https://github.com/settings/tokens/new?scopes=gist&description=ExcaliSave) with only the `gist` scope. Press **Sync now** whenever you want to exchange changes.

- The newest change to each save wins. A replaced local copy goes into **History**.
- Deleting a save deletes it on your other devices at their next sync, history included.
- Version history is not synced, and a save over 10 MB is skipped.
- The gist is secret, not private: anyone who has its link can read it.

## Permissions

| Permission         | Why                                                                 |
| ------------------ | ------------------------------------------------------------------- |
| `storage`          | Keep your saves in extension storage instead of the site's storage  |
| `unlimitedStorage` | Drawings with images easily pass Chrome's default 10 MB quota       |
| `excalidraw.com`   | The panel only runs on excalidraw.com, nowhere else                 |

## Keyboard

| Shortcut         | Action                                                        |
| ---------------- | ------------------------------------------------------------- |
| Ctrl+S / Cmd+S   | Save the linked file; with no linked file, opens the panel to name it |
| Enter            | In the name field: Save if a file is linked, otherwise Save as |
| Esc              | Close the panel                                               |

ExcaliSave takes over Ctrl+S on excalidraw.com. Excalidraw's own "save to disk" is still in its main menu.

## Roadmap

- **Next:** publish to the Chrome Web Store and Firefox Add-ons ([listing material](store/listing.md))
- **Later:** automatic sync, Google Drive as a second sync target

See the [changelog](CHANGELOG.md) for what shipped in each release.

## Development

```bash
pnpm install
pnpm dev       # Vite dev server with extension hot reload, load dist/ unpacked
pnpm build     # type check and production build into dist/
pnpm build:firefox  # the same for Firefox, into dist-firefox/
pnpm package   # build both and zip them
```

Branches follow a simple git flow: `main` is always the latest release, `develop` collects the next one, and work happens on `feature/*` or `fix/*` branches. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Author

**Gautam Suthar**, [iamgautamsuthar@outlook.com](mailto:iamgautamsuthar@outlook.com), [@callmegautam](https://github.com/callmegautam)

## License

[MIT](LICENSE)
