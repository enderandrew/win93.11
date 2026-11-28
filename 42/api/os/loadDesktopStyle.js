import { loadCSS } from "../load/loadCSS.js"

let loading
export function loadDesktopStyle() {
  // Every caller waits for the same styles, including early boot preloading.
  loading ??= Promise.allSettled([
    loadCSS("/style.css", { ignoreFileSystem: true, cacheBusting: false }),
    loadCSS("/desktop.css", { ignoreFileSystem: true, cacheBusting: false }),
    loadCSS("./c/libs/animate-css/4.1/animate.css", { cacheBusting: false }),
  ])
  return loading
}
