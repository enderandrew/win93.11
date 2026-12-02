// @see https://github.com/w3c/manifest/wiki/Categories
// @see https://specifications.freedesktop.org/menu-spec/latest/category-registry.html

import { inDesktopRealm } from "../../env/realm/inDesktopRealm.js"
import { forEachConcurrent } from "../../../lib/type/promise/forEachConcurrent.js"
import { registrationIndex, sameRegistration } from "./appsManager/registrationIndex.js"
import { mergeApps } from "./appsManager/mergeApps.js"
import { ConfigFile } from "../ConfigFile.js"
import { arrify } from "../../../lib/type/any/arrify.js"
import { fileIndex } from "../../fileIndex.js"
import { mimetypesManager } from "./mimetypesManager.js"
import { iconsManager } from "./iconsManager.js"
import { normalizeManifest } from "./appsManager/normalizeManifest.js"
import { fs } from "../../fs.js"
import { explorer } from "../../../ui/desktop/explorer.js"
import { App } from "../App.js"
import { WatchMap } from "../../../lib/structure/WatchMap.js"
import { Emittable } from "../../../lib/class/mixin/Emittable.js"
import { isPlainObject } from "../../../lib/type/any/isPlainObject.js"
import { joinPath } from "../../../lib/syntax/path/joinPath.js"
import { toast } from "../../../ui/layout/toast.js"
import { CBOR } from "../../../formats/data/CBOR.js"
import { encodePath } from "../../encodePath.js"
import { getActiveVJController } from "./appsManager/vjSession.js"

let AudioApp

const globalOptions = globalThis.sys42?.options?.apps ?? {}
globalOptions.manifestGlob ??= "**/*app.manifest.json5"

const APPS_FILE = "/apps.cbor"

class AppsManager extends Emittable(ConfigFile) {
  /** @type {WatchMap<string, App>} */
  launched = new WatchMap()

  async setup() {
    if (!inDesktopRealm) return
	this.#fileByCommand()

    fileIndex.watch(globalOptions.manifestGlob, async (path, mode) => {
      // console.log(1, mode, path)
      if (mode === "set") await this.add(path, { update: true })
      else if (mode === "delete") await this.delete(path)
    })

    const previous = await fileIndex.store.get(`apps:${this.path}`)
    if (!previous || previous.revision !== globalThis.sys42?.appsRevision) {
      await this.updateAll()
    }
  }

