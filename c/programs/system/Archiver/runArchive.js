/**
 * Run one JS7z command in a fresh runtime.
 *
 * The bundled JS7z 2.5 build is multi-threaded ([MT+FS+EC]): it runs 7-Zip on
 * a pthread worker and needs SharedArrayBuffer, which browsers only allow when
 * the page is cross-origin isolated (COOP/COEP headers). Without that, the
 * worker never starts and the command waits forever without an error.
 *
 * So: use the multi-threaded build when the page is isolated, otherwise try a
 * single-threaded build (built with ST_MODE=1) if one is installed, otherwise
 * fail right away with an explanation.
 *
 * Debug logging: localStorage.setItem("archiver/debug", "1") and reload.
 */

const MT_URL = new URL("../../../libs/js7z/2.5/js7z.js", import.meta.url)
const ST_URL = new URL("../../../libs/js7z/2.5-st/js7z.js", import.meta.url)

let DEBUG = false
try {
  DEBUG = localStorage.getItem("archiver/debug") === "1"
} catch {}
const debug = (...args) => DEBUG && console.debug("[Archiver]", ...args)

/** How long JS7z may stay silent before we give up (it prints progress while working). */
const IDLE_TIMEOUT = 60_000

const runtimes = new Map()

async function loadRuntime() {
  const threaded = Boolean(globalThis.crossOriginIsolated) && typeof SharedArrayBuffer === "function"
  debug("crossOriginIsolated:", globalThis.crossOriginIsolated, "SharedArrayBuffer:", typeof SharedArrayBuffer)
  if (threaded) return { url: MT_URL, threaded }
  try {
    await getFactory(ST_URL)
    debug("not cross-origin isolated: using the single-threaded JS7z build")
    return { url: ST_URL, threaded: false }
  } catch (err) {
    debug("no single-threaded JS7z build at", ST_URL.href, err)
    throw new Error(
      "Archiver can't start 7-Zip here.\n\n" +
        "This JS7z build is multi-threaded and needs SharedArrayBuffer, which the browser only allows " +
        "when the page is cross-origin isolated (served with Cross-Origin-Opener-Policy: same-origin and " +
        "Cross-Origin-Embedder-Policy: require-corp or credentialless).\n\n" +
        "Either serve Windows 93.11 with those headers, or install a single-threaded JS7z build (ST_MODE=1) at " +
        ST_URL.pathname,
    )
  }
}

async function getFactory(url) {
  if (!runtimes.has(url.href)) {
    runtimes.set(
      url.href,
      import(url.href).then((m) => m.default).catch((err) => {
        runtimes.delete(url.href)
        throw err
      }),
    )
  }
  return runtimes.get(url.href)
}

export async function runArchive(args, prepare, collect) {
  const { url, threaded } = await loadRuntime()
  const JS7z = await getFactory(url)
  debug(threaded ? "multi-threaded" : "single-threaded", "run:", args)

  return new Promise((resolve, reject) => {
    const errors = []
    let runtime
    let settled = false
    let idleTimer

    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(idleTimer)
      fn(value)
    }
    const stillAlive = () => {
      clearTimeout(idleTimer)
      idleTimer = setTimeout(() => {
        finish(reject, new Error(`7-Zip stopped responding (nothing for ${IDLE_TIMEOUT / 1000} s).` + (errors.length ? `\n\n${errors.join("\n")}` : "")))
      }, IDLE_TIMEOUT)
    }
    stillAlive()

    JS7z({
      // the pthread workers load this same script
      mainScriptUrlOrBlob: url.protocol === "file:" ? url.pathname : url.href,
      noExitRuntime: false,
      print(text) {
        stillAlive()
        debug("stdout:", text)
      },
      printErr(line) {
        stillAlive()
        debug("stderr:", line)
        errors.push(line)
        if (errors.length > 20) errors.shift()
      },
      onAbort(reason) {
        debug("abort:", reason)
        finish(reject, new Error(`Archive operation aborted: ${reason}`))
      },
      onExit(code) {
        debug("exit code:", code)
        if (code !== 0) return finish(reject, new Error(errors.join("\n") || `7-Zip exited with code ${code}`))
        try {
          finish(resolve, collect(runtime.FS))
        } catch (err) {
          finish(reject, err)
        }
      },
    })
      .then((instance) => {
        runtime = instance
        debug("runtime ready; preparing the file system")
        prepare(runtime.FS)
        debug("callMain")
        runtime.callMain(args)
      })
      .catch((err) => finish(reject, err))
  })
}
