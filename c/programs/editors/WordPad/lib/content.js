/*
  Shared helpers for WordPad 93's file formats.

  extractBlocks() turns the editor's HTML into a simple document model that
  the RTF and DOCX writers both understand:

    [{ type: "p", align, list: { kind: "ul" | "ol", n, group } | null, runs: [...] },
     { type: "hr" }]

  where a run is { text, b, i, u, s, size, color, bg, font, vert, href },
  { br: true } or { img: { src, width, height } }.
*/

const BLOCK_TAGS = new Set([
  "P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "BLOCKQUOTE", "PRE",
  "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TD", "TH", "HR", "SECTION", "ARTICLE", "HEADER", "FOOTER", "CENTER",
])

const isBlock = (node) => node.nodeType === 1 && BLOCK_TAGS.has(node.tagName)

// "rgb(255, 0, 0)" → "FF0000"; transparent → null
export function cssColorToHex(value) {
  const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/.exec(value || "")
  if (!m) return null
  if (m[4] !== undefined && Number(m[4]) === 0) return null
  return [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase()
}

function alignOf(el) {
  const a = getComputedStyle(el).textAlign
  if (a === "center") return "center"
  if (a === "right" || a === "end") return "right"
  if (a === "justify") return "justify"
  return "left"
}

// Formatting of a piece of text, read from the browser's computed styles.
// Decorations and backgrounds aren't inherited in CSS, so look up the tree.
function styleOf(textNode, root, defaults) {
  const el = textNode.parentElement
  const cs = getComputedStyle(el)
  let u = false
  let s = false
  let bg = null
  let vert = null
  for (let e = el; e && e !== root; e = e.parentElement) {
    const ecs = getComputedStyle(e)
    const deco = ecs.textDecorationLine || ecs.textDecoration || ""
    if (deco.includes("underline") || e.tagName === "U") u = true
    if (deco.includes("line-through") || e.tagName === "S" || e.tagName === "STRIKE" || e.tagName === "DEL") s = true
    if (!bg) bg = cssColorToHex(ecs.backgroundColor)
    if (!vert && (ecs.verticalAlign === "super" || e.tagName === "SUP")) vert = "super"
    if (!vert && (ecs.verticalAlign === "sub" || e.tagName === "SUB")) vert = "sub"
    if (isBlock(e)) break
  }
  const color = cssColorToHex(cs.color)
  const font = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim()
  const link = el.closest("a")
  return {
    b: Number(cs.fontWeight) >= 600,
    i: cs.fontStyle === "italic" || cs.fontStyle === "oblique",
    u: u && !link, // links are underlined by the browser; that's not formatting
    s,
    size: Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2, // px → pt
    color: color && color !== defaults.color ? color : null,
    bg,
    font: font || defaults.font,
    vert,
    href: link && root.contains(link) ? link.getAttribute("href") : null,
  }
}

function collectRuns(node, root, runs, defaults) {
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const text = child.nodeValue.replace(/[\r\n]+/g, " ")
      if (text) runs.push({ text, ...styleOf(child, root, defaults) })
    } else if (child.nodeType === 1) {
      if (child.tagName === "BR") runs.push({ br: true })
      else if (child.tagName === "IMG") {
        runs.push({ img: { src: child.src, width: child.width || child.naturalWidth || 100, height: child.height || child.naturalHeight || 100 } })
      } else if (child.tagName === "HR") runs.push({ br: true })
      else if (!["SCRIPT", "STYLE"].includes(child.tagName)) collectRuns(child, root, runs, defaults)
    }
  }
}

