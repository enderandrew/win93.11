/* OLE compound file reader (shared with WordPad 93): the container used by .xls and .doc */


const ENDOFCHAIN = 0xfffffffe
const FREESECT = 0xffffffff

export function readOLE(buffer) {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]
  if (!sig.every((b, i) => bytes[i] === b)) throw new Error("Not an OLE compound file")

  const u16 = (o) => view.getUint16(o, true)
  const u32 = (o) => view.getUint32(o, true)
  const sectorSize = 1 << u16(30)
  const miniSectorSize = 1 << u16(32)
  const numFatSectors = u32(44)
  const firstDirSector = u32(48)
  const miniCutoff = u32(56)
  const firstMiniFat = u32(60)
  let difatSector = u32(68)
  const sectorOffset = (s) => (s + 1) * sectorSize

  // the sectors that hold the FAT
  const fatSectors = []
  for (let i = 0; i < 109 && fatSectors.length < numFatSectors; i++) {
    const s = u32(76 + i * 4)
    if (s !== FREESECT) fatSectors.push(s)
  }
  const perSector = sectorSize / 4
  let guard = 0
  while (difatSector !== ENDOFCHAIN && difatSector !== FREESECT && fatSectors.length < numFatSectors && guard++ < 10000) {
    const base = sectorOffset(difatSector)
    for (let i = 0; i < perSector - 1 && fatSectors.length < numFatSectors; i++) {
      const s = u32(base + i * 4)
      if (s !== FREESECT) fatSectors.push(s)
    }
    difatSector = u32(base + (perSector - 1) * 4)
  }
  const fat = new Uint32Array(fatSectors.length * perSector)
  fatSectors.forEach((s, k) => {
    const base = sectorOffset(s)
    for (let i = 0; i < perSector; i++) fat[k * perSector + i] = u32(base + i * 4)
  })

  const chain = (start, table) => {
    const out = []
    for (let s = start; s !== ENDOFCHAIN && s < table.length && out.length <= table.length; s = table[s]) out.push(s)
    return out
  }
  const readChain = (start, size) => {
    const sectors = chain(start, fat)
    const out = new Uint8Array(sectors.length * sectorSize)
    sectors.forEach((s, i) => out.set(bytes.subarray(sectorOffset(s), sectorOffset(s) + sectorSize), i * sectorSize))
    return size === undefined ? out : out.subarray(0, size)
  }

  // directory entries
  const dirBytes = readChain(firstDirSector)
  const dv = new DataView(dirBytes.buffer)
  const entries = []
  for (let o = 0; o + 128 <= dirBytes.length; o += 128) {
    const nameLen = dv.getUint16(o + 64, true)
    let name = ""
    for (let i = 0; i < Math.max(0, nameLen - 2); i += 2) name += String.fromCharCode(dv.getUint16(o + i, true))
    entries.push({ name, type: dirBytes[o + 66], start: dv.getUint32(o + 116, true), size: dv.getUint32(o + 120, true) })
  }
  const root = entries[0]
  const miniStream = root ? readChain(root.start, root.size) : new Uint8Array()
  const miniFatBytes = firstMiniFat !== ENDOFCHAIN ? readChain(firstMiniFat) : new Uint8Array()
  const miniFat = new Uint32Array(miniFatBytes.buffer, miniFatBytes.byteOffset, miniFatBytes.byteLength / 4)

  return {
    names: entries.filter((e) => e.type === 2).map((e) => e.name),
    stream(name) {
      const e = entries.find((x) => x.type === 2 && x.name === name)
      if (!e) return null
      if (e.size < miniCutoff) {
        const sectors = chain(e.start, miniFat)
        const out = new Uint8Array(sectors.length * miniSectorSize)
        sectors.forEach((s, i) => out.set(miniStream.subarray(s * miniSectorSize, (s + 1) * miniSectorSize), i * miniSectorSize))
        return out.subarray(0, e.size)
      }
      return readChain(e.start, e.size)
    },
  }
}