  // Saved entries filed under something other than their command (see add):
  // move them to their command, or drop them if that's taken by the same app.
  #fileByCommand() {
    let changed = false
    for (const [key, manifest] of Object.entries(this.value ?? {})) {
      const command = manifest?.command
      if (!command || command === key) continue
      const current = this.value[command]
      if (!current) this.value[command] = manifest
      else if (current.manifestPath !== manifest.manifestPath) continue
      delete this.value[key]
      changed = true
    }
    // only the desktop writes the file (apps inside frames read it too)
    if (changed && inDesktopRealm) this.save()
  }

  async fetchManifests() {
    const revision = globalThis.sys42?.releaseRevision
    const res = revision && globalThis.caches
      ? await caches.match(APPS_FILE, { cacheName: `sys42-release-${revision}` })
      : await fetch(APPS_FILE)
    if (!res?.ok) throw new Error(`Could not load shipped apps: ${res?.status ?? "missing catalog"}`)
    return CBOR.decode(await res.arrayBuffer())
  }

  async updateAll() {
    const key = `apps:${this.path}`
    const previous = await fileIndex.store.get(key)
    const release = await fileIndex.store.get("release")
    const owned = release?.ownedFolders ?? []
    const rawManifests = await this.fetchManifests()
    const manifests = (Array.isArray(rawManifests) ? rawManifests : []).filter(
      ({ manifestPath }) =>
        manifestPath && !owned.some((path) => manifestPath.startsWith(path + "/")),
    )
    const iconPaths = new Map()
    await Promise.all(manifests.map((manifest) => normalizeManifest(manifest, { iconPaths })))

    // Legacy registries have no provenance. Missing shipped descriptors are safe
    // to discard; locally installed manifests still have their own inodes.
    const previousPaths =
      previous?.paths ??
      Object.values(this.value)
        .filter(({ manifestPath }) => !fileIndex.has(manifestPath))
        .map(({ manifestPath }) => manifestPath)
    const value = mergeApps(previousPaths, this.value, manifests)
    const removed = new Set(
      Object.keys(this.value).filter((command) => !(command in value)),
    )
    this.value = value
    const registrations = registrationIndex(value)
    for (const manifest of manifests) {
      if (this.value[manifest.command] === manifest) {
        await this.add(manifest, {
          update: true,
          save: false,
          normalized: true,
          registrations,
          saveTypes: false,
        })
      }
    }

    await mimetypesManager.ready
    for (const types of Object.values(mimetypesManager.value)) {
      for (const type of Object.values(types)) {
        if (type.apps) {
          type.apps = type.apps.filter((app) => !removed.has(app))
        }
        for (const [extension, app] of Object.entries(type.openers ?? {})) {
            if (removed.has(app)) delete type.openers[extension]
        }
      }
    }
    const typesSaved = mimetypesManager.isReadOnly
      ? false
      : await mimetypesManager.save({ immediate: true })
    const appsSaved = await this.save({ immediate: true })
    if (typesSaved === false || appsSaved === false) return
    await fileIndex.store.set(key, {
      revision: globalThis.sys42?.appsRevision,
      paths: manifests.map(({ manifestPath }) => manifestPath),
    })
  }

  async populate() {
    this.value = {}

    const items = await this.fetchManifests()
    const registrations = registrationIndex(this.value)
    const iconPaths = new Map()
    const register = () => forEachConcurrent(items, 4, item => this.add(item, {
      save: false, saveTypes: false, registrations, iconPaths,
    }))
    if (fileIndex.withWriteBatch) await fileIndex.withWriteBatch(register)
    else await register()
    await mimetypesManager.ready
    if (!mimetypesManager.isReadOnly) await mimetypesManager.save({ immediate: true })

    if (globalOptions.defaultApps) {
      await mimetypesManager.ready
      for (const [mimetype, command] of Object.entries(
        globalOptions.defaultApps,
      )) {
        await mimetypesManager.setDefaultApp(mimetype, command)
      }
    }

    return this.value
  }

  // MARK: delete
  // ------------

  async delete(manifestPath) {
    for (const key in this.value) {
      if (Object.hasOwn(this.value, key)) {
        const manifest = this.value[key]
        if (manifest.manifestPath === manifestPath) {
          const res = await this.ask("delete", manifest)
          if (res === false) return
          delete this.value[key]
          return this.save()
        }
      }
    }
  }

  // MARK: add
  // ---------

  addedDesktops = []

  async add(manifestPath, options) {
    let manifest

    if (typeof manifestPath === "string") {
      try {
        manifest = await fs.readJSON5(manifestPath)
      } catch {
        return
      }

      if (isPlainObject(manifest)) {
        if (!manifest.name) return
        manifest.manifestPath = manifestPath
      } else if (Array.isArray(manifest)) {
        for (const item of manifest) {
          item.manifestPath = manifestPath
        }
      } else return
    } else {
      manifest = manifestPath
    }

    if (Array.isArray(manifest)) {
      for (const item of manifest) {
        if (item.name) await this.add(item, options)
      }
      return
    }

    // if (!manifest.command) return

    if (!options?.normalized) await normalizeManifest(manifest, { iconPaths: options?.iconPaths })

    if (options?.update !== true && Object.hasOwn(this.value, manifest.command)) {
      toast(
        `Impossible to install ${manifest.name}, the command "${manifest.command}" is already used.`,
        {
          label: "App Manager Error",
          picto: "error",
        },
      )
      return
    }

    if (manifest.decode?.types) {
      await Promise.all([mimetypesManager.ready, iconsManager.ready])

      const undones = []
      for (const { accept, icons } of manifest.decode.types) {
        if (icons) {
          for (const icon of icons) {
            const sizes = icon.sizes.split(" ")[0]

            const defaultIconsDir = iconsManager.getDefaultIconsDir()

            const src = joinPath(manifest.dirPath, icon.src)

            const dest = `${defaultIconsDir}${sizes}${src.slice(
              src.indexOf(sizes) + sizes.length,
            )}`

            if (fileIndex.get(dest) === src) continue
            undones.push(fs.link(src, dest).catch((cause) => {
              const err = new Error(
                `This icon for ${manifest.name} cannot be found '${src}'`,
                { cause },
              )
              toast(err, {
                label: "App Manager Error",
                picto: "error",
              })
            }))
          }
        }

        undones.push(
          mimetypesManager.add(accept, manifest.command, {
            defaultApp: options?.defaultApp,
            save: options?.saveTypes,
          }),
        )
      }

      await Promise.all(undones)
    }

    // Apps are filed by command. An entry for the same app under another key
    // (a renamed command, or a hand-edited apps.json5) would show up twice
    // in the Start menu: drop it.
    const candidates = options?.registrations?.candidates(manifest) ?? Object.keys(this.value)
    for (const key of candidates) {
      if (key !== manifest.command && sameRegistration(this.value[key], manifest)) {
        delete this.value[key]
      }
    }

    this.value[manifest.command] = manifest
    options?.registrations?.add(manifest.command, manifest)
    this.emit("add", manifest)

    if (manifest.tray) App.tray(manifest)

    const displayName = manifest.displayName ?? manifest.name

    const content = `[Desktop Entry]\nName="${displayName}"\nExec="${manifest.command}"`

    const shortcut = `${manifest.dirPath + manifest.command}.desktop`
    let unchanged = false
    if (fileIndex.isFile(shortcut)) {
      try { unchanged = await fs.readText(shortcut) === content }
      catch {} // retry through the normal write path
    }
    if (!unchanged) await fs.writeText(shortcut, content)

    // let prefix = "~/desktop"
    // if (
    //   manifest.categories?.includes("Emulator") &&
    //   manifest.name !== "Flash Player"
    // ) {
    //   prefix += "/Emulators"
    // }
    // if (manifest.categories?.includes("Audio")) {
    //   prefix += "/Audio"
    // }
    // this.addedDesktops.push(
    //   fs.writeText(`${prefix}/${manifest.command}.desktop`, content),
    // )

    // if (
    //   (manifest.terminal !== true || manifest.desktop === true) &&
    //   manifest.desktop !== false
    // ) {
    //   let prefix = "~/desktop"
    //   if (
    //     manifest.categories?.includes("Emulator") &&
    //     manifest.name !== "Flash Player"
    //   ) {
    //     prefix += "/Emulators"
    //   }
    //   this.addedDesktops.push(
    //     fs.writeText(`${prefix}/${manifest.command}.desktop`, content),
    //   )
    // }

    if (options?.save !== false) return this.save()
  }

  // MARK: getManifest
  // -----------------

  getManifest(appName) {
    if (Object.hasOwn(this.value, appName)) return this.value[appName]
    for (const key in this.value) {
      if (Object.hasOwn(this.value, key)) {
        if (this.value[key].name === appName) return this.value[key]
      }
    }
  }

  // MARK: launch
  // ------------

  async launch(appName, options) {
    await this.ready

    const manifest = this.getManifest(appName)

    if (!manifest) {
      throw new Error(`Unknown app: ${appName}`)
    }

    // Experiment 093 (Incident 0042 story): games versus Welcome Center.
    try { globalThis.sys42?.protocol42?.noteLaunch?.(manifest) } catch {}

    if (manifest.hasAudioInput) {
      AudioApp ??= (await import("../AudioApp.js")).AudioApp
      return AudioApp.launch(manifest, options)
    }

    if (manifest.multiple !== true) {
      if (Array.isArray(options)) options = { _: options }
      if (options?._?.length > 1) {
        return Promise.all(
          options._.map((path) =>
            App.launch(manifest, { ...options, _: [path] }),
          ),
        )
      }
    }

    return App.launch(manifest, options)
  }

  // MARK: open
  // ----------

  async open(paths, options) {
    await this.ready
    await mimetypesManager.ready

    const openers = {}
    const webOpens = []
    const vjController = getActiveVJController()
    const vjPaths = []

    for (const path of arrify(paths)) {
      let { pathname } = new URL(encodePath(path), "file:")
      pathname = decodeURI(pathname)

      if (fileIndex.isDir(pathname)) {
        explorer(pathname, options)
        continue
      }

      // a web shortcut opens its address, not the text file
      if (/\.url$/i.test(pathname)) {
        const { decodeDesktopEntry } = await import("../decodeDesktopEntry.js")
        const ini = await decodeDesktopEntry(pathname).catch(() => undefined)
        if (ini?.URL) {
          const { openURL } = await import("../exec.js")
          webOpens.push(openURL(ini.URL, options))
          continue
        }
      }

      const { apps: appNames } = mimetypesManager.lookup(pathname)
      const appName = appNames[0] ?? "iframe"

      if (vjController?.canRouteApp?.(appName, pathname)) {
        vjPaths.push(pathname)
        continue
      }

      openers[appName] ??= {}
      const opener = openers[appName]
      opener._ ??= []
      opener._.push(pathname)
    }

    if (vjPaths.length > 0) {
      await vjController.addMedia(vjPaths)
    }

    const apps = [...webOpens]

    for (const [appName, { _ }] of Object.entries(openers)) {
      apps.push(this.launch(appName, { ...options, _ }).then(result => {
        // Credit only actual document opens, not listing or selecting a path.
        try {
          const protocol = globalThis.sys42?.protocol42
          if (protocol && result && _.some(path => protocol.isDocument(path))) {
            Promise.all(arrify(result).map(app => app?.ready)).then(() => { for (const path of _) if (fileIndex.has(path)) protocol.document(path) }).catch(() => {})
          }
        } catch {}
        return result
      }))
    }

    if (typeof paths === "string") {
      if (vjPaths.length > 0) return vjController.app
      const app = await apps[0]
      if (Array.isArray(app)) return app[0]
      return app
    }

    if (vjPaths.length > 0) apps.unshift(Promise.resolve(vjController.app))

    return apps
  }

  // MARK: lookup
  // ------------

  async lookup(path) {
    await this.ready
    await mimetypesManager.ready
    const { apps: appNames } = mimetypesManager.lookup(path)

    const out = []

    for (const appName of appNames) {
      const manifest = this.getManifest(appName)
      if (manifest) out.push(manifest)
    }

    return out
  }

  // MARK: getAppIcon
  // -----------------

  getAppIcon(appName, size = "32x32") {
    const manifest =
      typeof appName === "string" //
        ? this.getManifest(appName)
        : appName

    let appIcon

    if (manifest?.icons) {
      for (const { sizes, src } of manifest.icons) {
        if (sizes === size) {
          appIcon = src
          break
        }

        appIcon = src
      }
    }

    return appIcon ?? iconsManager.fallbackAppIcon[size]
  }

  // MARK: createDesktopIcon
  // -----------------------

  createDesktopIcon(appName) {
    const manifest =
      typeof appName === "string" //
        ? this.getManifest(appName)
        : appName

    if (!manifest) return

    const displayName = manifest.displayName ?? manifest.name
    return `[Desktop Entry]\nName="${displayName}"\nExec="${manifest.command}"`
  }

  // MARK: writeDesktopIcon
  // ----------------------

  writeDesktopIcon(dirPath, appName) {
    const manifest =
      typeof appName === "string" //
        ? this.getManifest(appName)
        : appName

    if (!manifest) return

    const content = this.createDesktopIcon(manifest)
    const path = joinPath(dirPath, `${manifest.command}.desktop`)
    fs.writeText(path, content)
    return path
  }

  // MARK: initTrays
  // ---------------

  initTrays() {
    for (const key in this.value) {
      if (!Object.hasOwn(this.value, key)) continue
      if (this.value[key].tray) App.tray(this.value[key])
    }
  }

  // MARK: listenIframeActions
  // -------------------------

  listenIframeActions(id, el, on) {
    const app = this.launched.get(id)
    if (!app) return
    on(el, app.actions)
  }

  // MARK: addIframeLiveReload
  // -------------------------

  addIframeLiveReload(id, liveReload) {
    const app = this.launched.get(id)
    if (!app) return
    app.liveReload = liveReload
  }
}

