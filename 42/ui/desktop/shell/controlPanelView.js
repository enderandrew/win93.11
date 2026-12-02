// Explorer-inspired Control Panel. Use the live app registry and theme tokens,
// not copies of app icons, hard-coded Windows colors or a second settings store.
import { node, button } from './diagnosticPanel.js'

export function controlPanelView(root, os, groups, localItems = {}) {
  root.classList.add('w93cp')
  const nav = node(root, 'div'); nav.className = 'w93cp-toolbar'
  const main = node(root, 'div'); main.className = 'w93cp-main'
  const sidebar = node(main, 'aside'); sidebar.className = 'w93cp-sidebar'
  const icon = node(sidebar, 'img'); icon.alt = ''; icon.width = icon.height = 32
  icon.src = os.apps.getAppIcon('controlpanel93', '32x32')
  icon.addEventListener('error', () => { icon.hidden = true })
  const title = node(sidebar, 'h2', 'Control Panel')
  const detail = node(sidebar, 'p', 'Use the settings in Control Panel to personalize your computer. Select an icon to see its description.')
  const open = button(nav, 'Open', () => selected?.launch()); open.disabled = true
  open.setAttribute('aria-label', 'Open selected item')
  const area = node(main, 'div'); area.className = 'w93cp-area'
  const grid = node(area, 'div'); grid.className = 'w93cp-grid'; grid.setAttribute('aria-label', 'Control Panel items')
  const settings = node(main, 'div'); settings.className = 'w93cp-settings'; settings.hidden = true
  const footer = node(root, 'div'); footer.className = 'w93cp-footer'; footer.setAttribute('role','status')
  const count = node(footer, 'span'); const location = node(footer, 'span', 'My Computer · Control Panel')
  let selected, mode = 'large', category = 'all', search = '', page = 'icons'
  const items = [], rendered = []
  const prefsKey = 'w93.controlPanel.view'
  try { const saved = localStorage.getItem(prefsKey); if (saved === 'small' || saved === 'large') mode = saved } catch {}
  const launch = action => { try { Promise.resolve(action()).catch(error => os.alert(error)) } catch(error) { os.alert(error) } }
  for (const [group, entries] of groups) for (const [command, label] of entries) {
    const local = localItems[command]
    if (local) {
      items.push({group,command,label,description:local.description,iconCommand:local.iconCommand,launch:()=>{showPage('settings');local.open(settings)}})
      continue
    }
    const manifest = command === '__saver' ? null : os.apps.getManifest(command)
    if (command === '__saver' ? !os.shell?.screensaver?.settings : !manifest) continue
    const iconCommand = command === '__saver' ? 'appearance' : command
    items.push({group, command, label, description: manifest?.description || (command === '__saver' ? 'Choose a screensaver and configure its idle behavior.' : label), iconCommand,
      launch: () => launch(() => command === '__saver' ? os.shell.screensaver.settings() : os.exec(command))})
  }
  items.sort((a,b) => a.label.localeCompare(b.label))
  function selectItem(item) {
    selected = item
    title.textContent = item?.label || 'Control Panel'
    detail.textContent = item?.description || 'Use the settings in Control Panel to personalize your computer. Select an icon to see its description.'
    icon.hidden = false
    icon.src = os.apps.getAppIcon(item?.iconCommand || 'controlpanel93', '32x32')
    open.disabled = !item
    for (const [entry, el] of rendered) el.setAttribute('aria-pressed', String(entry === item))
  }
  function redraw() {
    grid.replaceChildren(); rendered.length = 0
    grid.className = `w93cp-grid w93cp-${mode}`
    const matches = items.filter(item => (category === 'all' || item.group === category) && `${item.label} ${item.description}`.toLowerCase().includes(search))
    for (const item of matches) {
      const tile = button(grid, '', () => selectItem(item)); tile.className = 'w93cp-item'; tile.title = item.description
      const img = node(tile, 'img'); img.alt = ''; img.draggable = false; img.width = img.height = mode === 'small' ? 16 : 32
      img.src = os.apps.getAppIcon(item.iconCommand, mode === 'small' ? '16x16' : '32x32')
      img.addEventListener('error', () => { img.hidden = true }, {once:true})
      node(tile, 'span', item.label)
      tile.addEventListener('dblclick', () => item.launch())
      tile.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); item.launch() } })
      rendered.push([item,tile])
    }
    if (!matches.length) node(grid, 'p', 'No matching Control Panel items.')
    selectItem(matches.includes(selected) ? selected : undefined)
    count.textContent = `${matches.length} object(s)`
  }
  function showPage(next) {
    if(next==='icons')pendingSection=undefined
    page = next
    main.classList.toggle('w93cp-show-settings', page === 'settings')
    area.hidden = sidebar.hidden = page === 'settings'; settings.hidden = page !== 'settings'
    iconsButton.setAttribute('aria-pressed', String(page === 'icons')); settingsButton.setAttribute('aria-pressed', String(page === 'settings'))
    for (const el of [large,small,filter,find]) el.disabled = page === 'settings'
    open.disabled = page === 'settings' || !selected
    location.textContent = page === 'settings' ? 'Control Panel · Settings' : 'My Computer · Control Panel'
    if (page === 'icons') redraw(); else count.textContent = 'Desktop preferences'
  }
  const iconsButton = button(nav,'Control Panel', () => showPage('icons'))
  const settingsButton = button(nav,'Settings', () => showPage('settings'))
  nav.append(open)
  const setMode = next => { mode = next; try { localStorage.setItem(prefsKey, mode) } catch {}; large.setAttribute('aria-pressed', String(mode === 'large')); small.setAttribute('aria-pressed', String(mode === 'small')); redraw() }
  const large = button(nav,'Large icons', () => setMode('large'))
  const small = button(nav,'Small icons', () => setMode('small'))
  const filter = node(nav,'select'); filter.setAttribute('aria-label','Filter by category')
  node(filter,'option','All categories').value = 'all'
  for (const [group] of groups) node(filter,'option',group).value = group
  filter.value = 'all'; filter.addEventListener('change', () => {category = filter.value; redraw()})
  const find = node(nav,'input'); find.type = 'search'; find.placeholder = 'Find an applet'; find.setAttribute('aria-label','Find an applet')
  find.addEventListener('input', () => { search = find.value.trim().toLowerCase(); redraw() })
  // The settings DOM is constructed once and remains mounted, so live controls
  // and their existing abort-bound listeners are preserved across view changes.
  large.setAttribute('aria-pressed', String(mode === 'large')); small.setAttribute('aria-pressed', String(mode === 'small'))
  // Route requests can arrive while asynchronous settings sections are loading.
  let pendingSection
  const reveal = () => {
    if (!pendingSection) return
    const target = [...settings.querySelectorAll('[data-w93-settings]')].find(el => el.dataset.w93Settings === pendingSection)
    if (target) { pendingSection = undefined; target.scrollIntoView({block:'start'});target.setAttribute('tabindex','-1');target.focus?.({preventScroll:true}) }
  }
  root.openSettingsPage = key => { showPage('settings'); pendingSection = key; reveal() }
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => { if (!root.isConnected) { observer.disconnect(); return } reveal() })
    observer.observe(settings, {childList:true,subtree:true,attributes:true,attributeFilter:['data-w93-settings']})
    root.closest?.('ui-dialog')?.signal?.addEventListener('abort',()=>observer.disconnect(),{once:true})
  }
  showPage('icons')
  return settings
}
