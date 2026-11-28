function wrapBodyFooter(dialog) {
  if (dialog.classList.contains("clear")) return

  const clip = dialog.querySelector(":scope > .ui-dialog__clip")
  const body = clip?.querySelector(":scope > .ui-dialog__body")
  if (!body) return
  if (body.parentElement.classList.contains("vista-card")) return

  const footer = clip.querySelector(":scope > .ui-dialog__footer")
  const card = document.createElement("div")
  card.className = "vista-card"

  const beforeContent = []
  for (let el = body.previousElementSibling; el; el = el.previousElementSibling) {
    if (el.classList.contains("ui-dialog__header")) break
    beforeContent.unshift(el)
  }

  body.before(card)
  card.append(...beforeContent, body)

  if (footer && !footer.classList.contains("ui-explorer__footer")) {
    card.append(footer)
  }
}

function scan() {
  document.querySelectorAll("ui-dialog").forEach(wrapBodyFooter)
}

let observer
let scheduled = false
function scheduleScan() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => {
    scheduled = false
    scan()
  })
}

function watchDialogs() {
  scan()
  if (observer) return
  observer = new MutationObserver(scheduleScan)
  observer.observe(document.body, { childList: true, subtree: true })
}

export function refreshTheme() {
  watchDialogs()
}