export function extractBlocks(root) {
  const rootStyle = getComputedStyle(root)
  const defaults = {
    color: cssColorToHex(rootStyle.color),
    font: rootStyle.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
  }
  const blocks = []
  let listGroup = 0

  const paragraph = (runs, align, list = null, heading = 0) => blocks.push({ type: "p", align, list, heading, runs })

  function walk(container) {
    let inline = null // loose inline content gathered into an implicit paragraph
    const flush = () => {
      if (inline) {
        const runs = []
        for (const n of inline) collectRuns({ childNodes: [n] }, root, runs, defaults)
        paragraph(runs, alignOf(container))
        inline = null
      }
    }
    for (const node of container.childNodes) {
      if (!isBlock(node)) {
        if (node.nodeType === 3 && !node.nodeValue.trim() && !inline) continue
        ;(inline ??= []).push(node)
        continue
      }
      flush()
      const tag = node.tagName
      if (tag === "HR") blocks.push({ type: "hr" })
      else if (tag === "UL" || tag === "OL") {
        const group = ++listGroup
        let n = 0
        for (const li of node.children) {
          if (li.tagName !== "LI") continue
          const runs = []
          collectRuns(li, root, runs, defaults)
          paragraph(runs, alignOf(li), { kind: tag === "OL" ? "ol" : "ul", n: ++n, group })
        }
      } else if (tag === "TR") {
        // a table row becomes one paragraph, cells separated by tabs
        const runs = []
        ;[...node.children].forEach((cell, k) => {
          if (k > 0) runs.push({ text: "\t", ...styleOf(cell.firstChild?.nodeType === 3 ? cell.firstChild : { parentElement: cell }, root, defaults) })
          collectRuns(cell, root, runs, defaults)
        })
        paragraph(runs, "left")
      } else if ([...node.childNodes].some(isBlock)) walk(node)
      else {
        const runs = []
        collectRuns(node, root, runs, defaults)
        paragraph(runs, alignOf(node), null, /^H[1-6]$/.test(tag) ? Number(tag[1]) : 0)
      }
    }
    flush()
  }
  walk(root)
  return blocks
}

/* Plain text, with paragraphs on their own lines */
export function blocksToText(blocks) {
  return blocks
    .map((b) => {
      if (b.type === "hr") return "----------------------------------------"
      const prefix = b.list ? (b.list.kind === "ol" ? `${b.list.n}. ` : "• ") : ""
      return prefix + b.runs.map((r) => (r.br ? "\n" : r.img ? "[picture]" : r.text)).join("")
    })
    .join("\n")
}

/* Make HTML from a file safe to show in the editor: no scripts, no event
   handlers, no javascript: links, no remote frames */
export function sanitize(html) {
  const doc = new DOMParser().parseFromString(html, "text/html")
  doc.querySelectorAll("script, style, iframe, frame, object, embed, link, meta, base, form, input, button, textarea, select").forEach((el) => el.remove())
  for (const el of doc.body.querySelectorAll("*")) {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase()
      const value = attr.value.trim().toLowerCase()
      if (name.startsWith("on")) el.removeAttribute(attr.name)
      else if ((name === "href" || name === "src" || name === "xlink:href") && /^(javascript|vbscript|data:text\/html)/.test(value)) {
        el.removeAttribute(attr.name)
      } else if (name === "contenteditable") el.removeAttribute(attr.name)
    }
    if (el.tagName === "A") {
      el.setAttribute("target", "_blank")
      el.setAttribute("rel", "noopener noreferrer")
    }
  }
  return doc.body.innerHTML
}

export const escapeHTML = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/* Turn paragraphs of formatted runs (from the RTF/DOCX/DOC readers) into HTML */
export function runsToHTML(paragraphs) {
  let html = ""
  let openList = null
  for (const p of paragraphs) {
    const listKind = p.list?.kind ?? null
    if (openList && openList !== listKind) {
      html += `</${openList}>`
      openList = null
    }
    if (listKind && !openList) {
      html += `<${listKind}>`
      openList = listKind
    }
    const tag = listKind ? "li" : p.heading ? `h${p.heading}` : "p"
    const style = p.align && p.align !== "left" ? ` style="text-align:${p.align}"` : ""
    let inner = ""
    for (const r of p.runs) {
      if (r.br) inner += "<br>"
      else if (r.img) inner += `<img src="${escapeHTML(r.img.src)}"${r.img.width ? ` width="${Math.round(r.img.width)}"` : ""}${r.img.height ? ` height="${Math.round(r.img.height)}"` : ""}>`
      else if (r.text) {
        const css = []
        if (r.b) css.push("font-weight:bold")
        if (r.i) css.push("font-style:italic")
        const deco = [r.u && "underline", r.s && "line-through"].filter(Boolean).join(" ")
        if (deco) css.push(`text-decoration:${deco}`)
        if (r.size) css.push(`font-size:${r.size}pt`)
        if (r.font) css.push(`font-family:'${r.font.replace(/'/g, "")}'`)
        if (r.color) css.push(`color:#${r.color}`)
        if (r.bg) css.push(`background-color:#${r.bg}`)
        if (r.vert) css.push(`vertical-align:${r.vert === "super" ? "super" : "sub"};font-size:smaller`)
        let text = escapeHTML(r.text)
        if (css.length) text = `<span style="${css.join(";")}">${text}</span>`
        if (r.href) text = `<a href="${escapeHTML(r.href)}">${text}</a>`
        inner += text
      }
    }
    html += `<${tag}${style}>${inner || "<br>"}</${tag}>`
  }
  if (openList) html += `</${openList}>`
  return html
}
