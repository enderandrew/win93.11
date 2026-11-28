/** @param {OffscreenCanvas} canvas */
self.animateLoader = async (canvas) => {
  const response = await fetch("loader.png")
  const image = await createImageBitmap(await response.blob())
  const ctx = canvas.getContext("2d")
  const start = performance.now()
  let previous = -1
  function render(now) {
    const frame = Math.floor((now - start) / 100) % 18
    if (frame !== previous) {
      ctx.clearRect(0, 0, 126, 15)
      ctx.drawImage(image, 0, frame * 15, 126, 15, 0, 0, 126, 15)
      previous = frame
    }
    requestAnimationFrame(render)
  }
  requestAnimationFrame(render)
}
