import { sleep } from "../42/lib/timing/sleep.js"

export async function splash(log, logError, signal) {
  const env = await import("../42/api/env.js")
    .then((m) => m.env)
    .catch((error) => {
      logError(error)
      return undefined
    })

  // Windows 93.11's BIOS screen (bios/post.js), with the real hardware in it
  const { post } = await import("./post.js")
  if (signal?.aborted) return
  await post(env, logError, signal)

  if (signal?.aborted) return
  await sleep(800 + 1200 * Math.random())

  if (signal?.aborted) return
  const iframeEl = document.createElement("iframe")
  iframeEl.id = "splash-screen"
  // iframeEl.src = "/c/users/windows93/interface/splashs/v2.html"
  // iframeEl.src = "/c/users/windows93/interface/splashs/v3.html"
  // iframeEl.src = "/c/users/windows93/interface/splashs/v3.voxel.48.html"
  iframeEl.src = "/c/users/windows93/interface/splashs/v3.voxel.html"
  iframeEl.style.cssText = /* style */ `
    position: fixed;
    opacity: 0;
    inset: 0;
    width: 100%;
    height: 100%;
    border: none;
    pointer-events: none;
    z-index: 120000;`
  // Keep splash removal inside the same isolated boot container.
  const containerEl = document.querySelector("#boot-container") ?? document.body
  const loaded = new Promise((resolve) => {
    function done() {
      iframeEl.onload = iframeEl.onerror = null
      signal?.removeEventListener("abort", done)
      resolve()
    }
    iframeEl.onload = iframeEl.onerror = done
    signal?.addEventListener("abort", done, { once: true })
  })
  containerEl.append(iframeEl)
  await loaded
  if (signal?.aborted) { iframeEl.remove(); return }
  iframeEl.style.removeProperty("opacity")

  await sleep(3000)
  // await new Promise(() => {})

  return iframeEl
}
