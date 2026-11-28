# Windows 93.11 Personal Fork

This is a personal fork made by EnderAndrew - T. J. Brumfield.
99% of the credit goes to the original Windows93.net team.
They have a store. Support them.

Windows 93 was largely built upon open source libraries and
web apps. They put their core Sys42 code on Github. I'm 
assuming a fork is fine from a license standpoint.

## New Apps

- 3d (brought back from v2)
- A Darker Room
- Arena93 (brought back from v2 and updated)
- ASCII Patrol
- BreakHack
- Breakout
- Brogue
- CAH Generator
- Celeste
- CommanderKeen
- Conspiracy Theory Generator
- DriveSqueeze
- DungeonRush
- EaglerCraft
- EpubJS
- Excellent 93
- Flare
- Fortune
- Giana
- Harmony
- Haxima
- HexEd (brought back from v2 and updated)
- Jezzball
- JSPzint
- MadMaze
- Masonic Titles
- Massive Decks (play CAH online)
- MegaZeux
- messEnger (brought back from v2 and updated)
- MirrorMagic
- NetHack 3D
- NeverBall
- NeverPutt
- Oregon Trail
- Outlook Excess
- PdfReader
- PipeDream
- Piskel (brought back from v2 and updated)
- PocketAngband
- PocketZot
- Polybius
- Pong
- ProCommMinus
- Rando
- ScamDisk
- Shakespeare Insult Generator
- Sonic 1
- Sonic 2
- SuperTux
- Task Manager
- TileWorld
- winver
- Wordpad 93
- Zkype (brought back from v2 and updated)
- ZZT

## Updated Apps

- Calculate
- CastleGafa
- Cat Explorer (MAJOR rewrite)
- Chess960 (MAJOR rewrite)
- CodeMirror
- Dangerous
- Defrag
- DoctorMarburgAntivirus (MAJOR rewrite)
- EmojiRPG
- FiboClicker
- Half Life 3
- King of Fighters 93
- Marburg
- Maze
- MediaPlayer
- MineSweeper
- Pinball
- PowerNOOB
- ProgressQuest (MAJOR rewrite)
- Sirtet
- Skifree
- Solitude (MAJOR rewrite)
- Terminal
- TextEdit
- TileGB
- Trollbox
- What If

## New Features

- Achievement System
- Aero Snap
	- Drag a window to the left or right edge and it fills that half; drag it to a corner for a quarter, or to the top to maximize. A see-through outline shows where it will land.
	- Dragging a snapped window away restores its old size under the cursor.
	- Ctrl+Alt+Arrow keys snap the active window. Win+Arrow also works where the browser passes it through.
	- Snapping doesn’t overwrite each window’s saved size and position.
	- A maximized window still can’t be dragged down to un-maximize, as before. Double-click or Restore still un-maximizes it.
- Window shake
	- Shake a window by its title bar and all the others minimize; shake again to bring them back.
