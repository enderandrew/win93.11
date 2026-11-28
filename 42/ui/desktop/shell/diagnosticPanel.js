// Native app render-plan helper. All dynamic content is assigned as text.
import { visibleInterval, watchDisconnect } from "./visibleInterval.js"

export function node(parent, tag, text) {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = String(text)
  parent?.append(el)
  return el
}
export function button(parent, label, action) {
  const el = node(parent, "button", label)
  el.type = "button"
  el.addEventListener("click", action)
  return el
}
export function table(parent, headers, { compact = false } = {}) {
  const wrap = node(parent, "div")
  wrap.className = compact ? "w93diag-scroll w93diag-compact" : "w93diag-scroll"
  const t = node(wrap, "table")
  const head = node(node(t, "thead"), "tr")
  for (const label of headers) node(head, "th", label).scope = "col"
  return node(t, "tbody")
}
export function row(body, values) {
  const tr = node(body, "tr")
  for (const value of values) node(tr, "td", value)
  return tr
}
export function select(parent, label, options) {
  const lab = node(parent, "label", `${label} `)
  const el = node(lab, "select")
  for (const [value, name] of options) node(el, "option", name).value = value
  if (options.length) el.value = options[0][0]
  return el
}
export const fmtBytes = (n) => Number.isFinite(n) ? `${(n / 1048576).toLocaleString(undefined, { maximumFractionDigits: 1 })} MiB` : "Not reported"
export const fmtMs = (n) => Number.isFinite(n) ? `${Math.round(n).toLocaleString()} ms` : "Not reported"

