import { clipboardHistory } from "./clipboardHistory.js"
import { Emitter } from "../../lib/class/Emitter.js"
import { assertPath } from "../../lib/syntax/path/assertPath.js"
import { getBasename } from "../../lib/syntax/path/getBasename.js"
import { getDirname } from "../../lib/syntax/path/getDirname.js"
import { fs } from "../fs.js"
import { incrementFilename } from "../fs/incrementFilename.js"
import { normalizeDirname, normalizeFilename } from "../fs/normalizeFilename.js"

/** @import { IconComponent } from "../../ui/media/icon.js" */

export class FileClipboard extends Emitter {
  copied = new Set()
  cutted = new Set()

  isEmpty() {
    return this.copied.size === 0 && this.cutted.size === 0
  }

  get size() {
    return this.copied.size + this.cutted.size
  }

  #updateIcons() {
    if (globalThis.document) {
      for (const icon of /** @type {NodeListOf<IconComponent>} */ (
        document.querySelectorAll(`ui-icon`)
      )) {
        icon.toggleAttribute("cutted", this.cutted.has(icon.value))
      }
    }
  }

  async copy(selection) {
    this.cutted.clear()
    this.copied.clear()
    for (let path of [selection].flat()) {
      assertPath(path)
      path = normalizeFilename(path, { preserveDir: true })
      this.copied.add(path)
    }
    clipboardHistory.record("files", [...this.copied])
    this.emit("copy", this.copied)
    this.#updateIcons()
  }

  async cut(selection) {
    this.cutted.clear()
    this.copied.clear()
    for (let path of [selection].flat()) {
      assertPath(path)
      path = normalizeFilename(path, { preserveDir: true })
      this.cutted.add(path)
    }
    this.emit("cut", this.cutted)
    this.#updateIcons()
  }

  async pasteTo(path, folderEl) {
    path = normalizeDirname(path)
    const isCut = this.cutted.size > 0
    const source = isCut ? this.cutted : this.copied
    if (source.size === 0) return

    const items = []
    for (const item of source) {
      let filename = path + getBasename(item)
      if (normalizeDirname(getDirname(item)) === path) {
        // cut and pasted where it already is: there is nothing to move
        // (it used to be renamed "name (2)")
        if (isCut) continue
        // pasting a copy into the same folder makes a copy, no question asked
        filename = incrementFilename(filename)
      }
      items.push({
        from: item,
        to: item.endsWith("/") && !filename.endsWith("/") ? `${filename}/` : filename,
      })
    }

    // nothing to do: whatever was cut stays cut, ready for another folder
    if (items.length === 0) return

    const { resolveConflicts } = await import("./resolveConflicts.js")
    const resolved = await resolveConflicts(items, {
      onReplace: (to) =>
        to.endsWith("/")
          ? fs.deleteDir(normalizeDirname(to))
          : fs.delete(normalizeFilename(to)),
    })

    const pairs = resolved.map(({ from, to }) => ({
      from,
      to: to.endsWith("/") ? to.slice(0, -1) : to,
    }))
    const added = pairs.map(({ to }) => to)

    // every conflict was skipped: keep the clipboard as it was
    if (added.length === 0) return

    if (isCut) {
      for (const to of added) this.copied.add(to) // paste a cut file again
      this.cutted.clear()
      this.#updateIcons() // nothing is "cut" anymore: un-dim what stayed
    }

    folderEl?.selectAddedIcon(added)

    const { withProgress, recordMove, recordCopy } = await import("./actions.js")

    await withProgress(
      pairs,
      ({ from, to }) => (isCut ? fs.move(from, to) : fs.copy(from, to)),
      {
        title: isCut ? "Moving…" : "Copying…",
        from: getDirname(pairs[0].from) + "/",
        to: path,
        name: ({ to }) => getBasename(to),
      },
    )

    if (isCut) recordMove(pairs)
    else recordCopy(added)
  }
}

export const fileClipboard = new FileClipboard()
