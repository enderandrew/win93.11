// Public, spoiler-free destinations. These are UI routes, not shell commands.
export const SETTINGS_LINKS = Object.freeze({
  gadgets: ['Desktop Gadgets','appearance','Choose desktop widgets.'],
  accessibility: ['Accessibility Options','appearance','Text, icons, contrast, motion and clipboard preferences.'],
  startup: ['Startup Programs','taskschd93','Choose applications to open at startup.'],
  session: ['Session Restoration','restore93','Save or reopen your desktop session.'],
  layouts: ['Desktop Profiles','appearance','Save and restore named desktop layouts.'],
  desktops: ['Virtual Desktops','explorer','Name your virtual desktops.'],
  wallpaper: ['Wallpaper','appearance','Wallpaper slideshow and per-desktop pictures.'],
  themes: ['Theme Packages','appearance','Import or export installed theme presets.'],
  display: ['Display Properties','fx','CRT, visual effects quality and shutdown animations.'],
  taskbar: ['Taskbar and Start Menu','controlpanel93','Grouping, taskbar position and pins.'],
  windows: ['Window Management','taskmgr','Task View, snap layouts and window controls.'],
})
export function markSettingsSection(el, key) { el.dataset.w93Settings = key; return el }
export async function openSettings(os, key) {
  if (!Object.hasOwn(SETTINGS_LINKS,key)) throw new Error('Unknown settings page')
  const app = await os.apps.launch('controlpanel93', { settingsPage:key })
  await app.ready
  app.dialogEl?.activate?.()
  const root = app.dialogEl?.querySelector('.w93cp')
  if (!root?.openSettingsPage) throw new Error('Control Panel settings are unavailable')
  root.openSettingsPage(key)
  return app
}
export function settingsItem(os,key) {
  const [label,icon] = SETTINGS_LINKS[key]
  return {label:label+'…',picto:os.apps.getAppIcon(icon,'16x16'),action:()=>openSettings(os,key).catch(e=>os.alert(e))}
}
export function desktopFeatureItems(os) {
  return [settingsItem(os,'layouts'),settingsItem(os,'desktops'),settingsItem(os,'wallpaper'),settingsItem(os,'windows'),settingsItem(os,'accessibility')]
}

export async function openCapture(os,id) {
  const app=await os.apps.launch('snapshot93',{captureWindowId:id})
  await app.ready;app.dialogEl?.activate?.()
  app.dialogEl?.querySelector('.w93-screenshot-panel')?.selectCaptureWindow?.(id)
  return app
}
export function discoveryShortcut(e) {
  if(e.type!=='keydown'||e.repeat||e.ctrlKey||e.altKey||e.shiftKey||e.getModifierState?.('AltGraph'))return undefined
  if(e.code==='PrintScreen'&&!e.metaKey)return 'snapshot93'
  if(e.code==='KeyV'&&e.metaKey)return 'clipboard93'
}
export async function initDiscoveryShortcuts(os){
  const {shortcutTests}=await import('./frameKeys.js');shortcutTests.push(e=>!!discoveryShortcut(e))
  document.addEventListener('keydown',e=>{const id=discoveryShortcut(e);if(!id||document.querySelector('.ui-screensaver,.w93-session-lock[open]')||!os.apps.getManifest(id))return;e.preventDefault();void os.apps.launch(id).catch(console.warn)})
}

export async function openKeyboardHelp(os){
  const app=await os.apps.launch('help93',{helpQuery:'Keyboard shortcuts'});await app.ready;app.dialogEl?.activate?.();app.dialogEl?.querySelector('.w93diag')?.selectHelpTopic?.('Keyboard shortcuts');return app
}
