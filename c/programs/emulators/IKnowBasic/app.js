import run from "./js/index.js"
import toggleFullscreen from "/c/sys/fabric/browser/toggleFullscreen.js"

$app.on("decode", async ($file) => {
  run(await $file.text)
})

const frame = document.querySelector("#frame")
frame.addEventListener("dblclick", () => toggleFullscreen(frame))
