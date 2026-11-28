// Undo for file operations (Ctrl+Z on the desktop and in folders, and
// "Undo Move" in the folder menu). Only moves, renames, copies, trashing and
// new shortcuts are undoable: replacing a file is final, like on Windows.

import { Emitter } from "../../lib/class/Emitter.js"

const LIMIT = 30

class FileUndo extends Emitter {
  /** @type {{ label: string, undo: () => any }[]} */
  stack = []

  /**
   * @param {string} label "Move", "Rename", "Copy", "Delete", "New Shortcut"
   * @param {() => any} undo
   */
  push(label, undo) {
    this.stack.push({ label, undo })
    if (this.stack.length > LIMIT) this.stack.shift()
    this.emit("change", this.peek())
  }

  peek() {
    return this.stack.at(-1)
  }

  get label() {
    const last = this.peek()
    return last ? `Undo ${last.label}` : "Undo"
  }

  async undo() {
    const last = this.stack.pop()
    this.emit("change", this.peek())
    if (!last) return false
    try {
      await last.undo()
    } catch (err) {
      const { alert } = await import("../../ui/layout/dialog.js")
      await alert(`Couldn't undo: ${err?.message ?? err}`, { icon: "error" })
    }
    return true
  }
}

export const fileUndo = new FileUndo()
