export const GADGETS = ['clock','calendar','performance','notes','updates','launcher','fortune','aquarium']
export function discoveryPrefs(raw={}){
  raw=raw&&typeof raw==='object'?raw:{}
  return {gadgets:[...new Set(Array.isArray(raw.gadgets)?raw.gadgets.filter(x=>GADGETS.includes(x)):[])],largeText:raw.largeText===true,largeIcons:raw.largeIcons===true,contrast:raw.contrast===true,reducedMotion:raw.reducedMotion===true,clipboard:raw.clipboard===true,notes:typeof raw.notes==='string'?raw.notes.slice(0,4000):''}
}
export const HELP = [
 ['Keyboard shortcuts','Desktop and windows','Alt+` switches windows; Ctrl+Alt+T Task View; Ctrl+Alt+L virtual lock; Ctrl+Alt+R Run; Ctrl+Alt+Arrow snap; Ctrl+Alt+1–4 virtual desktops; Ctrl+Shift+Esc Task Manager. Browser shortcuts may take precedence.',''],
 ['Keyboard shortcuts','Explorer and capture','Ctrl+T new tab, Ctrl+W close tab, Alt+Enter Properties, Ctrl+Z undo file operation. Print Screen opens Screenshot Utility where the browser passes the key through; Win+V opens Clipboard History.','snapshot93'],
 ['Taskbar and Start','Pin applications','Right-click an app title bar, taskbar button or shortcut and choose Pin to taskbar. The icon appears in Quick Launch next to Start. Start menu pins are separate. Unlock the taskbar to reorder pins.','controlpanel93'],
 ['Windows','Task View and snap layouts','Ctrl+Alt+T opens Task View. Hover over Maximize to choose a snap layout. Right-click a title bar for Always on Top or WindowShade.',''],
 ['Files','Explorer tabs and search','Ctrl+T opens a folder tab. Use breadcrumbs, Quick Access, indexed search, Preview and Bulk rename in Explorer.','explorer'],
 ['Recovery','System Restore and Coward Mode','Create a restore point before editing configuration. Safe Mode suppresses optional extensions. Restore points do not back up documents.','restore93'],
 ['Personalization','Appearance and CRT','Change themes, wallpapers, colors, cursors and sounds. The Display tab enables CRT mode.','appearance'],
 ['Sessions','Startup, sessions and lock','Control Panel Settings manages startup apps, saved sessions and layouts. Ctrl+Alt+L locks the virtual workstation; it is not a security boundary.','controlpanel93'],
 ['Diagnostics','What went wrong?','Event Viewer records operational incidents. Performance Monitor reports browser diagnostics; Crash Reporting simulates recoverable failures.','eventvwr'],
 ['Notifications','Action Center','Read and dismiss notifications, mute sources or enable Do Not Disturb.','actioncenter'],
 ['Discover','Editions and achievements','Explore alternate-history Windows editions and collect achievements. Assistant tips reveal additional features.','editions93'],
 ['Accessibility','Gadgets and access','Right-click the desktop > Desktop Gadgets, or open the Desktop Gadgets icon in Control Panel. Control Panel Settings also provides larger shell text/icons, high contrast and reduced shell motion. Clipboard history is opt-in and session-only.','controlpanel93'],
 ['Screenshots','Window snapshot','Use the Screenshot utility to capture a supported window as a PNG thumbnail. Cross-origin content and some canvases cannot be captured.','snapshot93'],
 ['Networking','CrimeWire','CrimeWire is a fictional file-sharing simulation. Its session-only desktop effects stop on reboot or Disconnect & disinfect; no real files are downloaded.','crimewire'],
 ['Networking','Wireless networks','Wireless networks are fictional. The connection utility separately reports real browser online status.','wifi93'],
]
export function searchHelp(q){const terms=String(q??'').toLowerCase().trim().split(/\s+/).filter(Boolean);return HELP.filter(r=>terms.every(t=>r.slice(0,3).join(' ').toLowerCase().includes(t)))}
