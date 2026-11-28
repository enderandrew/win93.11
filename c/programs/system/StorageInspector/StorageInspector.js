import { os } from "/42/api/os.js"
import { diagnostics, inspectIndex } from "/42/api/os/diagnostics.js"
import { panel, node, table, row, button, fmtBytes } from "/42/ui/desktop/shell/diagnosticPanel.js"

export function renderApp(app) {
  return panel(app, "Storage Sense of Dread", "Read-only virtual disk inventory. No clusters were emotionally rearranged.", (root, { signal }) => {
    const status = node(root, "p", "Click Analyze to inspect the virtual filesystem catalog and browser storage estimate."); status.className = "w93diag-status"
    const body = table(root, ["Property", "Reading"])
    const run = button(root, "Analyze virtual disk", async () => {
      run.disabled = true
      status.textContent = "Counting files without opening them…"
      try {
        const before = diagnostics.snapshot().indexChanges
        const counts = await inspectIndex(os.fileIndex.value, { signal })
        let storage = {}
        try { storage = await navigator.storage?.estimate?.() ?? {} } catch {}
        if (signal.aborted) return
        body.replaceChildren()
        for (const [key, label] of [["directories", "Directories"], ["shipped", "Shipped / network file descriptors"], ["links", "Link descriptors"], ["inodes", "Stored inode descriptors"], ["unknown", "Unrecognized descriptors"]]) row(body, [label, counts[key].toLocaleString()])
        const drivers = { "0x10": "Memory", "0x11": "Session Storage", "0x12": "Local Storage", "0x13": "IndexedDB", "0x14": "OPFS" }
        for (const [mask, count] of Object.entries(counts.drivers)) row(body, [`Driver: ${drivers[mask] ?? mask}`, count.toLocaleString()])
        row(body, ["Origin storage usage (estimate)", fmtBytes(storage.usage)])
        row(body, ["Origin storage quota (estimate)", fmtBytes(storage.quota)])
        const changed = before !== diagnostics.snapshot().indexChanges
        status.textContent = (changed ? "Catalog changed during scan; counts are approximate. " : "Analysis complete. ") + "Counts describe descriptors, not unique physical files. Quota includes other same-origin apps. No data modified."
        void os.achievements?.unlock("system.storageinspect")?.catch(console.warn)
        diagnostics.record({ source: "Storage Inspector", title: "Catalog analysis complete", message: `${counts.inodes} stored descriptors; ${counts.shipped} shipped descriptors` })
      } catch (error) { if (!signal.aborted) status.textContent = error.message }
      finally { if (!signal.aborted) run.disabled = false }
    })
  })
}
