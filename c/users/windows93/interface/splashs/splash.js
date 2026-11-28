const canvasEl = document.querySelector("canvas")
const { worker: source, variant, image } = canvasEl.dataset
const worker = new Worker(new URL(source, document.baseURI))

function size() {
  const scale = Math.min(devicePixelRatio, 2)
  return {
    width: Math.max(1, Math.round(innerWidth * scale)),
    height: Math.max(1, Math.round(innerHeight * scale)),
  }
}

if (variant) Object.assign(canvasEl, size())
const canvas = canvasEl.transferControlToOffscreen()
const loaderEl = document.querySelector("#loader")
const loader = loaderEl?.transferControlToOffscreen()
worker.postMessage(
  { canvas, variant, image, loader },
  loader ? [canvas, loader] : [canvas],
)
if (variant) {
  addEventListener("resize", () => worker.postMessage(size()))
}
addEventListener("pagehide", (event) => {
  if (!event.persisted) worker.terminate()
})
