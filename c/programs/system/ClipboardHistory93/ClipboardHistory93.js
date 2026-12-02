import { os } from "/42/api/os.js"
import { clipboardPanel } from "/42/ui/desktop/shell/discoveryTools.js"
export function renderApp(app) { return clipboardPanel(app,os) }