export function panel(app, heading, subtitle, setup) {
  return {
    tag: "div",
    class: "w93diag",
    created(root) {
      const style = node(root, "style")
      style.textContent = `
        .w93diag { box-sizing:border-box; padding:8px; display:flex; flex-direction:column; gap:8px; height:100%; min-height:0; overflow:auto; color:var(--panel-fg,inherit); background:var(--panel-bg,transparent); }
        .w93diag-header { display:flex; align-items:center; gap:10px; padding:10px; background:var(--document-bg); color:var(--document-fg); border:1px solid var(--main-bdc); }
        .w93diag-header img[hidden] { display:none; }
        .w93diag-header img { flex:none; width:32px; height:32px; image-rendering:pixelated; object-fit:contain; }
        .w93diag-header div { min-width:0; }
        .w93diag h2 { margin:0 0 4px; font-size:1.2em; }
        .w93diag h3 { margin:6px 0 0; padding:4px 0; border-bottom:1px solid var(--main-bdc); font-size:1.05em; }
        .w93diag p { margin:0; line-height:1.4; overflow-wrap:anywhere; }
        .w93diag-tools { display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:5px; border:1px solid var(--main-bdc); }
        .w93diag label { display:inline-flex; align-items:center; flex-wrap:wrap; gap:4px; max-width:100%; }
        .w93diag input:not([type=checkbox]),.w93diag select { min-width:0; max-width:100%; }
        .w93diag button { max-width:100%; white-space:normal; }
        .w93diag-scroll { overflow:auto; min-height:100px; flex:1 0 120px; border:1px solid var(--main-bdc); background:var(--document-bg); color:var(--document-fg); }
        .w93diag-compact { flex:0 0 auto; min-height:0; }
        .w93diag table { width:100%; border-collapse:collapse; text-align:left; font-variant-numeric:tabular-nums; }
        .w93diag td,.w93diag th { border-bottom:1px solid color-mix(in srgb,currentColor 20%,transparent); padding:5px 7px; vertical-align:top; overflow-wrap:anywhere; white-space:pre-wrap; }
        .w93diag tbody tr:nth-child(even) { background:color-mix(in srgb,var(--document-fg) 5%,transparent); }
        .w93diag tbody tr:hover { background:color-mix(in srgb,var(--highlight-bg,var(--main-accent-bg)) 15%,transparent); }
        .w93diag th { position:sticky; top:0; background:var(--panel-bg); color:var(--panel-fg); border-bottom:1px solid var(--main-bdc); z-index:1; }
        .w93diag td button { margin:2px 3px 2px 0; }
        .w93diag td input:not([type=checkbox]):not([type=radio]) { width:100%; box-sizing:border-box; }
        .w93diag-network { display:flex!important; flex-wrap:nowrap!important; align-items:center; gap:10px!important; padding:9px; border-bottom:1px solid color-mix(in srgb,currentColor 25%,transparent); cursor:pointer; }
        .w93diag-network:has(input:checked) { background:var(--highlight-bg,var(--main-accent-bg)); color:var(--highlight-fg,var(--main-accent-fg)); }
        .w93diag-network-bars { font-family:var(--font-mono,monospace); min-width:4ch; flex:none; }
        .w93diag-network-info { display:flex; flex-direction:column; gap:3px; min-width:0; overflow-wrap:anywhere; }
        .w93diag-network-info small { font-size:.9em; }
        .w93diag-unread td:first-child { border-inline-start:3px solid var(--main-accent-bg); font-weight:bold; }
        .w93diag textarea { width:100%; box-sizing:border-box; resize:vertical; min-height:70px; }
        .w93diag-status { font-size:.95em; padding:5px 7px; border:1px solid var(--main-bdc); background:var(--document-bg); color:var(--document-fg); }
        .w93diag-meter { width:100%; height:70px; border:1px solid var(--main-bdc); }
        .w93cp { padding:4px; gap:4px; overflow:hidden; }
        .w93cp > .w93diag-header { display:none; }
        .w93cp-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:4px; padding:4px; border-bottom:1px solid var(--main-bdc); }
        .w93cp-toolbar input { flex:1 1 100px; width:100px; }
        .w93cp-toolbar select { flex:1 1 150px; min-width:min(120px,100%); max-width:220px; }
        .w93cp-toolbar button[aria-pressed=true] { outline:1px dotted currentColor; outline-offset:-4px; }
        .w93cp-main { display:flex; flex:1 1 auto; min-height:0; min-width:0; border:1px solid var(--main-bdc); background:var(--document-bg); color:var(--document-fg); container-type:inline-size; }
        .w93cp-sidebar { flex:0 0 155px; padding:12px; overflow:auto; border-right:1px solid var(--main-bdc); background:linear-gradient(135deg,color-mix(in srgb,var(--main-accent-bg) 10%,var(--document-bg)),var(--document-bg) 70%); }
        .w93cp-sidebar h2 { margin:8px 0; padding-bottom:8px; border-bottom:1px solid var(--main-accent-bg); overflow-wrap:anywhere; }
        .w93cp-sidebar img,.w93cp-item img { image-rendering:pixelated; object-fit:contain; flex:none; }
        .w93cp-area { flex:1; min-width:0; min-height:0; overflow:auto; padding:6px; }
        .w93cp-grid { display:grid; align-content:start; gap:4px; }
        .w93cp-large { grid-template-columns:repeat(auto-fill,minmax(min(100%,102px),1fr)); }
        .w93cp-small { grid-template-columns:repeat(auto-fill,minmax(min(100%,175px),1fr)); }
        .w93cp .w93cp-item { display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:5px; min-width:0; min-height:86px; height:auto; padding:6px 3px; background:transparent; color:var(--document-fg); border:1px solid transparent; border-radius:0; border-image:none; box-shadow:none; text-shadow:none; font:inherit; white-space:normal; text-align:center; cursor:default; overflow:visible; text-overflow:clip; }
        .w93cp .w93cp-small .w93cp-item { flex-direction:row; min-height:26px; text-align:left; padding:4px; }
        .w93cp .w93cp-small .w93cp-item span { flex:1 1 0; }
        .w93cp .w93cp-item span { min-width:0; max-width:100%; overflow-wrap:anywhere; white-space:normal; overflow:visible; text-overflow:clip; line-height:1.25; flex-shrink:0; }
        .w93cp .w93cp-item:hover { border-color:var(--main-accent-bg); }
        .w93cp .w93cp-item[aria-pressed=true] span { background:var(--highlight-bg,var(--main-accent-bg)); color:var(--highlight-fg,var(--main-accent-fg)); outline:1px dotted currentColor; }
        .w93cp .w93cp-item:focus-visible { outline:2px dotted var(--main-accent-bg); outline-offset:-2px; }
        .w93cp-settings { flex:1; min-width:0; min-height:0; overflow:auto; padding:10px; background:var(--panel-bg); color:var(--panel-fg); }
        .w93cp-settings > * { margin-bottom:8px; }
        .w93cp-footer { display:flex; justify-content:space-between; flex-wrap:wrap; gap:4px; }
        .w93cp-footer span { border:1px solid var(--main-bdc); padding:3px 6px; }
        .w93cp [hidden] { display:none!important; }
        @container (max-width:420px) { .w93cp-sidebar { display:none; } }
      `
      const header = node(root, "div"); header.className = "w93diag-header"
      if (typeof app.getIcon === "function") {
        const src = app.getIcon("32x32")
        if (src) { const img = node(header, "img"); img.alt = ""; img.src = src; img.addEventListener("error", () => { img.hidden = true }, {once:true}) }
      }
      const copy = node(header, "div")
      node(copy, "h2", heading)
      node(copy, "p", subtitle)
      const controller = new AbortController()
      const stops = []
      let disposed = false
      function dispose() {
        if (disposed) return
        disposed = true
        controller.abort()
        for (const stop of stops.splice(0)) stop()
      }
      // App.ready resolves after the actual dialog has been inserted and
      // initialized. Never rely on a fixed delay for asynchronous rendering.
      const mount = () => {
        if (disposed) return
        if (!root.isConnected || app.signal?.aborted) return dispose()
        stops.push(watchDisconnect(root, dispose))
        try {
          setup(root, {
            signal: controller.signal,
            interval(fn, ms) { stops.push(visibleInterval(fn, ms, { active: () => root.isConnected && !controller.signal.aborted })) },
          })
        } catch (error) { node(root, "p", `Diagnostic failed: ${error.message}`) }
      }
      Promise.resolve(app.ready).then(mount, dispose)
      if (app.signal?.aborted) dispose()
      else {
        app.signal?.addEventListener("abort", dispose, { once: true })
        stops.push(() => app.signal?.removeEventListener("abort", dispose))
      }
    },
  }
}
