/*
  Editing helpers for PowerPointless 93: turning a rendered text box into an
  editable one, reading it back into the slide model, and the menus' lists
  (fonts, sizes, colors, shapes, slide layouts).
*/

export const FONTS = ["Arial", "Times New Roman", "Courier New", "Comic Sans MS", "Georgia", "Impact", "Tahoma", "Trebuchet MS", "Verdana", "Wingdings", "Papyrus"]
export const SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 54, 60, 72, 96]
export const COLORS = [
  ["Black", "000000"], ["Maroon", "800000"], ["Green", "008000"], ["Olive", "808000"], ["Navy", "000080"], ["Purple", "800080"],
  ["Teal", "008080"], ["Gray", "808080"], ["Silver", "C0C0C0"], ["Red", "FF0000"], ["Lime", "00FF00"], ["Yellow", "FFFF00"],
  ["Blue", "0000FF"], ["Fuchsia", "FF00FF"], ["Aqua", "00FFFF"], ["White", "FFFFFF"],
]

export const SHAPES = [
  ["Rectangle", "rect"], ["Rounded Rectangle", "roundRect"], ["Oval", "ellipse"], ["Triangle", "triangle"], ["Diamond", "diamond"],
  ["Pentagon", "pentagon"], ["Hexagon", "hexagon"], ["Star", "star5"], ["Right Arrow", "rightArrow"], ["Left Arrow", "leftArrow"],
  ["Up Arrow (Growth)", "upArrow"], ["Down Arrow (Q3)", "downArrow"], ["Chevron", "chevron"], ["Plus", "plus"], ["Speech Callout", "wedgeRectCallout"],
]

const PLACEHOLDER = /^Click to add (title|text|subtitle)$/

/* a paragraph and a text body, with the model's defaults */
export const makePara = (text = "", size = 18, opts = {}) => ({
  level: 0,
  align: opts.align ?? "left",
  marL: opts.bullet ? 30 : 0,
  indent: opts.bullet ? -24 : 0,
  bullet: opts.bullet ? "•" : null,
  spaceBefore: 6,
  size,
  runs: text ? [{ text, size, color: opts.color ?? "000000", b: !!opts.b }] : [],
})
export const makeText = (paras, anchor = "top") => ({ anchor, insets: [10, 5, 10, 5], wrap: true, scale: 1, paras })

export const hasText = (text) => Boolean(text?.paras?.some((p) => p.runs.some((r) => r.text?.trim())))
export const isPlaceholderText = (text) => {
  const all = (text?.paras ?? []).map((p) => p.runs.map((r) => r.text ?? "").join("")).join("\n").trim()
  return PLACEHOLDER.test(all)
}

/* ---------------- edit mode ---------------- */

/**
 * Make a rendered .ppt-text editable. Bullets become CSS (so Enter copies them
 * to the new paragraph), and each paragraph remembers which model paragraph
 * it came from.
 */
export function makeEditable(textEl) {
  ;[...textEl.querySelectorAll(":scope > .ppt-p")].forEach((p, i) => {
    p.dataset.pi = i
    const bullet = p.querySelector(":scope > .ppt-bullet")
    if (bullet) {
      p.dataset.bullet = bullet.textContent
      p.style.setProperty("--hang", bullet.style.width)
      p.style.setProperty("--buc", bullet.style.color)
      bullet.remove()
    }
    // the zero-width space empty paragraphs carry: keep it only while empty
  })
  textEl.contentEditable = "true"
  textEl.spellcheck = false
  textEl.classList.add("editing")
}

const rgbToHex = (rgb) => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb ?? "")
  return m ? [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase() : null
}

