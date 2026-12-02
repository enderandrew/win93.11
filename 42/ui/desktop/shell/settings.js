// Settings shared by the shell extras (trails, parody notifications,
// activation, recent documents). Saved in ~/config/shell.json5.

import { keep } from "../../../api/keep.js"

const DEFAULTS = {
  trails: false, // frozen-window trails while dragging
  nags: true, // Windows Update, low disk space, cleanup wizard, watermark
  activated: false,
  explorerFavorites: [],
  recent: [], // recently opened documents, newest first
}

let promise

/** @returns {Promise<typeof DEFAULTS>} */
export function getShellSettings() {
  promise ??= keep("~/config/shell.json5", { ...DEFAULTS })
    .catch(() => ({ ...DEFAULTS })) // no storage: settings last the session
    .then((state) => {
      for (const [key, val] of Object.entries(DEFAULTS)) {
        if (state[key] === undefined) state[key] = val
      }
      if (!Array.isArray(state.recent)) state.recent = []
      return state
    })
  return promise
}

let osPromise
/** The os object, imported late: the shell loads while os.js is still starting. */
export function getOs() {
  osPromise ??= import("../../../api/os.js").then((m) => m.os)
  return osPromise
}
