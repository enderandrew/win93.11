import { fs } from "../fs.js"
import { decodeINI } from "../../formats/data/INI/decodeINI.js"

// Shortcut files: .desktop (freedesktop.org) and .url (Windows Internet
// Shortcut). Both decode to the same shape: { Type, Name, Exec, URL, Icon }.
export const SHORTCUT_EXTENSIONS = /\.(desktop|url)$/i
export const isShortcutPath = (path) =>
  typeof path === "string" && SHORTCUT_EXTENSIONS.test(path)
export const isWebShortcutPath = (path) =>
  typeof path === "string" && /\.url$/i.test(path)

// a section, tolerating "[desktop entry]" or "[internetshortcut]" written by hand
function findSection(decoded, name) {
  const lower = name.toLowerCase()
  const section =
    decoded[name] ??
    Object.entries(decoded).find(([key]) => key.toLowerCase() === lower)?.[1]
  return section && typeof section === "object" ? section : undefined
}

const stemOf = (path) =>
  path
    .split("/")
    .pop()
    .replace(/\.(desktop|url)$/i, "")

export async function decodeDesktopEntry(path) {
  const text = await fs.readText(path)
  if (!text) return

  const decoded = decodeINI(text.replace(/^﻿/, ""))

  // [InternetShortcut]
  // URL=https://example.com/
  // IconFile=https://example.com/favicon.ico
  if (isWebShortcutPath(path)) {
    const ini = findSection(decoded, "InternetShortcut")
    if (!ini?.URL) return
    return {
      Type: "Link",
      Name: ini.Name || stemOf(path),
      URL: String(ini.URL),
      Icon: typeof ini.IconFile === "string" && ini.IconFile ? ini.IconFile : undefined,
      Comment: ini.Comment,
    }
  }

  // [Desktop Entry]
  // Type=Link
  // URL=https://example.com/   <- a web shortcut, the freedesktop.org way
  const ini = findSection(decoded, "Desktop Entry")
  if (!ini) return
  if (ini.URL !== undefined) ini.URL = String(ini.URL)
  return ini
}
