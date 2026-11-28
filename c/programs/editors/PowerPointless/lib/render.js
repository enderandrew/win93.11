/*
  Draw a slide from the model into a <div> at its native size (CSS pixels).
  The caller scales it with a CSS transform.

  Presentation: { width, height, slides }
  Slide: { bg, shapes, notes, hidden }
    bg: "RRGGBB" | { image } | { gradient, color } | null
  Shape: { kind: "shape"|"image"|"table"|"chart"|"line", x, y, w, h, rot, flipH, flipV, ... }
    shape: geom, fill, line { color, width, dash }, text
    image: src     table: cols [px], rows [{ h, cells: [{ text, fill, colSpan, rowSpan } | null] }]
  Text: { anchor: top|middle|bottom, insets [l,t,r,b], wrap, scale, paras: [Para] }
  Para: { level, align, marL, indent, bullet, buColor, spaceBefore, lineHeight, size, runs }
  Run: { text, b, i, u, s, size, color, bg, font, vert, href } | { br: true }
*/

const POLYGONS = {
  triangle: "50,0 100,100 0,100",
  rtTriangle: "0,0 100,100 0,100",
  diamond: "50,0 100,50 50,100 0,50",
  parallelogram: "25,0 100,0 75,100 0,100",
  trapezoid: "25,0 75,0 100,100 0,100",
  hexagon: "25,0 75,0 100,50 75,100 25,100 0,50",
  pentagon: "50,0 100,38 82,100 18,100 0,38",
  homePlate: "0,0 80,0 100,50 80,100 0,100",
  chevron: "0,0 80,0 100,50 80,100 0,100 20,50",
  octagon: "30,0 70,0 100,30 100,70 70,100 30,100 0,70 0,30",
  star5: "50,0 61,35 98,35 68,57 79,91 50,70 21,91 32,57 2,35 39,35",
  rightArrow: "0,25 60,25 60,0 100,50 60,100 60,75 0,75",
  leftArrow: "100,25 40,25 40,0 0,50 40,100 40,75 100,75",
  upArrow: "25,100 25,40 0,40 50,0 100,40 75,40 75,100",
  downArrow: "25,0 75,0 75,60 100,60 50,100 0,60 25,60",
  plus: "35,0 65,0 65,35 100,35 100,65 65,65 65,100 35,100 35,65 0,65 0,35 35,35",
  wedgeRectCallout: "0,0 100,0 100,75 45,75 25,100 30,75 0,75",
  cloud: null,
}

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const pt = (n) => (n * 4) / 3
export const fontStack = (font) => `${font ? `'${String(font).replace(/'/g, "")}', ` : ""}'Calibri', 'Carlito', 'Liberation Sans', Arial, sans-serif`

export function bgCSS(bg) {
  if (!bg) return "background:#fff"
  if (typeof bg === "string") return `background:#${bg}`
  if (bg.image) return `background:#fff url("${bg.image}") center/cover no-repeat`
  if (bg.gradient) return `background:${bg.gradient}`
  return "background:#fff"
}

