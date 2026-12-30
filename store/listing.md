# Store listing

Text and answers to paste into the Chrome Web Store and Firefox Add-ons forms.

## Summary

Save, restore and organize named Excalidraw canvases, images included.

## Description

ExcaliSave adds named saves to excalidraw.com.

- Save the canvas under a name, restore it later, and keep updating it with Ctrl+S
- Images you pasted are saved with the drawing
- Folders, search, sorting and thumbnails
- Version history for each save
- Optional autosave
- Export and import everything as one file
- Optional sync between browsers through a gist in your own GitHub account

No account and no server. Your drawings stay in your browser unless you turn on sync.

ExcaliSave is an independent project and is not affiliated with Excalidraw.

## Category and language

Productivity (Chrome: Workflow and Planning). English.

## Images

- `screenshot-1-panel.png`, `screenshot-2-sync.png` (1280x800)
- `promo-440x280.png`
- Icon: `public/icon128.png`

## Privacy

Privacy policy URL: https://github.com/callmegautam/ExcaliSave/blob/main/PRIVACY.md

Single purpose: save and restore named Excalidraw drawings.

| Permission | Justification |
| --- | --- |
| `storage` | Keeps the saves and settings |
| `unlimitedStorage` | Drawings with images exceed the 10 MB default |
| `excalidraw.com` content script | Reads the current drawing to save it and writes it back to restore it |

Remote code: none.

Data usage: tick **Authentication information** (the GitHub token) and **Website content** (drawings), both sent only to GitHub when the user turns on sync. Certify that data is not sold, not used for unrelated purposes and not used for lending.

## Firefox source submission

Firefox asks for sources because the code is bundled. Upload a zip of the repository with these steps: Node 22, pnpm 10, `pnpm install --frozen-lockfile`, `pnpm build:firefox`, output in `dist-firefox/`.

## Publishing steps

1. Merge to `main`, so the privacy policy URL works, then run `pnpm package`.
2. Chrome: register at https://chrome.google.com/webstore/devconsole (one time fee), upload `excalisave-v<version>.zip`, fill the forms above, submit.
3. Firefox: sign in at https://addons.mozilla.org/developers/, upload `excalisave-firefox-v<version>.zip` and the source zip, submit.
