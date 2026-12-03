// Strict bearer invitation routing; Chess960 and explicit exec retain priority.
export async function routePaintInvite({ params, exec, safeMode, chessInvite, os, waitForBoot, consume }) {
  const token = params.get("paint")
  if (!token) return false
  // Consume even suppressed/invalid invitations so a later reboot cannot launch
  // them unexpectedly or leave the credential in the address bar.
  consume()
  if (exec || safeMode || chessInvite) return false
  if (token.length !== 34 || !/^p_[0-9a-f]{32}$/.test(token)) {
    console.warn("Invalid Paint invitation")
    return false
  }
  await waitForBoot()
  try {
    await os.exec(`jspaint --join=${token}`)
    return true
  } catch {
    os.toast({ label: "Paint", message: "Could not open the Paint invitation." })
    return false
  }
}