function textHTML(text, { defaultColor = "000000", comic = false } = {}) {
  if (!text) return ""
  const scale = text.scale || 1
  const [l, t, r, b] = text.insets ?? [9.6, 4.8, 9.6, 4.8]
  let html = `<div class="ppt-text" style="position:absolute;inset:0;padding:${t}px ${r}px ${b}px ${l}px;display:flex;flex-direction:column;justify-content:${text.anchor === "middle" ? "center" : text.anchor === "bottom" ? "flex-end" : "flex-start"};${text.wrap === false ? "white-space:nowrap;" : ""}">`
  text.paras.forEach((p, i) => {
    const size = (p.size ?? 18) * scale
    const css = [
      `text-align:${p.align ?? "left"}`,
      `font-size:${pt(size)}px`,
      `line-height:${(p.lineHeight ?? 1) * 1.15}`,
      p.marL ? `padding-left:${p.marL}px` : "",
      p.spaceBefore && i ? `margin-top:${pt(p.spaceBefore * scale)}px` : "",
    ].filter(Boolean)
    let inner = ""
    if (p.bullet) {
      const firstColor = p.buColor ?? p.runs.find((r) => r.color)?.color ?? defaultColor
      const hang = Math.max(12, -(p.indent || 0))
      inner += `<span class="ppt-bullet" style="display:inline-block;width:${hang}px;margin-left:${-hang}px;color:#${firstColor}">${esc(p.bullet)}</span>`
    } else if (p.indent > 0) css.push(`text-indent:${p.indent}px`)
    for (const run of p.runs) {
      if (run.br) {
        inner += "<br>"
        continue
      }
      const rc = [
        run.b ? "font-weight:bold" : "",
        run.i ? "font-style:italic" : "",
        run.u || run.s ? `text-decoration:${[run.u && "underline", run.s && "line-through"].filter(Boolean).join(" ")}` : "",
        run.size && run.size !== p.size ? `font-size:${pt(run.size * scale)}px` : "",
        `color:#${run.color ?? defaultColor}`,
        run.bg ? `background:#${run.bg}` : "",
        !comic && run.font ? `font-family:${fontStack(run.font)}` : "",
        run.vert ? `vertical-align:${run.vert};font-size:smaller` : "",
      ].filter(Boolean)
      const content = esc(run.text).replace(/\t/g, "&emsp;")
      inner += `<span style="${rc.join(";")}">${content}</span>`
    }
    if (!p.runs.length || p.runs.every((r) => r.br || !r.text)) inner += "&#8203;"
    html += `<p class="ppt-p" data-level="${p.level ?? 0}" style="margin:0;${css.join(";")}">${inner}</p>`
  })
  return html + "</div>"
}

