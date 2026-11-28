importScripts("loader.js")

self.onmessage = async (event) => {
  const cnv = event.data.canvas
  self.onmessage = null
  self.animateLoader(event.data.loader)
  const ctx = cnv.getContext("2d")
  const fx = [
    { value: 0, amp: 10, inc: 0.01, offset: 0 },
    { value: 0, amp: 10, inc: 0, offset: 0 },
  ]
  const source =
    "data:image/png;base64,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"
  const img = await createImageBitmap(await (await fetch(source)).blob())
  function siny(posx, posy, step) {
    const oldvalue = []
    let i
    let j
    const l = fx.length
    const w = img.width
    let prov = 0
    for (j = 0; j < l; j++) oldvalue[j] = fx[j].value
    for (i = 0; i < w; i++) {
      prov = 0
      for (j = 0; j < l; j++) prov += Math.sin(fx[j].value) * fx[j].amp
      ctx.translate(i + posx, prov + posy)
      ctx.drawImage(img, i, 0, 1, img.height, 0, 0, 1, img.height)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      for (j = 0; j < l; j++) fx[j].value += fx[j].inc
    }
    for (j = 0; j < l; j++) fx[j].value = oldvalue[j] + fx[j].offset * step
  }
  let previous
  function go(now) {
    const step = previous === undefined ? 1 : (now - previous) / (1000 / 60)
    previous = now
    if (fx[1].inc < 1) fx[1].inc = Math.min(1, fx[1].inc + 0.001 * step)
    if (fx[0].amp < 10) {
      fx[0].amp += 0.1
      fx[1].amp += 0.1
    }
    if (fx[0].offset > -0.05) {
      fx[0].offset -= 0.01
      fx[1].offset += 0.01
    }
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, cnv.width, cnv.height)
    siny(0, 20, step)
    requestAnimationFrame(go)
  }
  requestAnimationFrame(go)
}
