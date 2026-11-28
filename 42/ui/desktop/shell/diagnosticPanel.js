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
export function table(parent, headers) {
  const wrap = node(parent, "div")
  wrap.className = "w93diag-scroll"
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
        .w93diag { box-sizing:border-box; padding:10px; display:flex; flex-direction:column; gap:8px; height:100%; min-height:0; overflow:auto; color:inherit; }
        .w93diag h2 { margin:0; font-size:1.2em; }
        .w93diag p { margin:0; line-height:1.4; }
        .w93diag-tools { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
        .w93diag-scroll { overflow:auto; min-height:0; flex:1 1 auto; border:1px inset #888; }
        .w93diag table { width:100%; border-collapse:collapse; text-align:left; }
        .w93diag td,.w93diag th { border-bottom:1px solid #8885; padding:4px 6px; vertical-align:top; overflow-wrap:anywhere; white-space:pre-wrap; }
        .w93diag th { position:sticky; top:0; background:var(--ButtonFace,ButtonFace); color:var(--ButtonText,ButtonText); z-index:1; }
        .w93diag textarea { width:100%; box-sizing:border-box; resize:vertical; min-height:70px; }
        .w93diag-status { font-size:.9em; opacity:.85; }
        .w93diag-meter { width:100%; height:70px; border:1px inset #888; }
      `
      node(root, "h2", heading)
      node(root, "p", subtitle)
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
