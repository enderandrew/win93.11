import { ConfigFile } from "../ConfigFile.js"
import { getBasename } from "../../../lib/syntax/path/getBasename.js"
import { fs } from "../../fs.js"
import { fileIndex } from "../../fileIndex.js"
import { incrementFilename } from "../../fs/incrementFilename.js"
import { confirm } from "../../../ui/layout/dialog.js"
import { toast } from "../../../ui/layout/toast.js"
import { render } from "../../gui/render.js"
import { removeItem } from "../../../lib/type/array/removeItem.js"
import { explorer } from "../../../ui/desktop/explorer.js"
import { segmentize } from "../../../lib/type/string/segmentize.js"
import { normalizeFilename } from "../../fs/normalizeFilename.js"

const DEFAULTS = {
  infos: {},
}

function warnExists(path) {
  toast(`Impossible to restore, a file named ‘${path}’ already exists.`, {
    icon: "error",
  })
}

class TrashManager extends ConfigFile {
  icon

  iconPlan = {
    id: "trash-icon",
    picto: "user-trash",
    command: "/trash/",
    value: "/trash/",
    label: "Trash",
  }

  /**
   * Names in /trash/ the Trash has no record of (a restore or a move that
   * failed half-way…). They can't be restored, but they can be emptied.
   */
  #strays() {
    try {
      return fileIndex
        .readDir("/trash/")
        .map((name) => name.replace(/\/$/, ""))
        .filter((name) => name in (this.value.infos ?? {}) === false)
    } catch {
      return [] // no /trash/ folder yet
    }
  }

  isEmpty() {
    const registered = this.value.infos //
      ? Object.keys(this.value.infos).length
      : 0
    return registered === 0 && this.#strays().length === 0
  }

  getIcon() {
    if (this.icon) return
    this.icon = document.querySelector("#trash-icon")
    this.icon?.ready.then(() => this.updateIcon())
  }

  updateIcon() {
    this.icon = document.querySelector("#trash-icon")
    if (this.icon) {
      this.iconPlan.picto = this.isEmpty() ? "user-trash" : "user-trash-full"
      this.icon.picto = this.iconPlan.picto
    }
  }

  /**
   * @param {string} path where the item was
   * @param {string} [name] its name in /trash/ when it's already there
   */
  #register(path, name) {
    if (name === undefined) {
      name = getBasename(path)
      if (name in this.value.infos) {
        name = incrementFilename(name, { data: this.value.infos })
      }
    }
    this.value.infos[name] = { path, deleted: Date.now() }
    this.updateIcon()
    this.save()
    return name
  }

  async add(path) {
    path = normalizeFilename(path)
    if (path === "/trash" || path.startsWith("/trash/")) return
    await this.ready
    const name = this.#register(path)
    try {
      await fs.move(path, `/trash/${name}`, { silent: true })
    } catch (err) {
      // it never got there: don't keep a record of it
      delete this.value.infos[name]
      this.updateIcon()
      this.save()
      throw err
    }
    return name
  }

  async restore(nameOrPath, options) {
    await this.ready
    const name = getBasename(nameOrPath)
    if (name in this.value.infos === false) {
      const segments = segmentize(nameOrPath, "/")
      if (segments[0] === "trash") segments.shift()
      if (segments[0] in this.value.infos === false) return
      const folderPath = this.value.infos[segments[0]]?.path
      if (!folderPath) return
      segments.shift()
      const newPath = folderPath + "/" + segments.join("/")
      await fs.move(nameOrPath, newPath, { silent: true })
      return
    }
    const { path } = this.value.infos[name]
    if (await fs.access(path)) {
      if (options?.silent !== true) warnExists(path)
      return
    }
    // Move first, forget after: if the move fails the item is still in the
    // Trash, and must still be listed there to be restored or emptied.
    try {
      await fs.move(`/trash/${name}`, path, { silent: true })
    } catch (err) {
      console.log("trashManager.restore() ->", err.message)
      if (options?.silent !== true) {
        toast(`Impossible to restore ‘${name}’: ${err.message}`, {
          icon: "error",
        })
      }
      return
    }
    delete this.value.infos[name]
    this.updateIcon()
    this.save()
  }

  async restoreAll(options) {
    const entries = Object.entries(this.value.infos)
    const duplicates = new Set()
    const paths = new Set()
    const undones = []
    for (let i = entries.length - 1; i >= 0; i--) {
      const [name, { path }] = entries[i]
      if (paths.has(path)) {
        duplicates.add(path)
        continue
      }
      paths.add(path)
      undones.push(this.restore(name, { silent: options?.silent }))
    }

    if (options?.silent !== true) {
      for (const path of duplicates) warnExists(path)
    }

    await Promise.all(undones)
  }

  async empty(options) {
    if (options?.confirm) {
      const ok = await confirm(
        `%md Do you want to **permanently delete** all items from the Trash?`, // This action cannot be undone.
        {
          icon: "warning",
          agree: "Empty Trash",
        },
      )
      if (!ok) return
    }
    await this.ready
    // everything in /trash/, with or without a record
    const names = [...Object.keys(this.value.infos), ...this.#strays()]
    this.value.infos = {}
    this.save()
    await Promise.all(
      names.map(async (name) => {
        const path = `/trash/${name}`
        try {
          await (fileIndex.isFile(path) ? fs.delete(path) : fs.deleteDir(path))
        } catch (err) {
          console.log("trashManager.empty() ->", err.message)
        }
      }),
    )

    window.dispatchEvent(new CustomEvent("ui:trash.empty"))
    this.updateIcon()
  }

  async init() {
    await super.init()
    this.getIcon()
    this.value.infos ??= {}

    // Only moves matter: copying something out of the Trash leaves it there,
    // and copying something into it doesn't delete the original.
    fs.on("move", (from, to) => {
      if (from.startsWith("/trash/")) {
        // dragged out of the Trash: forget its entry (top-level items only)
        const name = from.slice("/trash/".length).replace(/\/$/, "")
        if (!name.includes("/") && name in this.value.infos) {
          delete this.value.infos[name]
          this.updateIcon()
          this.save()
        }
        return
      }

      if (!to.startsWith("/trash/")) return
      const name = to.slice("/trash/".length).replace(/\/$/, "")
      if (name.includes("/")) return // moved into a folder that's in the Trash
      this.#register(from, name)
    })

    document.addEventListener("ui:explorer.navigate", (e) => {
      e.target.removeTrashButtons?.()
      if (e.target.value.startsWith("/trash/")) {
        const res = render([
          {
            tag: "button",
            picto: "check",
            content: "Restore all",
            disabled: () => this.isEmpty(),
            action: () => this.restoreAll({ confirm: true }),
          },
          {
            tag: "button",
            picto: "cross",
            content: "Empty Trash",
            disabled: () => this.isEmpty(),
            action: () => this.empty({ confirm: true }),
          },
        ])
        const buttons = [...res.children]
        e.target.removeTrashButtons = () =>
          buttons.forEach((btn) => btn.remove())
        e.target.navEl.after(res)
      }
    })

    document.addEventListener("ui:menu.items", (e) => {
      const { openerEl } = e.target
      if (!openerEl) return

      let inContextMenuTrashFolder
      if (openerEl.value?.startsWith("/trash/")) {
        if (openerEl.localName === "ui-folder") {
          inContextMenuTrashFolder = true
        } else {
          const remove = []
          for (const item of e.detail.items) {
            const { label } = item
            if (!label) continue
            if (label.startsWith("Rename")) {
              remove.push(item)
            }
          }
          for (const item of remove) removeItem(e.detail.items, item)
          const folderEl = openerEl.closest("ui-folder")
          e.detail.items.unshift(
            {
              label: "Restore",
              picto: "check",
              action: () => {
                for (const path of folderEl.selection) this.restore(path)
              },
            },
            "---",
          )
        }
      }

      const inTrashIcon = openerEl.id === "trash-icon"

      if (inContextMenuTrashFolder || inTrashIcon) {
        const remove = []
        for (const item of e.detail.items) {
          const { label } = item
          if (!label) continue
          if (label.startsWith("Create") || label.startsWith("Import")) {
            remove.push(item)
          }
        }
        for (const item of remove) removeItem(e.detail.items, item)
        e.detail.items.unshift(
          {
            label: "Empty Trash",
            picto: "cross",
            disabled: () => this.isEmpty(),
            action: () => this.empty({ confirm: true }),
          },
          {
            label: "Restore all",
            picto: "check",
            disabled: () => this.isEmpty(),
            action: () => this.restoreAll(),
          },
          "---",
        )

        if (inTrashIcon) {
          e.detail.items.unshift(
            {
              label: "Open Trash…",
              picto: "window",
              action: () => explorer("/trash/"),
            },
            "---",
          )
        }
      }
    })
  }
}

export const trashManager = new TrashManager("config/trash.json5", DEFAULTS)
trashManager.init()
