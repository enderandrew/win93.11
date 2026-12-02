// Themed replacement for window.confirm(): non-blocking, styled like every
// other Windows 93.11 dialog, and not silently skipped in embedded frames.
// Falls back to the native prompt only if the dialog module cannot load.
export async function askConfirm(message, options = {}) {
  try {
    const { confirm } = await import("../../layout/dialog.js")
    return await confirm(message, { label: options.label ?? "Windows 93.11", ...options })
  } catch (err) {
    console.warn("Themed confirm unavailable", err)
    try { return globalThis.confirm(String(message)) } catch { return false }
  }
}
