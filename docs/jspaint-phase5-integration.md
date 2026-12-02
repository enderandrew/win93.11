# JSPaint Phase 5 integration

This branch changes the Windows 93 shell only. Install the matching JSPaint Phase 5 build from enderandrew/jspaint (phase1-reliability) under c/programs/editors/JSPaint/. The source manifest includes the launcher. Do not copy generated bundles from older builds into this branch.

Paint invitation format: p_ followed by 32 lowercase hexadecimal digits. /?paint=TOKEN launches jspaint --join=TOKEN after boot, removes the consumed parameter, and leaves Chess960 and explicit exec handling unchanged. Safe mode suppresses invitation launches. Paint collaboration is intentionally unavailable until the Phase 6 server and Phase 7 client are installed; this routing does not imply a working multiplayer connection.

Apps may supply beforeClose (returns true to allow the normal close), and prepareForDesktopExit (bounded best-effort flush). Existing apps without these hooks retain previous behavior. Restart, safe restart and shutdown await the exit preparation for at most four seconds. Normal close uses the existing close event/animation flow only after approval. Forced removal, browser reload, tab close and process crashes are not guaranteed to flush.

Test with the matching Paint build: virtual filesystem open, Save As, overwrite, canceled file selection, dirty close Cancel/Discard/Save, minimize/restore, restart/shutdown, invalid invites and safe mode, and unchanged Chess960 invites. Full browser validation is outstanding.