- Alt+` switcher
	- Browsers keep Alt+Tab for themselves, so it’s Alt plus the key above Tab.
	- Hold Alt and tap to cycle, Shift+ goes backwards, and releasing Alt switches. Esc cancels.
	- It shows a preview of the selected window.
	- The keypress has to reach the desktop: while an app inside a frame has focus, the switcher won’t open.
- Taskbar thumbnails
	- Hover a taskbar button for about half a second to see a picture of that window. Click the picture to switch to it.
	- Pictures, canvases, and canvas games in same-origin app frames show up. Other app frames show the app’s icon.
	- Text typed into a box since the window opened doesn’t appear in the picture.
- Run dialog
	- Opens from Start → Run…, Ctrl+Alt+R, or Win+R where the browser allows.
	- It runs a command exactly as the Terminal would, so format c:, sudo and the rest behave as in the Terminal.
	- It keeps the last 26 commands as a dropdown, and has a Browse… button.
	- A typo gets “Windows cannot find ‘…’” without closing the dialog.
- Properties
	- Available from the right-click menu on files, folders and folder backgrounds, or with Alt+Enter.
	- The General tab shows type, location, real size and contents, and created, modified and accessed dates. The Details tab is nonsense (“Bitrate: yes”).
	- Each file gets a verdict line:
	- JPG: “It is a JPG file. What more do you need to know?”
	- .exe: “Definitely not a virus.”
	- Empty file: “0 bytes of pure potential.”
	- Recycle Bin: “Things you gave up on.”
	- The Hidden checkbox really works: it renames the file with a leading dot. Read-only refuses with a joke.
	- Folders have no stored dates, so they show “Before time began”.
- Send To
	- Compressed (zipped) Folder: builds a real zip next to the original.
	- Desktop (create shortcut): puts a shortcut on the desktop.
	- Mail Recipient: only appears if an app with “mail” or “outlook” in its name or command is installed, and opens the file in it.
	- Recycle Bin: moves the item to the trash.
	- Floppy (A:): asks you to insert a disk three times, then gives up.
	- My Briefcase, My Friends and The Cloud: each just shows a joke message.
- Shortcuts / Bookmarks
	- “Create Shortcut” on any file or folder makes a .desktop shortcut with the target’s icon and the little arrow.
	- The arrow only appears on these new shortcuts, so the existing app icons on the desktop keep their vanilla look.
	- There is a Favorites section in the Start Menu
- Undo
	- Ctrl+Z in a folder or on the desktop, or the “Undo Move” item in the background menu, reverses the last move, rename, copy, trash, new shortcut or zip.
	- Copies and new items go to the Trash rather than being deleted.
	- Choosing Replace when a name clashes can’t be undone, as on Windows.
- Progress dialog
	- Appears only when a copy, move, paste or zip takes longer than about 0.4 seconds, so quick jobs don’t flash a window.
	- Papers fly between the two folders, and the time estimate is useless (“About 3 years remaining”).
	- It’s also available to apps as os.progress(). Your archive apps can show it during extraction with sevenZip.extract(file, { progress: (n) => p.update(n) }).
- Arrange Icons by
	- Name, Type, Size, Date or Vibes, from the background right-click menu.
	- In folders, folders stay first and the menu shows which sort is active.
	- On the desktop it re-lays the icons in columns. Vibes changes order once a day.
- Screensavers
	- Classic:
		- Starfield Simulation
		- Mystify
		- 3D Flower Box
		- 3D Text
		- 3D Pipes
		- 3D Maze
		- 3D Terrain
		- WipEout 3D
		- Flying Windows 93.11 (little W93 windows flying at you)
		- Bouncing Logo (“IT HIT THE CORNER!!!” when it lands in a corner)
		- Digital Rain
		- Blank Screen
	- Parody:
		- Nyan Cat
		- Flying Staplers
		- Blue Screen of Tranquility: blue screens that tell you to breathe and stretch
		- Defrag Forever: stuck at 99%
		- Assistants on Break: all eight assistants drifting around complaining
		- Marquee of Passive Aggression: scrolling messages, plus your own text if you set one
- Desktop assistants
	- Eight Characters (Clippy, Tacky, Projecta, Stapleton, Sprig, Floppy, Sudo and C.A.R.O.L.)
	- Greetings, tips, unique lines, commentary on launching apps
- Quick launch
- Clock with date tooltip and click to open calendar
- Run Dialog - Added history datalist for autocomplete
- Virtual Desktops
- Task Manager
- Windows update
- Windows Activation
- More open/close animations
- Wobbly windows, trails and other window dragging effects
- Throwing a window
- Tray icons

## Bug Fixes

1. **Markdown / HTML injection.** `sanitize()` was a no-op. It now uses
   DOMPurify 3.4.17 (`42/lib/dom/vendor/purify.js`). `%md` render output,
   About boxes, toasts and clipboard messages are sanitized or escaped.
   `javascript:` / `vbscript:` links are neutered, `data:` only for non-SVG
   images, and `target=_blank` links get `rel=noopener noreferrer`.
2. **IPC origin check.** Messages are only accepted from registered buses,
   parent/opener, same-origin windows, or our own sandboxed iframes.
3. **fs.move** no longer refuses moving `/a/foo` to `/a/foobar`.
4. **Rename / paste** no longer overwrite: rename refuses existing names and
   invalid names (`/`, `\`, `.`, `..`), paste and copy pick `name (2)`.
5. **BrowserDriver.append** works (it rebuilt the blob wrong).
6. **BrowserDriver.write** keeps the index entry when the file lived in
   another driver.
7. **Trash** listener now matches moves in and out of `/trash`, and the
   restored item leaves the trash list.
8. **`$` and `%` in file names** are no longer mangled by env expansion or
   URI decoding.
9. **Copying an empty folder** awaits `writeDir`.
10. **threadify**: calling a destroyed thread throws an `AbortError`, and
    pending calls reject instead of hanging forever.
11. **IPC ask** replies with the error when the handler throws, and the ask
    queue no longer leaks.
12. **Dragging out of an iframe app** no longer crashes; `fs.js` now
    registers the `IPCDriver` handler that iframe apps call.
13. **Files starting with $** previously these files could not be created,
    deleted, or extracted from an archive.
14. **Archiver** previously the archiver app would occasionally fail with
    no error because of a threads issue. It now fails back to a single-threaded
	library.
15. **api/ipc/thread.w.js** a worker returning a Blob, ArrayBuffer, typed
    array, Date, Map or similar got turned into a remote "class proxy" full of
    functions. Those now arrive as real values. A `null` result crashed it too.
16. **ui/media/picto.js** if `pictos.svg` failed to load, every picto waited
    forever.
17. **CodeEditor.js** removed a leftover `console.log(key)`.
18. **Service worker cache** could serve stale and wrong responses
19. **A settings write can be lost** If a second write to the same file starts
    while the first is still writing, the first one’s cleanup deletes the second’s
	pending entry and removes the unload guard.
20. **?exec= filter is bypassable** Check for "js", 'js' and \js
21. **Closing a window with a cross-origin iframe throws** wrapped in try/catch
22. **Taskbar titles lose their last character** When the title doesn’t contain
    " - AppName", indexOf returns -1 and slice(0, -1) chops a letter
23. **Progress dialogs can stick forever** Check closed again after the await.
24. **Desktop icons can stack or land off-screen.** Clamped
25. **Release reconcilation failure** desktopResponse is never declared or assigned
26. **Make existing-directory creation non-destructive** Trying to create a new
    directory with the same name as an existing directory could erase the first.
27. **Make storage-driver migration failure-safe**
28. **Await filesystem metadata persistence**
29. **Preserve configuration files on storage errors**
30. **Require confirmation for destructive resets**
31. **Retire the legacy cache installer**
32. **Restrict cache cleanup to system-owned caches**
33. **Retain a verified rollback release**
34. **Add service worker activation timeout and retry handling**
35. **Await desktop initialization**
36. **Remove duplicate stylesheet loading**
37. **Batch filesystem metadata writes**
38. **Limit concurrent file transfers**
39. **Optimize application registry reconciliation**
40. **Centralize audio context lifecycle management**
41. **Replace frequent iframe scans with event-driven discovery**
42. **Fix Start menu concurrency and usage counts**
43. **Clean up retained window references**
44. **Correct screensaver timer and password lifecycle**
45. **Improve background timer management**

Also: INI values stay lossless (`1.10`, `007` stay strings, keys with
spaces work, `#` comments), CBOR handles BigInt and buffer growth,
Markdown links with parentheses (Wikipedia URLs), `postfixPath` keeps a
folder's trailing slash, `open()` no longer rewrites the whole file index
on every read, stray `console.log`s removed.

