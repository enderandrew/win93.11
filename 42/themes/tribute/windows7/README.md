# Windows 7 theme for Windows 93.11 v3

A Windows 7 "Aero" theme built on windowsVista.theme.css (Jankenpopp), adapted from HAMSTER7 for Windows 93 v2 (by raymonable,
built on 7.css by khang-nd, MIT).

## Install

Copy into `/42/themes/tribute/`:

    windows7.theme.css
    windows7.theme.js
    windows7/          (orb.svg, orb-hover.svg, wallpaper.svg)

then pick windows7 in Appearance > Theme. It uses the window-button, scrollbar and dropdown images in `windowsVista/`, so keep that folder. If you installed the earlier HAMSTER7 version, delete `hamster7.theme.css`, `hamster7.theme.js` and `hamster7/`.

## What it does

- Glass windows in the Windows 7 colours (Sky by default), with blur, a lighter glass for
  inactive windows, and the hanging minimize / maximize / close strip (red close button)
- Windows 7 buttons, fields, check boxes, radio buttons, group boxes, tabs, menus and menubars,
  tooltips, a green progress bar, column headers and scrollbars
- Glass taskbar with Windows 7 taskbar buttons, and a start orb (a hamster in a glass ball)
- White message boxes with the grey button strip
- Theme options (windows7.theme.js): Window color (the 16 Windows 7 swatches), color
  intensity, transparency on/off, and the system colour table like windows9x

## Not carried over from v2

- The custom two-column start menu, tray and clock: those were built by v2-only JavaScript
- The Windows logo start orb, Aero cursors and Windows 7 user tiles (Microsoft's artwork);
  the orb is an original one, cursors are the browser's
- Windows 7 sounds: it uses the same sounds as windows9x until some are added
