import { os } from "/42/api/os.js"
import { helpPanel } from "/42/ui/desktop/shell/discoveryTools.js"
export function renderApp(app) { return helpPanel(app,os,true) }
