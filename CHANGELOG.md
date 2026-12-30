# Changelog

All notable changes to DrawStash are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-30

### Changed

- Renamed from ExcaliSave to DrawStash, with a new icon. Existing saves and backup files keep working

### Added

- Folders for saves, with a folder filter
- Version history: up to 20 earlier versions of each save, restorable from the list
- Sync between browsers through a secret gist in your own GitHub account
- Firefox build
- A warning, and paused autosave, when the linked save was changed by another tab or a sync

## [0.2.0] - 2026-11-13

Nicer to use: find saves quickly, see what they are, and stop losing work between saves.

### Added

- Thumbnail preview for every save, rendered from the saved scene (images included); older saves get one the first time the list is shown
- Search saves by name and sort by recently updated, created or name; the sort choice is remembered
- Unsaved-changes dot on the launcher and a Saved / Unsaved marker next to the linked file
- Ctrl+S (Cmd+S on Mac) saves the linked file, with a small confirmation next to the launcher; with no linked file it opens the panel to name the save
- Optional autosave of the linked file every 2, 5 or 10 minutes, only when it has unsaved changes
- The linked file is highlighted in the list

### Fixed

- Typing in the panel's text fields also triggered Excalidraw shortcuts: Backspace deleted the selected shapes, letters switched tools and paste went onto the canvas
- A save made right after an edit could miss the last change because Excalidraw writes the scene on a short delay; ExcaliSave now flushes it first
- A save restored from an older Excalidraw version could show as changed straight away

## [0.1.0] - 2026-11-13

Safe to rely on: saves keep their images, survive clearing site data, and never fail silently.

### Added

- Pasted images are saved with each snapshot and restored with it
- Theme, zoom, background and grid (`excalidraw-state`) are saved and restored
- Warning before **New** or **Restore** discards unsaved changes
- **Undo** after deleting a save
- **Export all** saves, images included, to a JSON file, and **Import** them back
- Image count shown next to each save
- `pnpm package` script that zips the build for a release
- CI build on every push and pull request, contributing guide, issue and PR templates

### Changed

- Saves are stored in extension storage (`chrome.storage.local` with `unlimitedStorage`) instead of excalidraw.com's `localStorage`, so they no longer compete with Excalidraw for the 5 MB quota or disappear when site data is cleared
- Saves made with v0.0.1 are migrated automatically on first run
- Save list shows when each save was last updated instead of when it was created

### Fixed

- Images showed as broken after restoring a save
- Save did nothing when `localStorage` was full; failures now show an error in the panel

## [0.0.1] - 2026-04-01

First public version.

### Added

- Floating, draggable launcher and panel on excalidraw.com
- **New**, **Save** and **Save as**, with Save updating the linked file
- List of saves with **Restore** and **Delete**

[Unreleased]: https://github.com/callmegautam/DrawStash/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/callmegautam/DrawStash/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/callmegautam/DrawStash/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/callmegautam/DrawStash/compare/v0.0.1...v0.1.0
[0.0.1]: https://github.com/callmegautam/DrawStash/releases/tag/v0.0.1
