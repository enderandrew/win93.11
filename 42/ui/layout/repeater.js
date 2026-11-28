import { Component } from "../../api/gui/Component.js"

function defaultGetText(item) {
  return typeof item === "string"
    ? item
    : (item?.label ?? item?.text ?? item?.value ?? "")
}

/** An ordered collection with add, edit, remove and move controls. */
export class RepeaterComponent extends Component {
  static plan = {
    tag: "ui-repeater",
    role: "group",
    id: true,
    class: "rows gap-xs",
  }

  /** @type {"top" | "bottom" | "items"} Placement of editing controls. */
  actions = "bottom"
  /** Return a new item; undefined/false cancels. */
  onAdd
  renderElement
  current = -1
  currentItem
  #contentRaw = []
  #rows = []

  get items() {
    return this.#contentRaw
  }
  get content() {
    return this.#contentRaw
  }
  set content(value) {
    this.#contentRaw = value ?? []
    if (this.isRendered) this.rerender()
  }

  highlight(index) {
    this.current = index >= 0 && index < this.items.length ? index : -1
    this.currentItem = this.#rows[this.current]
    for (const [i, el] of this.#rows.entries()) {
      el?.setAttribute("aria-pressed", String(i === this.current))
    }
    this.#updateActions()
  }

  render() {
    this.#actionButtons = []
    this.#rows = []
    const list = {
      tag: ".ui-repeater__list.inset.grow",
      role: "list",
      content: this.items.map((item, index) => ({
        tag: ".ui-repeater__row",
        role: "listitem",
        onfocusin: () => this.highlight(index),
        content: [
          {
            tag: ".ui-repeater__item",
            title: defaultGetText(item),
            content: {
              tag: "span.ui-repeater__text",
              content: this.renderElement
                ? this.renderElement(item, index)
                : defaultGetText(item),
            },
            action: () => this.highlight(index),
            created: (el) => {
              this.#rows[index] = el
            },
          },
          ...(this.actions === "items" ? [this.#controls(index)] : []),
        ],
      })),
    }
    const controls = this.#controls(undefined, this.actions === "items")
    return [
      ...(this.actions === "top" ? [controls] : []),
      list,
      ...(this.actions === "bottom" || (this.actions === "items" && this.onAdd)
        ? [controls]
        : []),
    ]
  }

  created() {
    this.rendered()
  }

  rendered() {
    this.highlight(
      this.#restoreIndex ??
        Math.min(Math.max(0, this.current), this.items.length - 1),
    )
    this.#restoreIndex = undefined
  }

  /** Preserve source order and enable Alt+ArrowUp/Down rearrangement. */
  sortable = false
  /** @type {((item: any, index: number) => any | Promise<any>) | undefined} */
  onEdit
  /** Return false to cancel removal. */
  onRemove
  /** Called with the new source array after an edit, removal, or reorder. */
  onChange
  #actionButtons = []
  #editing = false
  #restoreIndex
  #typed = ""
  #typedAt = 0

  get editable() {
    return Array.isArray(this.#contentRaw) && !this.#editing
  }

  #controls(index, addOnly = false) {
    const selected = () => index ?? this.current
    const button = (label, picto, action, disabled) => ({
      // tag: "button.shrink",
      tag: "button",
      picto,
      title: label,
      aria: { label, controls: this.id },
      action: () => {
        if (index !== undefined) this.highlight(index)
        return action()
      },
      created: (el) => {
        this.#actionButtons.push({ el, disabled })
        this.#updateActions()
      },
    })
    return {
      // tag: ".ui-repeater__actions.gap-xs.shrink",
      tag: ".ui-repeater__actions.cols.shrink",
      role: "group",
      aria: { label: "Item actions" },
      content: [
        ...(this.onAdd && index === undefined
          ? [
              button(
                "Add",
                "plus",
                () => this.add(),
                () => false,
              ),
            ]
          : []),
        ...(this.sortable && !addOnly
          ? [
              button(
                "Up",
                "arrow-up",
                () => this.move(-1),
                () => selected() <= 0,
              ),
              button(
                "Down",
                "arrow-down",
                () => this.move(1),
                () => selected() < 0 || selected() >= this.items.length - 1,
              ),
            ]
          : []),
        ...(this.onEdit && !addOnly
          ? [
              button(
                "Edit",
                "pencil",
                () => this.edit(),
                () => selected() < 0,
              ),
            ]
          : []),
        ...(this.onRemove && !addOnly
          ? [
              button(
                "Remove",
                "trash",
                () => this.removeSelected(),
                () => selected() < 0,
              ),
            ]
          : []),
      ],
    }
  }

  #updateActions() {
    for (const { el, disabled } of this.#actionButtons) {
      el.disabled = !this.editable || disabled()
    }
  }

  /** Insert after the selected item, or into an empty repeater. */
  async add() {
    if (!this.editable || !this.onAdd) return
    const source = this.#contentRaw
    const index = this.current + 1
    this.#editing = true
    this.#updateActions()
    try {
      const item = await this.onAdd(index)
      if (
        item === undefined ||
        item === false ||
        source !== this.#contentRaw ||
        this.signal.aborted
      ) {
        return
      }
      const items = [...source]
      items.splice(index, 0, item)
      await this.#commit(items, index)
    } finally {
      this.#editing = false
      this.#updateActions()
    }
  }

  async #commit(items, index) {
    this.#restoreIndex = Math.min(index, items.length - 1)
    this.content = items
    await this.renderReady
    this.focus()
    this.highlight(this.#restoreIndex ?? Math.min(index, items.length - 1))
    await this.onChange?.([...items])
    this.#updateActions()
  }

  /** Move the focused option by one position in the source array. */
  async move(offset) {
    if (!this.sortable || !this.editable || ![-1, 1].includes(offset)) return
    const index = this.current
    const next = index + offset
    if (index < 0 || next < 0 || next >= this.#contentRaw.length) return
    const items = [...this.#contentRaw]
    const [item] = items.splice(index, 1)
    items.splice(next, 0, item)
    return this.#commit(items, next)
  }

  /** Replace the focused option with the edit callback result; undefined/false cancels. */
  async edit() {
    if (!this.editable || !this.onEdit || this.current < 0) return
    const source = this.#contentRaw
    const index = this.current
    this.#editing = true
    this.#updateActions()
    try {
      const item = await this.onEdit(source[index], index)
      if (
        item === undefined ||
        item === false ||
        source !== this.#contentRaw ||
        this.signal.aborted
      ) {
        return
      }
      const items = [...source]
      items[index] = item
      await this.#commit(items, index)
    } finally {
      this.#editing = false
      this.#updateActions()
    }
  }

  /** Remove the focused option unless the callback cancels. */
  async removeSelected() {
    if (!this.editable || !this.onRemove || this.current < 0) return
    const source = this.#contentRaw
    const index = this.current
    this.#editing = true
    this.#updateActions()
    try {
      if ((await this.onRemove(source[index], index)) === false) return
      if (source !== this.#contentRaw || this.signal.aborted) return
      const items = [...source]
      items.splice(index, 1)
      await this.#commit(items, index)
    } finally {
      this.#editing = false
      this.#updateActions()
    }
  }

  inited() {
    this.tabIndex = 0
    this.addEventListener(
      "keydown",
      (e) => {
        if (e.target.matches("input, textarea, select, [contenteditable]")) {
          return
        }
        let action
        if (
          this.sortable &&
          e.altKey &&
          ["ArrowUp", "ArrowDown"].includes(e.key)
        ) {
          action = () => this.move(e.key === "ArrowUp" ? -1 : 1)
        } else if (e.key === "F2" && this.onEdit) action = () => this.edit()
        else if (e.key === "Delete" && this.onRemove) {
          action = () => this.removeSelected()
        }
        if (!action && !e.altKey && !e.ctrlKey && !e.metaKey) {
          const index = {
            ArrowUp: Math.max(0, this.current - 1),
            ArrowDown: Math.min(this.items.length - 1, this.current + 1),
            Home: 0,
            End: this.items.length - 1,
          }[e.key]
          if (index !== undefined && this.items.length > 0) {
            action = () => this.highlight(index)
          } else if (e.key.length === 1 && e.key !== " ") {
            action = () => this.#typeAhead(e.key)
          }
        }
        if (!action) return
        e.preventDefault()
        e.stopImmediatePropagation()
        action()
      },
      { capture: true, signal: this.signal },
    )
  }

  #typeAhead(key) {
    const now = Date.now()
    this.#typed =
      (now - this.#typedAt < 500 ? this.#typed : "") + key.toLocaleLowerCase()
    this.#typedAt = now
    const query = [...this.#typed].every((letter) => letter === this.#typed[0])
      ? this.#typed[0]
      : this.#typed
    for (let step = 1; step <= this.items.length; step++) {
      const index = (this.current + step) % this.items.length
      if (
        defaultGetText(this.items[index]).toLocaleLowerCase().startsWith(query)
      ) {
        this.highlight(index)
        break
      }
    }
  }
}

export const repeater = Component.define(RepeaterComponent)
