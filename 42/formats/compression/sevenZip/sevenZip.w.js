// 7-Zip worker (module worker), uses 7z-wasm 1.2.0 (7-Zip 24.09, LGPL + unRAR
// restriction, see /c/libs/7z-wasm/1.2/License.txt). Extracts 7z, zip, rar,
// tar, gz, bz2, xz, iso, cab, etc.
// Messages out: { t: PROGRESS, current, total } | { t: FILE, file, size, data }
//               | { t: DONE } | { t: ERROR, message }

const LIB = "/c/libs/7z-wasm/1.2/"
const PROGRESS = 4
const FILE = 2
const DONE = 1
const ERROR = 8

let SevenZip

function walk(FS, dir, out = []) {
  for (const name of FS.readdir(dir)) {
    if (name === "." || name === "..") continue
    const path = `${dir}/${name}`
    const { mode } = FS.stat(path)
    if (FS.isDir(mode)) walk(FS, path, out)
    else if (FS.isFile(mode)) out.push(path)
  }
  return out
}

onmessage = async ({ data }) => {
  // old callers posted the bytes directly
  const { bytes, name = "archive", password } =
    data instanceof Uint8Array ? { bytes: data } : data
  const errors = []

  try {
    SevenZip ??= (await import(`${LIB}7zz.es6.js`)).default
    const sz = await SevenZip({
      locateFile: (file) => LIB + file,
      print() {},
      printErr: (line) => errors.push(line),
    })

    const archive = `/in/${name.replace(/[/\\]/g, "_")}`
    sz.FS.mkdir("/in")
    sz.FS.mkdir("/out")
    sz.FS.writeFile(archive, bytes)

    // -p sets the password (empty = never prompt), -y answers yes to everything
    let code
    try {
      code = sz.callMain(["x", archive, "-o/out", "-y", `-p${password ?? ""}`, "-bd"])
    } catch (err) {
      code = err?.status ?? 2
    }
    sz.FS.unlink(archive)

    const files = walk(sz.FS, "/out")
    if (code !== 0 && files.length === 0) {
      throw new Error(errors.filter(Boolean).join("\n") || `7-Zip exit code ${code}`)
    }

    const total = files.length
    for (let i = 0; i < total; i++) {
      const data = sz.FS.readFile(files[i])
      sz.FS.unlink(files[i])
      postMessage(
        { t: FILE, file: files[i].slice(5), size: data.byteLength, data },
        [data.buffer],
      )
      postMessage({ t: PROGRESS, current: i + 1, total })
    }

    postMessage({ t: DONE })
  } catch (err) {
    postMessage({ t: ERROR, message: err?.message ?? String(err) })
  }
}
