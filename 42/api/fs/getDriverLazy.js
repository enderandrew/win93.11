import { FS_DRIVER_MASKS } from "./FileIndex.js"

const drivers = new Map()

export async function getDriverLazy(name) {
  const type = typeof name
  if (type === "function") return name

  name = type === "number" ? FS_DRIVER_MASKS[name] : name.toLowerCase()

  if (!drivers.has(name)) {
    const pending = import(`./driver/${name}Driver.js`)
      .then(({ driver }) => driver(getDriverLazy))
    drivers.set(name, pending)
    pending.catch(() => { if (drivers.get(name) === pending) drivers.delete(name) })
  }
  return drivers.get(name)
}
