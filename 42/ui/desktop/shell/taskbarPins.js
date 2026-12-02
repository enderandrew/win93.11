// Pin installed applications into the existing per-profile Quick Launch folder.
// No second registry, executable arguments, or browser-global preferences.
import { getOs } from './settings.js'
import { getDesktopRealm } from '../../../api/env/realm/getDesktopRealm.js'

const safeCommand = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/
export function registeredCommand(os, command) {
  if (typeof command !== 'string' || !safeCommand.test(command)) return undefined
  const manifest = os.apps.getManifest(command)
  return manifest?.command === command ? manifest : undefined
}
// Native Explorer dialogs can be opened without an App instance. Resolve only
// registered commands, never a title or arbitrary command line.
export function windowPinCommand(os, dialog) {
  const attached = dialog?.app
  const launched = attached ? undefined : [...(os.apps.launched?.values() ?? [])].find(app => app.dialogEl === dialog)
  const command = attached?.manifest?.command ?? attached?.command ?? launched?.manifest?.command ?? launched?.command
  if (registeredCommand(os, command)) return command
  if (dialog?.classList?.contains('app__explorer') && dialog.querySelector?.('ui-explorer')?.isPicker === false && registeredCommand(os, 'explorer')) return 'explorer'
}
export function quickLaunchDir(os) { return `${os.env.HOME.replace(/\/$/, '')}/quicklaunch/` }

// Exact, argument-free shortcuts only. Never interpret arbitrary Exec text.
export async function matchingShortcuts(os, command) {
  if (!registeredCommand(os, command)) return []
  const dir = quickLaunchDir(os)
  if (!os.fileIndex.isDir(dir)) return []
  const matches = []
  for (const path of os.fileIndex.readDir(dir, {absolute:true})) {
    if (!path.startsWith(dir) || !/^[^/]+\.desktop$/i.test(path.slice(dir.length)) || path.slice(dir.length).startsWith('.')) continue
    const entry = await readShortcut(os, path)
    if (entry?.Exec === command && !entry.URL && entry.Type !== 'Link') matches.push(path)
  }
  return matches
}
async function readShortcut(os, path) {
  if (!os.fileIndex.isFile(path) || os.fileIndex.isLink(path)) return undefined
  // Use the native icon resolver (which uses decodeDesktopEntry). Its command
  // is the raw Exec string, not parsed shell code.
  try {
    const info = await os.icons.getIconFromPath(path, '16x16')
    return info && {Exec:info.command, URL:info.url, Type:info.link ? 'Link' : undefined}
  } catch { return undefined }
}
const key = Symbol.for('windows93.11.taskbarPins.queue')
function enqueue(fn) {
  const realm = getDesktopRealm()
  const run = (realm[key] ?? Promise.resolve()).then(fn)
  realm[key] = run.catch(() => {})
  return run
}
export function initializeQuickLaunch(os, defaults) {
  return enqueue(async () => {
    const dir = quickLaunchDir(os)
    if (os.fileIndex.isDir(dir)) return
    if (os.fileIndex.has(dir)) throw new Error("Quick Launch path is not a directory.")
    await os.fs.writeDir(dir)
    for (const [name, text] of Object.entries(defaults)) {
      if (!os.fileIndex.has(dir + name)) await os.fs.writeText(dir + name, text)
    }
  })
}
export function togglePin(os, command, pinned) {
  return enqueue(async () => {
    const manifest = registeredCommand(os, command)
    if (!manifest) throw new Error('Application is not registered or cannot be pinned.')
    const dir = quickLaunchDir(os)
    const matches = await matchingShortcuts(os, command)
    if (!pinned) {
      // Remove only matching shortcuts, never the application itself.
      for (const path of matches) {
        const entry = await readShortcut(os, path)
        if (entry?.Exec === command && !entry.URL && entry.Type !== 'Link') await os.fs.delete(path)
      }
      if (matches.length) { try { os.diagnostics?.record({source:"Taskbar",title:"Application unpinned",message:command}) } catch {} }
      return false
    }
    if (matches.length) return true
    if (!os.fileIndex.isDir(dir)) {
      if (os.fileIndex.has(dir)) throw new Error("Quick Launch path is not a directory.")
      await os.fs.writeDir(dir)
    }
    const name = String(manifest.displayName ?? manifest.name ?? command).replace(/[\r\n"\\]/g, ' ')
    let path = `${dir}${command}.desktop`
    for (let n = 2; os.fileIndex.has(path); n++) {
      if (n > 1000) throw new Error('No available shortcut filename.')
      path = `${dir}${command} (${n}).desktop`
    }
    await os.fs.writeText(path, `[Desktop Entry]\nName="${name}"\nExec="${command}"\n`)
    try { os.diagnostics?.record({source:'Taskbar',title:'Application pinned',message:command}) } catch {}
    try { Promise.resolve(os.achievements?.unlock('system.taskbarPin')).catch(()=>{}) } catch {}
    return true
  })
}
export async function pinMenuItem(command, suppliedOs) {
  const os = suppliedOs ?? getDesktopRealm().os ?? await getOs()
  await os.apps.ready
  if (!registeredCommand(os, command)) return undefined
  const pinned = (await matchingShortcuts(os, command)).length > 0
  return {
    label: pinned ? 'Unpin from taskbar' : 'Pin to taskbar',
    action: async () => {
      try {
        await togglePin(os, command, !pinned)
        if (!pinned) {
          const bar = getDesktopRealm().document?.querySelector('#quickLaunch')
          if (bar) bar.style.display = ''
          const {updateTaskbar, cleanPins} = await import('./taskbarPreferences.js')
          const {getShellSettings} = await import('./settings.js')
          const state = await getShellSettings()
          // Newly pinned apps should be visible, not buried in overflow.
          state.taskbarOrder = cleanPins([command, ...cleanPins(state.taskbarOrder)])
          await updateTaskbar({quickLaunch:true})
        }
        const realm = getDesktopRealm()
        if (realm.dispatchEvent && realm.Event) realm.dispatchEvent(new realm.Event('ui:taskbar.preferences'))
      } catch (err) { os.alert?.(String(err?.message ?? err), {label:'Taskbar',icon:'error'}) }
    },
  }
}
export async function showPinMenu(e, opener, command) {
  const item = await pinMenuItem(command)
  if (!item) return
  const {menu} = await import('../../layout/menu.js')
  return menu([item], {of:e, opener})
}