export function shapeHTML(shape, opts = {}) {
  const transform = [shape.rot ? `rotate(${shape.rot}deg)` : "", shape.flipH ? "scaleX(-1)" : "", shape.flipV ? "scaleY(-1)" : ""].filter(Boolean).join(" ")
  const box = `position:absolute;left:${shape.x}px;top:${shape.y}px;width:${Math.max(0, shape.w)}px;height:${Math.max(0, shape.h)}px;${transform ? `transform:${transform};` : ""}`
  const cls = `ppt-shape${shape.ph ? ` ph-${shape.ph}` : ""}${shape.extra ? ` ${shape.extra}` : ""}`
  if (shape.kind === "image") return `<div class="${cls}" style="${box}"><img src="${esc(shape.src)}" alt="" draggable="false" style="width:100%;height:100%;display:block;object-fit:fill"></div>`
  if (shape.kind === "line") {
    const c = shape.line?.color ?? "000000"
    const w = shape.line?.width ?? 1
    const [x1, y1, x2, y2] = shape.flipV ? [0, shape.h, shape.w, 0] : [0, 0, shape.w, shape.h]
    return `<svg class="${cls}" style="${box.replace(/transform:[^;]*;/, "")}overflow:visible" width="${shape.w}" height="${shape.h}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#${c}" stroke-width="${w}"${shape.line?.dash === "dashed" ? ' stroke-dasharray="6 4"' : ""}/></svg>`
  }
  if (shape.kind === "table") {
    const total = shape.cols.reduce((a, b) => a + b, 0) || shape.w
    let html = `<div class="${cls}" style="${box}"><table style="border-collapse:collapse;width:100%;table-layout:fixed"><colgroup>${shape.cols.map((c) => `<col style="width:${(c / total) * 100}%">`).join("")}</colgroup>`
    for (const row of shape.rows) {
      html += `<tr style="height:${row.h || 20}px">`
      for (const cell of row.cells) {
        if (!cell) continue
        const fill = cell.fill ? (typeof cell.fill === "string" ? `background:#${cell.fill}` : cell.fill.gradient ? `background:${cell.fill.gradient}` : "") : ""
        html += `<td${cell.colSpan > 1 ? ` colspan="${cell.colSpan}"` : ""}${cell.rowSpan > 1 ? ` rowspan="${cell.rowSpan}"` : ""} style="position:relative;padding:0;border:1px solid ${cell.fill ? "#fff" : "#999"};${fill};vertical-align:top"><div style="position:relative;min-height:${row.h || 20}px">${textHTML(cell.text, opts).replace('position:absolute;inset:0;', "position:relative;")}</div></td>`
      }
      html += "</tr>"
    }
    return html + "</table></div>"
  }
  if (shape.kind === "chart") {
    return `<div class="${cls}" style="${box}border:2px dashed #888;background:#fafafa;display:grid;place-items:center;text-align:center;font:italic ${Math.max(12, Math.min(28, shape.h / 8))}px Georgia, serif;color:#666">📊<br>A chart was here.<br>It showed growth. Probably.</div>`
  }
  // a regular shape
  let fillCSS = ""
  let fillSVG = "none"
  const f = shape.fill
  if (f) {
    if (typeof f === "string") (fillCSS = `background:#${f};`), (fillSVG = `#${f}`)
    else if (f.image) fillCSS = `background:url("${f.image}") center/cover;`
    else if (f.gradient) (fillCSS = `background:${f.gradient};`), (fillSVG = f.color ? `#${f.color}` : "none")
  }
  const ln = shape.line
  const poly = POLYGONS[shape.geom]
  let geomHTML = ""
  let shapeCSS = ""
  if (poly) {
    const pts = poly.split(" ").map((p) => p.split(",").map(Number)).map(([x, y]) => `${(x / 100) * shape.w},${(y / 100) * shape.h}`).join(" ")
    geomHTML = `<svg width="${shape.w}" height="${shape.h}" style="position:absolute;inset:0;overflow:visible"><polygon points="${pts}" fill="${fillSVG}" ${ln ? `stroke="#${ln.color}" stroke-width="${ln.width}"${ln.dash === "dashed" ? ' stroke-dasharray="6 4"' : ""}` : ""}/></svg>`
  } else {
    shapeCSS = fillCSS
    if (ln) shapeCSS += `outline:${ln.width}px ${ln.dash === "dashed" ? "dashed" : "solid"} #${ln.color};outline-offset:${-ln.width / 2}px;`
    if (shape.geom === "ellipse") shapeCSS += "border-radius:50%;"
    else if (shape.geom === "roundRect" || shape.geom === "flowChartAlternateProcess") shapeCSS += `border-radius:${Math.min(shape.w, shape.h) * 0.17}px;`
    else if (shape.geom === "can") shapeCSS += `border-radius:50% / ${Math.min(30, shape.h * 0.15)}px;`
    if (ln && (shape.geom === "ellipse" || shape.geom === "roundRect")) shapeCSS = shapeCSS.replace(/outline:[^;]*;outline-offset:[^;]*;/, `border:${ln.width}px ${ln.dash === "dashed" ? "dashed" : "solid"} #${ln.color};box-sizing:border-box;`)
  }
  return `<div class="${cls}" style="${box}${shapeCSS}">${geomHTML}${textHTML(shape.text, opts)}</div>`
}

export function renderSlide(pres, slide, opts = {}) {
  const el = document.createElement("div")
  el.className = "ppt-slide"
  const bg = opts.template?.bg ?? slide.bg
  el.style.cssText = `position:relative;width:${pres.width}px;height:${pres.height}px;overflow:hidden;${bgCSS(bg)};font-family:${opts.comic ? "'Comic Sans MS','Comic Sans','Chalkboard SE',cursive" : fontStack(null)}`
  if (opts.comic) el.classList.add("comic")
  el.innerHTML = slide.shapes.map((s) => shapeHTML(s, opts)).join("")
  return el
}

export function slideText(slide) {
  const out = []
  for (const s of slide.shapes) {
    const bodies = s.kind === "table" ? s.rows.flatMap((r) => r.cells.filter(Boolean).map((c) => c.text)) : [s.text]
    for (const t of bodies) for (const p of t?.paras ?? []) out.push(p.runs.map((r) => (r.br ? " " : r.text)).join(""))
  }
  return out.filter((l) => l.trim())
}