## New File Types
- .3g2
- .ac3
- .aif
- .aifc
- .aiff
- .amr
- .ape
- .asf
- .au
- .avi
- .avif
- .awb
- .caf
- .ccl
- .dat
- .dib
- .divx
- .doc
- .docx
- .dsg
- .dts
- .dv
- .eac3
- .eml
- .epub
- .f4v
- .flv
- .heic
- .heif
- .icns
- .iff
- .ilbm
- .jfif
- .jpe
- .lbm
- .m2ts
- .mka
- .mlv
- .mpc
- .mpg
- .mts
- .odp
- .ods
- .odt
- .pam
- .pbm
- .pcx
- .pdf
- .pgm
- .pgn
- .piskel
- .pjp
- .pjpeg
- .ppm
- .pnm
- .ppt
- .pptx
- .psb
- .psd
- .qoi
- .ra
- .ram
- .rm
- .rmvb
- .tga
- .tiff
- .tta
- .vob
- .voc
- .wad
- .wma
- .wv
- .xbm
- .xls
- .xlsx
- .xsd
- .xpm

## Library updates

| Library | Was | Now | Where |
|---|---|---|---|
| three.js | 0.181 | 0.187.0 | `c/libs/threejs/0.187/` |
| xterm.js | 5.5 | @xterm/xterm 6.0.0, unicode11 0.9.0, webgl 0.19.0 | `c/libs/xterm/6.0/` |
| CodeMirror | 6.39 | view 6.43.15, state 6.7.6, language 6.13.1 (+ all lang packs) | `c/libs/codemirror/6.43/` |
| zip | libzip borrowed from js-dos 8.3 | fflate 0.8.3 | `42/formats/compression/vendor/fflate.js` |
| 7-Zip | old asm.js build | 7z-wasm 1.2.0 (7-Zip 24.09) | `c/libs/7z-wasm/1.2/` |
| music-metadata | old bundle | 12.3.4 | `42/formats/metadata/parseAudioMetadata.js` |
| ua-parser-js | 0.7.31 | 1.0.41 (MIT, not the AGPL 2.x) | `42/api/env/parseUserAgent.js` |
| js-dos / emulators | 8.3 | 8.5.3 / 8.5.2 | `c/libs/js-dos/8.5/` |
| animate.css | 4.1 | 4.1.1 | `c/libs/animate-css/4.1/animate.css` |
| Markdown | micro-down | micro-down + DOMPurify | kept, see below |
| EmulatorJS | 4.2.2 | nightly | `c/libs/retroarch/cores` |

