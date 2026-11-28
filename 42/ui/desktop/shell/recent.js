// Recent documents: every file opened through os.apps.open is remembered
// (Start > Documents lists them, newest first).

import { getOs, getShellSettings } from "./settings.js"

const MAX_RECENT = 15

// shortcuts and folders are not documents
const isDocument = (path) =>
  typeof path === "string" &&
  !path.endsWith("/") &&
  !/\.(desktop|url)$/i.test(path) &&
  !path.startsWith("/trash/")

async function record(paths) {
  const [os, settings] = await Promise.all([getOs(), getShellSettings()])
  const opened = [paths]
    .flat()
    .filter((path) => isDocument(path) && os.fileIndex.isFile(path))
  if (opened.length === 0) return
  // a new array: that is what gets the settings saved
  settings.recent = [
    ...opened,
    ...settings.recent.filter((path) => !opened.includes(path)),
  ].slice(0, MAX_RECENT)
}

export const recent = {
  /** Menu items for Start > Documents. */
  async menuItems() {
    const [os, settings] = await Promise.all([getOs(), getShellSettings()])
    const items = []
    for (const path of settings.recent) {
      if (!os.fileIndex.isFile(path)) continue // deleted or moved since
      let infos
      try {
        infos = await os.icons.getIconFromPath(path, "16x16")
      } catch {}
      items.push({
        label: infos ? infos.name + infos.ext : path.slice(path.lastIndexOf("/") + 1),
        picto: infos?.image,
        action: () => os.apps.open(path),
      })
    }
    return items
  },

  async clear() {
    const settings = await getShellSettings()
    settings.recent = []
  },
}

export async function initRecent() {
  const os = await getOs()
  const open = os.apps.open
  if (typeof open !== "function" || open.recordsRecent) return
  const wrapped = function (paths, options) {
    record(paths).catch(() => {})
    return open.call(this, paths, options)
  }
  wrapped.recordsRecent = true
  os.apps.open = wrapped
}
