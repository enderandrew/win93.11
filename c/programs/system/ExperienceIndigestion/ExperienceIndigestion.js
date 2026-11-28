import { diagnostics } from "/42/api/os/diagnostics.js"
import { panel, node, table, row, button, fmtMs } from "/42/ui/desktop/shell/diagnosticPanel.js"

// A short bounded JavaScript workload, not a native CPU/GPU benchmark.
export async function benchmark({ signal, now = () => performance.now(), yieldTask = () => new Promise((r) => setTimeout(r, 0)), batches = 8 } = {}) {
  let elapsed = 0, checksum = 0
  const operations = 50_000
  for (let batch = 0; batch < batches; batch++) {
    signal?.throwIfAborted()
    const start = now()
    for (let i = 0; i < operations; i++) checksum = Math.imul(checksum ^ i, 1664525) + 1013904223 | 0
    elapsed += Math.max(0, now() - start)
    await yieldTask()
  }
  signal?.throwIfAborted()
  return { operations: operations * batches, elapsed, checksum }
}

export function renderApp(app) {
  return panel(app, "Windows Experience Indigestion", "Measuring your computer's ability to tolerate itself since 1993.", (root, { signal }) => {
    const status = node(root, "p", "Ready. For best results, close the 93 other benchmark applications."); status.className = "w93diag-status"
    const body = table(root, ["Assessment", "Result"])
    const run = button(root, "Run assessment", async () => {
      run.disabled = true
      status.textContent = "Calculating corporate synergy…"
      try {
        const result = await benchmark({ signal })
        if (signal.aborted) return
        body.replaceChildren()
        row(body, ["Actual JS integer workload", `${result.operations.toLocaleString()} iterations`])
        row(body, ["Measured computation time", fmtMs(result.elapsed)])
        row(body, ["Actual elapsed timer resolution", result.elapsed === 0 ? "Below measurable resolution" : `${result.elapsed.toFixed(3)} ms`])
        row(body, ["Emotional stability (fictional)", "2.4 / 9.9"])
        row(body, ["Corporate compliance (fictional)", "0.3 / 9.9"])
        row(body, ["Base score (fictional)", "0.3 — Your computer is technically a computer."])
        status.textContent = "Complete. This is a short JS timing exercise plus satire, not a calibrated hardware rating."
        void globalThis.os?.achievements?.unlock("system.winsat")?.catch(console.warn)
        diagnostics.record({ source: "Experience Indigestion", title: "Assessment completed", message: `${result.operations} iterations in ${result.elapsed.toFixed(3)} ms` })
      } catch (error) { if (!signal.aborted) status.textContent = error.message }
      finally { if (!signal.aborted) run.disabled = false }
    })
  })
}
