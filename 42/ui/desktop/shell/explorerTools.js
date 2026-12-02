// Pure helpers: operate on the existing descriptor tree, never fetch file data.
export function* breadcrumbs(path) {
  yield { label: '/', path: '/' }
  let current = '/'
  for (const part of path.split('/').filter(Boolean)) {
    current += part + '/'
    yield { label: part, path: current }
  }
}
const directory = value => value !== null && typeof value === 'object' && !Array.isArray(value)
export async function searchIndex(root, base, query, { signal, limit = 200, chunk = 256, yieldTask = () => new Promise(r => setTimeout(r, 0)) } = {}) {
  const needle = query.trim().toLowerCase()
  if (!needle || !directory(root)) return { results: [], truncated: false, scanned: 0 }
  const results = [], seen = new WeakSet()
  let scanned = 0
  function* walk(node, prefix) {
    if (seen.has(node)) return
    seen.add(node)
    for (const key in node) {
      if (!Object.hasOwn(node, key) || key === ".directory") continue
      const child = node[key], dir = directory(child)
      const path = prefix + key + (dir ? '/' : '')
      yield { key, path }
      if (dir) yield* walk(child, path)
    }
  }
  for (const item of walk(root, base.endsWith('/') ? base : base + '/')) {
    if (signal?.aborted) throw new DOMException('Search cancelled', 'AbortError')
    scanned++
    if (item.key.toLowerCase().includes(needle)) {
      if (results.length === limit) return { results, truncated: true, scanned }
      results.push(item.path)
    }
    if (scanned % chunk === 0) await yieldTask()
  }
  if (signal?.aborted) throw new DOMException('Search cancelled', 'AbortError')
  return { results, truncated: false, scanned }
}

// Reject ambiguous names: core path normalization expands variables and decodes URLs.
const safeName = name => name && name !== '.' && name !== '..' && !/[\\/:*?"<>|%$\x00-\x1f]/.test(name) && !/[. ]$/.test(name) && name.length <= 240
export function planRename(paths, mode, value, replacement, exists) {
  const unique = [...new Set(paths)]
  if (!unique.length || unique.length > 100) throw new Error('Select 1–100 files.')
  if (mode === 'replace' && !value) throw new Error('Enter text to replace.')
  const destinations = new Set()
  return unique.map((from, i) => {
    if (!from.startsWith('/') || from.endsWith('/') || /[%$\\]/.test(from)) throw new Error('Only ordinary file paths are supported.')
    const slash = from.lastIndexOf('/'), name = from.slice(slash + 1), dot = name.lastIndexOf('.')
    const stem = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : ''
    let next
    if (mode === 'prefix') next = value + name
    else if (mode === 'suffix') next = stem + value + ext
    else if (mode === 'number') next = value + String(i + 1).padStart(3, '0') + ext
    else if (mode === 'replace') next = name.split(value).join(replacement)
    else throw new Error('Unknown rename mode.')
    if (!safeName(next)) throw new Error(`Invalid name: ${next}`)
    const to = from.slice(0, slash + 1) + next
    if (destinations.has(to) || (to !== from && exists(to))) throw new Error(`Destination already exists: ${to}`)
    destinations.add(to)
    return { from, to }
  }).filter(row => row.from !== row.to)
}

export async function executeRename(rows, { exists, move, onStep = () => {} }) {
  const completed = []
  try {
    for (const row of rows) {
      if (!exists(row.from) || exists(row.to)) throw new Error(`File changed: ${row.from}`)
      await move(row.from, row.to)
      completed.push(row)
      onStep(row)
    }
    return { completed, error: null }
  } catch (error) { return { completed, error: String(error?.message ?? error) } }
}
