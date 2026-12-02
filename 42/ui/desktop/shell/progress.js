// Windows-style progress dialog: papers flying between two folders and a
// time estimate that means nothing.
//
//   const p = progress({ title: "Copying…", total: 12, from: "/a/", to: "/b/" })
//   p.step("file.txt")      // one more done
//   p.update(50)            // or set the percentage yourself
//   p.done()
//
// It only appears if the job takes longer than `delay` ms (default 400), so
// quick operations don't flash a window. Also available as os.progress().

import { beginOperation } from "./fileOperations.js"
import { dialog } from "../../layout/dialog.js"
import { getIconFromPath } from "../../../api/os/managers/iconsManager/getIconFromPath.js"

const ESTIMATES = [
  (s) => `${s} seconds remaining`,
  (s) => `About ${s * 7} minutes remaining`,
  () => "About 3 years remaining",
  () => "Calculating the time remaining…",
  () => "Less than a second remaining (probably)",
  () => "2 seconds remaining… for the last 5 minutes",
  () => "Time is an illusion. Copying doubly so.",
  (s) => `${s} seconds remaining`,
  () => "Approximately one (1) eternity remaining",
]

const css = `
.ui-progress-fly { position: relative; height: 40px; margin-block: 4px 8px; }
.ui-progress-fly > img { position: absolute; top: 4px; width: 32px; height: 32px; }
.ui-progress-fly > .from { left: 0; }
.ui-progress-fly > .to { right: 0; }
.ui-progress-fly > .paper {
  left: 34px; top: 10px; width: 16px; height: 16px;
  animation: ui-progress-fly 1.1s linear infinite;
}
.ui-progress-fly > .paper:nth-of-type(4) { animation-delay: -0.37s; }
.ui-progress-fly > .paper:nth-of-type(5) { animation-delay: -0.73s; }
@keyframes ui-progress-fly {
  0% { translate: 0 0; rotate: 0deg; opacity: 0; }
  10% { opacity: 1; }
  50% { translate: calc((100cqw - 84px) / 2) -10px; rotate: 160deg; }
  90% { opacity: 1; }
  100% { translate: calc(100cqw - 84px) 0; rotate: 340deg; opacity: 0; }
}
.ui-progress-fly { container-type: inline-size; }
@media (prefers-reduced-motion: reduce) {
  .ui-progress-fly > .paper { animation: none; opacity: 0; }
}
`

let styled = false

export function progress({ title = "Working…", verb, total = 0, from, to, delay = 400 } = {}) {
  let count = 0
  let percent = 0
  let dialogEl
  let closed = false
  let label = ""
  let barEl
  let textEl
  let nameEl
  let estimateTimer
  const start = performance.now()
  const operation = beginOperation({ title, total, from, to })

  const render = () => {
    operation.update(count, percent, label)
    if (!dialogEl) return
    if (barEl) barEl.value = percent
    if (nameEl) nameEl.textContent = label
    if (textEl) textEl.textContent = total ? `${count} of ${total}` : `${Math.round(percent)}%`
  }

  const open = setTimeout(async () => {
    if (closed) return
    if (!styled) {
      styled = true
      const style = document.createElement("style")
      style.textContent = css
      document.head.append(style)
    }

    const [fromIcon, toIcon, paper] = await Promise.all([
      getIconFromPath(from ?? "/", "32x32").then((i) => i?.image, () => undefined),
      getIconFromPath(to ?? "/", "32x32").then((i) => i?.image, () => undefined),
      getIconFromPath("/x.txt", "16x16").then((i) => i?.image, () => undefined),
    ])
    if (closed) return

    dialogEl = await dialog({
      label: title,
      picto: "copy",
      width: 360,
      maximizable: false,
      resizable: false,
      class: { "ui-dialog-progress": true },
      content: {
        tag: ".rows.gap-xs.pa",
        content: [
          {
            tag: ".ui-progress-fly",
            ariaHidden: "true",
            content: [
              fromIcon && { tag: "img.from", src: fromIcon },
              toIcon && { tag: "img.to", src: toIcon },
              ...(paper ? [1, 2, 3].map(() => ({ tag: "img.paper", src: paper })) : []),
            ].filter(Boolean),
          },
          { tag: ".truncate", content: verb ?? title, created: (el) => (nameEl = el) },
          {
            tag: "progress.w-full",
            max: 100,
            value: percent,
            created: (el) => (barEl = el),
          },
          {
            tag: ".cols.gap",
            content: [
              { tag: "span.grow.estimate", content: ESTIMATES[0](3) },
              { tag: "span", created: (el) => (textEl = el) },
            ],
          },
        ],
      },
    })

    // the job ended while the dialog was being built: done() found nothing
    // to close, so close it here instead of leaving it open forever
    if (closed) {
      dialogEl?.close(true)
      return
    }

    const estimateEl = dialogEl.querySelector(".estimate")
    let i = 0
    estimateTimer = setInterval(() => {
      const elapsed = (performance.now() - start) / 1000
      const left = percent > 0 ? Math.max(1, Math.round((elapsed / percent) * (100 - percent))) : 3
      i = (i + 1 + Math.floor(Math.random() * 3)) % ESTIMATES.length
      if (estimateEl) estimateEl.textContent = ESTIMATES[i](left)
    }, 1600)

    render()
  }, delay)

  return {
    step(name) {
      count++
      if (name) label = name
      if (total) percent = Math.min(100, (count / total) * 100)
      render()
    },
    update(value, name) {
      percent = Math.max(0, Math.min(100, Number(value) || 0))
      if (name) label = name
      render()
    },
    done(state = "finished") {
      operation.finish(state)
      closed = true
      clearTimeout(open)
      clearInterval(estimateTimer)
      dialogEl?.close(true)
    },
  }
}

/**
 * Runs `job(item)` for every item with a progress dialog.
 * @template T, R
 * @param {T[]} items
 * @param {(item: T) => Promise<R>} job
 * @param {Parameters<typeof progress>[0] & { name?: (item: T) => string }} [options]
 * @returns {Promise<R[]>}
 */
export async function withProgress(items, job, options = {}) {
  const p = progress({ ...options, total: items.length })
  try {
    return await Promise.all(
      items.map(async (item) => {
        const res = await job(item)
        p.step(options.name?.(item))
        return res
      }),
    )
  } catch (error) {
    p.done("failed")
    throw error
  } finally {
    p.done()
  }
}
