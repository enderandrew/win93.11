import { os } from "/42/api/os.js"
import { WIFI_NETWORKS, scanNetworks } from "/42/ui/desktop/shell/parodyCatalog.js"
import { panel, node, button } from "/42/ui/desktop/shell/diagnosticPanel.js"

// Fictional state only. No OS network configuration, credentials or requests.
let connected = null
export function renderApp(app) {
  return panel(app, "Wireless Zero Configuration-ish", `Choose from ${WIFI_NETWORKS.length} fictional SSIDs. Windows will pretend to connect; your real network will not change.`, (root, { interval, signal }) => {
    const status = node(root, "p")
    const tools = node(root, "div"); tools.className = "w93diag-tools"
    const list = node(root, "div"); list.className = "w93diag-scroll"
    list.setAttribute("role", "group"); list.setAttribute("aria-label", "Fictional wireless networks")
    let results = [], selected = null
    function refreshStatus() {
      status.textContent = `Actual browser: ${navigator.onLine ? "online" : "offline"}. Simulated connection: ${connected?.name ?? "disconnected"}.`
      connect.disabled = !selected || selected.name === connected?.name
      disconnect.disabled = !connected
    }
    function display() {
      list.replaceChildren()
      for (const net of results) {
        const label = node(list, "label"); label.style.cssText = "display:flex;align-items:center;gap:8px;padding:7px;border-bottom:1px solid #8885"
        const radio = node(label, "input"); radio.type = "radio"; radio.name = "w93-simulated-network"; radio.checked = selected?.name === net.name
        radio.addEventListener("change", () => { selected = net; refreshStatus() })
        const bars = node(label, "span", "▂▄▆█".slice(0, net.strength)); bars.style.color = "#26843c"
        node(label, "span", `${net.name} — ${net.secured ? "Secured (fictional)" : "Open (fictional)"}${connected?.name === net.name ? " · Connected" : ""}`)
      }
      refreshStatus()
    }
    function scan() {
      results = scanNetworks()
      if (connected && !results.some(n => n.name === connected.name)) results.unshift(connected)
      selected = results.find(n => n.name === selected?.name) ?? results[0]
      display()
    }
    button(tools, "Refresh network list", scan)
    const connect = button(tools, "Connect", async () => {
      if (!selected || selected.name === connected?.name || signal.aborted) return
      connected = { ...selected }; display()
      void os.achievements?.unlock("system.wifi")?.catch(console.warn)
      void os.achievements?.collect("system.wifiroam", connected.name)?.catch(console.warn)
      try { await os.notify({ source: "Wireless Networks", title: "Connected successfully-ish", message: `Fictional connection to ${connected.name} established. Actual network settings unchanged.`, simulated: true, action: "wifi93" }) } catch (err) { console.warn(err) }
    })
    const disconnect = button(tools, "Disconnect", () => { connected = null; display() })
    scan(); interval(refreshStatus, 2000)
  })
}