### Notes per library

- **CodeMirror 6.43** is a full rebuild with the same layout as 6.39
  (`lib/`, `langs/`, `keymaps/`, `extensions/`, shared `chunks/`). All 145
  languages in `langs.js` load. `lib/search.js` still exposes
  `searchState` and `searchConfigFacet` for the custom search panel.
  - The build script is in `tools/codemirror-build/` in the libs zip.
- **three.js 0.187**: the addons have their `"three"` imports rewritten to
  relative paths, as in 0.181. 
- **xterm 6**: `terminal.js` now passes `allowProposedApi` as an option
  instead of poking `_core`. `fit.js` matches the official fit addon 0.11.
- **zip**: `zip.extract()` now accepts a File/Blob. Before, a Blob silently
  gave an empty archive. It also returns nested files with their full path
  (`dir/a.txt`) and refuses `../` paths. `zip.pack(files)` is new and takes
  the same input as `tar.pack`. The core no longer depends on js-dos.
- **7-Zip**: runs as a module worker. It reads 7z, zip, rar, tar, gz, bz2,
  xz, iso, cab and more. It rejects on errors (it used to hang) and accepts
  `{ password }`. Licence: LGPL plus the unRAR restriction (see
  `License.txt`).
- **Markdown**: kept micro-down rather than switching to marked. 42 uses
  micro-down's own syntax (`&[]` embeds, `"""` blocks, `#[anchor]`), which
  marked doesn't have, and DOMPurify now makes its output safe.

## Misc

- IPC handlers now receive one extra last argument,
  `{ source, origin, iframe }`. A handler that forwards all its arguments
  through `postMessage` should drop it, because Window objects can't be
  cloned.
- Dragging from an iframe app no longer crashes, but the drop hint is still
  commented out (`IframeDropzoneHint`), so the feature is still partial.
- `$` / `%` names: `%XX` in a path is only decoded when no file with the
  literal name exists.