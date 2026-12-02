import { os } from "/42/api/os.js"
import { screenshotPanel } from "/42/ui/desktop/shell/discoveryTools.js"
export function renderApp(app) { return screenshotPanel(app,os) }
