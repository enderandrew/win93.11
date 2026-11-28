const identity = app => app?.manifestPath
  ? JSON.stringify([app.manifestPath, String(app.name).toLowerCase()]) : undefined

export function sameRegistration(a, b) {
  return a && b && (a.command === b.command ||
    (identity(a) !== undefined && identity(a) === identity(b)))
}

export function registrationIndex(value) {
  const commands = new Map()
  const identities = new Map()
  function insert(map, name, key) {
    if (name === undefined) return
    if (!map.has(name)) map.set(name, new Set())
    map.get(name).add(key)
  }
  function add(key, app) {
    if (!app) return
    insert(commands, app.command, key)
    insert(identities, identity(app), key)
  }
  for (const [key, app] of Object.entries(value)) add(key, app)
  return {
    add,
    candidates(app) {
      return new Set([...(commands.get(app.command) ?? []),
        ...(identities.get(identity(app)) ?? [])])
    },
  }
}