export const appsManager = new AppsManager("config/apps.json5")

// TODO: improve circular reference (App > os > appsManager)
function checkIfAppInitilized() {
  try {
    if (App !== undefined) return true
  } catch {
    return false
  }
}

if (checkIfAppInitilized()) appsManager.init()
else {
  const intervalId = setInterval(() => {
    if (checkIfAppInitilized()) {
      appsManager.init()
      clearInterval(intervalId)
    }
  }, 100)
}

if (globalThis.document) {
  let parseExec
  let transferable
  document.addEventListener("ui.check-icon-app", async ({ target: icon }) => {
    if (!transferable) {
      const res = await Promise.all([
        import("../../os/exec.js").then(({ parseExec }) => parseExec),
        import("../../gui/trait/transferable.js").then(
          ({ transferable }) => transferable,
        ),
      ])
      parseExec = res[0]
      transferable = res[1]
    }

    let res
    try {
      res = await parseExec(icon.command)
    } catch {
      return
    }

    if (icon.signal.aborted || icon.isFolder || !icon.command) return
    if (res.type === "app" && res.manifest.decode) {
      icon.toggleAttribute("app", true)
      icon.transferable?.destroy()
      icon.transferable = transferable(icon, {
        kind: "42_TR_ICON",
        accept: { mimetype: "*" },
        // accept: {
        //   kind: [],
        //   mimetype:
        //     res.manifest.decode.types?.flatMap(({ accept }) =>
        //       Object.keys(accept),
        //     ) ?? [],
        // },
        effects: ["move", "copy"],
        dragoverOutline: false,
        items: false,
        import({ paths }) {
          res.run({ _: paths })
          return "restore"
        },
      })
    }
  })
}