/** what the formatting at a text node is, read from the page */
function styleAt(node, p, scale) {
  const el = node.nodeType === 1 ? node : node.parentElement
  const cs = getComputedStyle(el)
  let u = false
  let s = false
  let font = null
  let vert = null
  for (let a = el; a && a !== p.parentElement; a = a.parentElement) {
    const deco = a.style?.textDecorationLine || a.style?.textDecoration || ""
    if (/underline/.test(deco) || a.tagName === "U") u = true
    if (/line-through/.test(deco) || a.tagName === "S" || a.tagName === "STRIKE") s = true
    if (!font && (a.style?.fontFamily || a.getAttribute?.("face"))) font = (a.style.fontFamily || a.getAttribute("face")).split(",")[0].replace(/['"]/g, "").trim()
    if (!vert && /super|sub/.test(a.style?.verticalAlign ?? "")) vert = a.style.verticalAlign
    if (a.tagName === "SUP") vert = "super"
    if (a.tagName === "SUB") vert = "sub"
    if (a === p) break
  }
  const size = Math.round(((parseFloat(cs.fontSize) * 3) / 4 / scale) * 2) / 2
  return {
    b: Number(cs.fontWeight) >= 600 || cs.fontWeight === "bold",
    i: cs.fontStyle === "italic",
    u,
    s,
    size: vert ? undefined : size,
    color: rgbToHex(cs.color),
    font: font && !/^(Calibri|Carlito|Liberation Sans)$/i.test(font) ? font : undefined,
    vert: vert ?? undefined,
  }
}

const sameStyle = (a, b) => ["b", "i", "u", "s", "size", "color", "font", "vert"].every((k) => (a[k] ?? null) === (b[k] ?? null))

/**
 * Read an edited text box back into paragraphs.
 * @param {HTMLElement} textEl the .ppt-text being edited
 * @param {object} old the shape's text before editing
 * @param {{ templateColor?: string|null }} opts
 */
export function readParas(textEl, old, { templateColor = null } = {}) {
  const scale = old.scale || 1
  const blocks = [...textEl.children].filter((el) => /^(P|DIV)$/.test(el.tagName))
  // text typed straight into the box (not in a paragraph) becomes one
  if (!blocks.length && textEl.textContent.trim()) blocks.push(textEl)
  const paras = []
  for (const p of blocks) {
    const base = old.paras[Number(p.dataset.pi)] ?? old.paras.at(-1) ?? { level: 0, align: "left", marL: 0, indent: 0, spaceBefore: 6, size: 18 }
    const para = { ...base, runs: [] }
    para.align = p.style.textAlign || base.align || "left"
    para.level = Number(p.dataset.level ?? base.level ?? 0)
    const bullet = p.dataset.bullet || null
    para.bullet = bullet
    if (bullet) {
      para.marL = 30 + para.level * 36
      para.indent = -24
    } else {
      para.marL = para.level * 36
      para.indent = base.bullet ? 0 : base.indent ?? 0
    }
    const runs = []
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          const text = child.textContent.replace(/​/g, "")
          if (!text) continue
          const st = styleAt(child, p, scale)
          if (templateColor && st.color === templateColor) st.color = undefined
          const last = runs.at(-1)
          if (last && !last.br && sameStyle(last, st)) last.text += text
          else runs.push({ text, ...st })
        } else if (child.nodeType === 1) {
          if (child.tagName === "BR") runs.push({ br: true })
          else if (/^(P|DIV)$/.test(child.tagName) && child !== p) {
            // a paragraph inside a paragraph (pasted text): flatten it
            if (runs.length && !runs.at(-1).br) runs.push({ br: true })
            walk(child)
          } else walk(child)
        }
      }
    }
    walk(p)
    while (runs.length && runs.at(-1).br) runs.pop() // the <br> an empty editable paragraph keeps
    for (const r of runs) {
      if (r.br) continue
      for (const k of Object.keys(r)) if (r[k] === undefined || r[k] === false) delete r[k]
    }
    para.runs = runs
    const sizes = new Set(runs.filter((r) => !r.br && r.size).map((r) => r.size))
    if (sizes.size === 1) para.size = [...sizes][0]
    paras.push(para)
  }
  return paras.length ? paras : [{ ...(old.paras[0] ?? {}), runs: [] }]
}

/** the paragraphs (.ppt-p) the current selection touches inside an element */
export function selectedParas(root) {
  const sel = root.ownerDocument.getSelection()
  if (!sel.rangeCount) return []
  const range = sel.getRangeAt(0)
  const all = [...root.querySelectorAll(":scope > p, :scope > div")]
  const hit = all.filter((p) => range.intersectsNode(p))
  if (hit.length) return hit
  const at = (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement)?.closest("p, div")
  return at && root.contains(at) ? [at] : []
}

/* ---------------- whole-shape formatting (when a box is selected but not being edited) ---------------- */

export function formatAllRuns(text, fn) {
  for (const p of text?.paras ?? []) for (const r of p.runs) if (!r.br) fn(r, p)
}

export const allRuns = (text) => (text?.paras ?? []).flatMap((p) => p.runs.filter((r) => !r.br))
