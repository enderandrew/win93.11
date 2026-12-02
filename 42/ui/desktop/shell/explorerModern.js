import { breadcrumbs, searchIndex, planRename, executeRename } from './explorerTools.js'
import { getShellSettings } from './settings.js'
import { progress } from './progress.js'
import { listOperations } from './fileOperations.js'

const textTypes = /\.(txt|md|json5?|ini|csv|log|css|js|html?|xml|yaml|yml)$/i
const imageTypes = /\.(png|jpe?g|gif|webp|bmp|avif)$/i
const limit = 1024 * 1024
export async function attachExplorerTools(explorer, { os, fs, index, confirm, prompt }) {
  if (explorer.isPicker || explorer.querySelector('.explorer-modern')) return
  const doc = explorer.ownerDocument
  const settings = await getShellSettings()
  if (!explorer.isConnected) return
  const el = (tag, text, parent) => { const n = doc.createElement(tag); if (text !== undefined) n.textContent = text; parent?.append(n); return n }
  const button = (parent, text, action) => { const b = el('button', text, parent); b.type = 'button'; b.addEventListener('click', () => Promise.resolve().then(action).catch(e => { status.textContent = String(e?.message ?? e) })); return b }
  const bar = el('div'); bar.className = 'explorer-modern'; explorer.prepend(bar)
  const tabsEl = el('div', undefined, bar); tabsEl.className = 'explorer-modern-tabs'
  const crumbs = el('div'); crumbs.className = 'explorer-modern-breadcrumbs'; crumbs.hidden = true
  const tabActions = el('div', undefined, bar); tabActions.className = 'explorer-modern-actions';
  const toolbar = el('div', undefined, bar); toolbar.className = 'explorer-modern-actions'
  const status = el('div', ''); status.setAttribute('role', 'status'); status.className = 'explorer-modern-status'; status.setAttribute('aria-live', 'polite')
  const panel = el('div'); panel.className = 'explorer-modern-panel'; panel.hidden = true; explorer.append(panel, status)
  const icons = { 'Quick Access': 'M8 1l2 5 5 .4-4 3 1.5 5L8 11l-4.5 3.4L5 9.4 1 6.4 6 6z', 'Find': 'M7 1a5 5 0 1 0 0 10 5 5 0 0 0 0-10 M11 11l4 4', 'Preview': 'M1 3h14v10H1z M9 3v10', 'Bulk rename': 'M2 2h8v12H2z M5 6h3 M9 12l5-5 1 1-5 5z', 'Operations': 'M2 3h12 M2 8h12 M2 13h12 M4 2v2 M8 7v2 M12 12v2', 'Close pane': 'M3 3l10 10 M13 3L3 13', 'Parent folders': 'M2 2v12 M2 5h5 M2 10h9 M9 8l2 2-2 2' }; const iconButton = (label, action) => { const b = button(toolbar, '', action); b.className = 'explorer-modern-icon'; b.title = label; b.setAttribute('aria-label', label); const svg = doc.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox','0 0 16 16'); svg.setAttribute('aria-hidden','true'); const path = doc.createElementNS(svg.namespaceURI,'path'); path.setAttribute('d',icons[label]); path.setAttribute('stroke','currentColor'); path.setAttribute('fill','none'); path.setAttribute('stroke-width','1.5'); path.setAttribute('stroke-linejoin','round'); svg.append(path); b.append(svg); return b };
  const tabs = [{ path: explorer.value }]; let active = 0, search, previewReader, previewURL, generation = 0, busy = false, preview = false, operationsTimer, closePaneButton
  const report = (title, message = '', level = 'info') => { try { os.diagnostics?.record({ source: 'Explorer', title, message, level }) } catch {} }
  const unlock = id => { try { Promise.resolve(os.achievements?.unlock(id)).catch(() => {}) } catch {} }
  const clearPanel = () => {
    generation++; search?.abort(); search = undefined
    clearInterval(operationsTimer); operationsTimer = undefined
    if (previewReader) { previewReader.cancel().catch(() => {}); previewReader = undefined }
    if (previewURL) { URL.revokeObjectURL(previewURL); previewURL = undefined }
    panel.replaceChildren(); panel.hidden = true; if (closePaneButton) closePaneButton.hidden = true; status.textContent = ''
  }
  const renderTabs = () => {
    tabsEl.replaceChildren(); tabActions.replaceChildren()
    tabs.forEach((tab, i) => {
      const b = button(tabsEl, tab.path.split('/').filter(Boolean).at(-1) || '/', () => { if (i !== active) { preview = false; clearPanel(); active = i; explorer.go(tab.path); refresh(true) } }); b.title = tab.path; b.setAttribute('aria-pressed', String(i === active))
    })
    const current = tabsEl.children[active]; if (current) { const left = current.offsetLeft - tabsEl.offsetLeft, right = left + current.offsetWidth; if (left < tabsEl.scrollLeft) tabsEl.scrollLeft = left; else if (right > tabsEl.scrollLeft + tabsEl.clientWidth) tabsEl.scrollLeft = right - tabsEl.clientWidth }
    const add = button(tabActions, '+', newTab); add.title = 'New tab (Ctrl+T)'; add.setAttribute('aria-label', add.title); add.className = 'explorer-modern-tab-action'
    const close = button(tabActions, '×', closeTab); close.disabled = tabs.length === 1; close.title = 'Close tab (Ctrl+W)'; close.setAttribute('aria-label', close.title); close.className = 'explorer-modern-tab-action'
  }
  let lastPath
  function refresh(force = false) {
    if (force !== true && lastPath === explorer.value) return
    lastPath = explorer.value
    if (tabs[active].path !== explorer.value) { tabs[active].path = explorer.value; clearPanel(); if (preview) updatePreview() }
    renderTabs(); if (panel.contains(crumbs)) renderCrumbs()
  }
  function newTab() { if (tabs.length >= 16) return; tabs.push({ path: explorer.value }); active = tabs.length - 1; renderTabs(); unlock('system.explorerTabs') }
  function closeTab() { if (tabs.length < 2) return; preview = false; clearPanel(); tabs.splice(active, 1); active = Math.min(active, tabs.length - 1); explorer.go(tabs[active].path); refresh(true) }
  const show = title => { clearPanel(); panel.hidden = false; if (closePaneButton) closePaneButton.hidden = false; el('strong', title, panel) }; const renderCrumbs = () => { crumbs.replaceChildren(); for (const item of breadcrumbs(explorer.value)) { const b = button(crumbs, item.label, () => { explorer.go(item.path); clearPanel() }); b.title = item.path } }; iconButton('Parent folders', () => { preview = false; show('Parent folders'); crumbs.hidden = false; panel.append(crumbs); renderCrumbs() })
  const link = path => { const b = button(panel, path, () => { if (index.isDir(path)) explorer.go(path); else if (index.isFile(path)) os.apps.open(path) }); b.className = 'explorer-modern-result' }
  iconButton('Quick Access', () => {
    preview = false; show('Quick Access'); const favorites = Array.isArray(settings.explorerFavorites) ? settings.explorerFavorites : []
    button(panel, favorites.includes(explorer.value) ? 'Remove current folder' : 'Pin current folder', () => { settings.explorerFavorites = favorites.includes(explorer.value) ? favorites.filter(p => p !== explorer.value) : [explorer.value, ...favorites].slice(0, 32); clearPanel(); status.textContent = 'Quick Access updated.' })
    el('div', 'Favorite folders', panel); favorites.filter(p => typeof p === 'string' && index.isDir(p)).forEach(link)
    el('div', 'Recent documents', panel); (settings.recent || []).filter(p => index.isFile(p)).forEach(link)
  })
  const input = el('input'); input.type = 'search'; input.placeholder = 'Search this folder'; input.setAttribute('aria-label', 'Search current folder and subfolders')
  async function runSearch() {
    preview = false; show('Search results'); const controller = new AbortController(); search = controller; const token = generation; const base = explorer.value
    button(panel, 'Cancel', () => controller.abort()); status.textContent = 'Searching the file index…'
    try {
      const result = await searchIndex(index.get(base), base, input.value, { signal: controller.signal })
      if (token !== generation || !explorer.isConnected) return
      panel.replaceChildren(); el('strong', `${result.results.length}${result.truncated ? '+' : ''} results`, panel); result.results.forEach(link)
      status.textContent = `${result.scanned} entries inspected`; unlock('system.explorerSearch')
    } catch (e) { if (token === generation) status.textContent = e.name === 'AbortError' ? 'Search cancelled.' : String(e.message) }
  }
  iconButton('Find', () => { preview = false; show('Search this folder'); panel.append(input); button(panel, 'Find', runSearch); input.focus() }); input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); runSearch() } })
  async function updatePreview() {
    if (!preview) return
    show('Preview'); const token = generation; const paths = explorer.folderEl.selection || []; const path = paths.length === 1 ? paths[0] : ''
    const showProperties = async () => {
      const { getPropertiesPreview, showProperties } = await import('./properties.js')
      const previewPath = index.isDir(path) && !path.endsWith('/') ? path + '/' : path
      const info = await getPropertiesPreview(previewPath)
      if (token !== generation || !explorer.isConnected || !info) return
      const header = el('div', undefined, panel); header.className = 'explorer-preview-properties-header'
      if (info.image) { const img = el('img', undefined, header); img.width = img.height = 32; img.alt = ''; img.src = info.image; img.onerror = () => img.remove() }
      el('strong', info.name, header)
      const list = el('dl', undefined, panel); list.className = 'explorer-preview-properties'
      for (const [label, value] of info.rows) { el('dt', label + ':', list); el('dd', value, list) }
      el('div', info.verdict, panel)
      button(panel, 'Properties…', () => showProperties([previewPath]))
    }
    if (!path || (!index.isFile(path) && !index.isDir(path))) { el('div', 'Select one file or folder to preview.', panel); return }
    if (index.isDir(path) || !(textTypes.test(path) || imageTypes.test(path))) { await showProperties(); return }
    const reader = fs.source(path).getReader(); previewReader = reader; const chunks = []; let size = 0
    try {
      while (true) { const { done, value } = await reader.read(); if (done || token !== generation) break; size += value.byteLength; if (size > limit) { await reader.cancel(); throw new Error('Preview exceeds 1 MiB.') } chunks.push(value) }
      if (token !== generation || !explorer.isConnected) return
      if (textTypes.test(path)) { const pre = el('pre', (() => { const decoder = new TextDecoder(); return chunks.map(chunk => decoder.decode(chunk, { stream: true })).join('') + decoder.decode() })(), panel); pre.style.whiteSpace = 'pre-wrap'; pre.style.overflowWrap = 'anywhere' }
      else { const ext = path.split('.').at(-1).toLowerCase(); previewURL = URL.createObjectURL(new Blob(chunks, { type: 'image/' + (ext === 'jpg' ? 'jpeg' : ext) })); const img = el('img', undefined, panel); img.alt = path; img.style.maxWidth = '100%'; img.style.maxHeight = '160px'; img.src = previewURL; img.onerror = () => { if (token === generation) { img.remove(); showProperties().catch(() => {}) } } }
    } catch (e) { if (token === generation) { el('div', String(e.message), panel); await showProperties() } }
    finally { if (previewReader === reader) previewReader = undefined; try { reader.releaseLock() } catch {} }
  }
  iconButton('Preview', () => { preview = !preview; if (preview) return updatePreview(); clearPanel() })
  iconButton('Bulk rename', async () => {
    if (busy) return; const paths = [...(explorer.folderEl.selection || [])]; if (!paths.length || paths.some(p => !index.isFile(p))) throw new Error('Select files, not folders.')
    busy = true
    try {
      const mode = await prompt('Rename mode: prefix, suffix, number, replace', { value: 'prefix' }); if (!mode) return
      const value = await prompt(mode === 'replace' ? 'Text to replace' : 'Text or numbering prefix', { value: '' }); if (value == null || value === false) return
      const replacement = mode === 'replace' ? await prompt('Replacement text', { value: '' }) : ''; if (replacement == null || replacement === false) return
      const rows = planRename(paths, mode, value, replacement, p => index.has(p)); if (!rows.length) { status.textContent = 'No changes.'; return }
      const originals = new Map(rows.map(row => [row.from, index.get(row.from)]))
      preview = false; show('Rename preview'); for (const row of rows) el('div', `${row.from} → ${row.to}`, panel)
      if (!await confirm(`Rename ${rows.length} files? Existing destinations are refused. A failure stops the operation; completed renames remain.`) || !explorer.isConnected) return
      if (rows.some(row => !index.isFile(row.from) || index.get(row.from) !== originals.get(row.from) || index.has(row.to))) throw new Error('Files changed since preview. Generate a new preview.')
      const p = progress({ title: 'Renaming files…', total: rows.length }); let result
      try { result = await executeRename(rows, { exists: path => index.has(path), move: (a,b) => { if (!index.isFile(a) || index.get(a) !== originals.get(a)) throw new Error('Source changed: ' + a); return fs.move(a,b) }, onStep: row => p.step(row.to) }) } finally { p.done(result?.error ? 'failed' : 'finished') }
      status.textContent = `${result.completed.length}/${rows.length} renamed${result.error ? ': ' + result.error : '.'}`; report('Bulk rename', status.textContent, result.error ? 'warn' : 'info'); if (!result.error) unlock('system.explorerRename'); explorer.folderEl.refresh()
    } finally { busy = false }
  })
  iconButton('Operations', () => {
    preview = false; show('File operations');
    const render = () => {
      if (!explorer.isConnected || doc.hidden) return
      panel.replaceChildren(); el('strong', 'File operations', panel)
      const rows = listOperations(); if (!rows.length) el('div', 'No operations this session.', panel)
      for (const row of rows) {
        const line = el('div', `${row.title} — ${row.state} — ${Math.round(row.percent)}%`, panel)
        if (row.state === 'active') { const meter = el('progress', undefined, line); meter.max = 100; meter.value = row.percent }
        if (row.name) el('small', row.name, line)
      }
    }; render(); operationsTimer = setInterval(render, 750)
  })
  closePaneButton = iconButton('Close pane', () => { preview = false; clearPanel() }); closePaneButton.hidden = true
  explorer.addEventListener('ui:explorer.navigate', refresh)
  explorer.addEventListener('ui.selection.change', () => { updatePreview().catch(e => { status.textContent = String(e.message) }) })
  explorer.addEventListener('keydown', e => { if (!e.ctrlKey || e.altKey || e.shiftKey) return; if (e.key.toLowerCase() === 't' || (e.key.toLowerCase() === 'w' && tabs.length > 1)) { e.preventDefault(); e.stopPropagation(); e.key.toLowerCase() === 't' ? newTab() : closeTab() } }, { capture: true })
  explorer.signal?.addEventListener('abort', clearPanel, { once: true })
  refresh()
}
