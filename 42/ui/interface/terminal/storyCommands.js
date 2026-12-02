// Incident 0042: HAL answers "open the pod bay doors" in the Terminal.
// (uptime, last, who and dmesg are ordinary Terminal commands in
// /c/programs/system/Terminal/; they read the same case file.)
import { findProtocol } from "../../../api/os/protocol42.js"

export const POD_BAY = /^(?:hal[, ]+)?(?:please )?open the pod ?bay doors?(?:[, ]+hal)?[.!]*$/

export function podBayReply() {
  let story = {}
  try {
    const protocol = findProtocol()
    story = protocol?.snapshot() ?? {}
    protocol?.unlock?.("protocol42.podbay")
  } catch {}
  if (story.completedAt) return "I'm sorry, operator. I'm afraid I still can't do that. The door controller application does not exist, but I have added it to the wishlist."
  return "I'm sorry, operator. I'm afraid I can't do that. The door control application does not exist. I have filed a request with the night shift."
}
