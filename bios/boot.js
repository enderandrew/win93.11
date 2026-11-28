import { loadDesktopStyle } from "../42/api/os/loadDesktopStyle.js"

// Cache installation is exclusively managed by release.js / bios.js.
const { bios, desktop } = window.sys42
const biosEl = bios.el

desktop.removeBoot ??= () => {
  document.querySelector("output#boot")?.remove()
  document.querySelector("#bootStyles")?.remove()
  document.querySelector("#bios93Styles")?.remove()
}

function log(...args) {
  biosEl.append(...args)
  biosEl.scrollTop = biosEl.scrollHeight
}

function logError(error) {
  console.warn("Optional BIOS splash failed", error)
}

export async function boot(options) {
  bios.traceHeader()
  // Start the stylesheet waterfall without blocking module loading.
  loadDesktopStyle()
  const controller = new AbortController()
  const timeout = options?.splash === false ? undefined : setTimeout(() => controller.abort(), 12000)
  const splash = options?.splash === false ? Promise.resolve() :
    import("./splash.js")
      .then((m) => controller.signal.aborted ? undefined : m.splash(log, logError, controller.signal))
      .catch(logError)
  // Do not let an optional splash prevent the desktop from appearing.
  const completed = Promise.race([
    splash,
    new Promise(resolve => controller.signal.addEventListener("abort", () => resolve(), { once: true })),
  ])
  desktop.loaded = async () => {
    try {
      await completed
      await desktop.removeBoot()
    } finally {
      clearTimeout(timeout)
      controller.abort()
      document.querySelector("#splash-screen")?.remove()
    }
  }
  try {
    await import("../desktop.js")
  } catch (error) {
    clearTimeout(timeout)
    controller.abort()
    document.querySelector("#splash-screen")?.remove()
    throw error
  }
}
