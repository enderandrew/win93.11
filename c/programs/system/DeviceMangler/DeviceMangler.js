import { capabilityRows } from "/42/api/os/diagnostics.js"
import { panel, node, table, row, button } from "/42/ui/desktop/shell/diagnosticPanel.js"

export function renderApp(app) {
  return panel(app, "Device Mangler", "Plug and Pray hardware detection. Browser API availability is real; device names are not.", (root) => {
    const tools = node(root, "div")
    tools.className = "w93diag-tools"
    const status = node(root, "p"); status.className = "w93diag-status"
    const body = table(root, ["Device", "Driver / actual browser capability"])
    function scan() {
      body.replaceChildren()
      for (const item of capabilityRows()) row(body, item)
      status.textContent = "Scan complete. No actual hardware was interrogated, installed, disabled or mangled."
    }
    button(tools, "Scan for hardware changes", scan)
    button(tools, "Check for drivers", () => { status.textContent = "The best driver is already pretending to be installed. No downloads were performed." })
    scan()
  })
}
