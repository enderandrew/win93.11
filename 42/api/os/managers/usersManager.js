// @ts-nocheck
import { ConfigFile } from "../ConfigFile.js"
import { fs } from "../../fs.js"
import { loadDesktopStyle } from "../loadDesktopStyle.js"
import { fileIndex } from "../../fileIndex.js"
import { validHome } from "../adminState.js"
import { inDesktopRealm } from "../../env/realm/inDesktopRealm.js"

// Accounts shipped with the release. Visitors who booted an earlier release
// already have a saved /users.json5, so add these once (when their homes
// exist) and remember that, so a deliberately removed account stays removed.
export const SHIPPED_USERS = ["ender", "glados", "hal9000", "shodan", "marvin", "nightshift"]
const SHIPPED_USERS_VERSION = 1

const DEFAULTS = {
  activeUser: "windows93",
  users: ["windows93"],
}

export const DEFAULT_DIRECTORIES = {
  "/bookmarks": "[Desktop Entry]\nIcon=folder-bookmark\n",
  "/books": "[Desktop Entry]\nIcon=folder-books\n",
  "/config": "[Desktop Entry]\nIcon=folder-development\n",
  "/desktop": "[Desktop Entry]\nIcon=folder-desktop\n",
  "/documents": "[Desktop Entry]\nIcon=folder-documents\n",
  "/interface": "[Desktop Entry]\nIcon=folder-interface\n",
  "/models": "[Desktop Entry]\nIcon=folder-models\n",
  "/music": "[Desktop Entry]\nIcon=folder-music\n",
  "/pictures": "[Desktop Entry]\nIcon=folder-image\n",
  "/quicklaunch": "[Desktop Entry]\nIcon=folder-bookmark\n",
  "/roms": "[Desktop Entry]\nIcon=folder-games\n",
  "/saves": "[Desktop Entry]\nIcon=folder-download\n",
  "/sounds": "[Desktop Entry]\nIcon=folder-sound\n",
  "/videos": "[Desktop Entry]\nIcon=folder-video\n",
}

class UsersManager extends ConfigFile {
  #migrated = false

  async postload() {
    const value = this.value
    if (!value || !Array.isArray(value.users)) return
    if ((Number(value.shippedUsers) || 0) >= SHIPPED_USERS_VERSION) return
    const known = new Set(value.users.map((user) => String(user).toLowerCase()))
    const missing = SHIPPED_USERS.filter((user) => !known.has(user) && this.hasHome(user))
    value.users = [...value.users, ...missing]
    value.shippedUsers = SHIPPED_USERS_VERSION
    this.#migrated = true
  }

  async load() {
    await super.load()
    // reset() saves on its own; an ordinary load must persist the migration.
    if (!this.#migrated || !inDesktopRealm || this.isReadOnly) return
    this.#migrated = false
    try { await this.save({ immediate: true }) } catch (err) { console.warn("Could not save shipped user accounts", err) }
  }

  async reset() {
    try { return await super.reset() } finally { this.#migrated = false }
  }

  async save(options) {
    const saved = await super.save(options)
    // Session changes can reload immediately; commit queued index writes first.
    await fileIndex.flush()
    return saved
  }

  async login(name) {
    if (!this.value.users.includes(name)) {
      throw new Error(`User ${name} does not exist`)
    }

    if (!this.hasHome(name)) throw new Error(`Home directory missing for ${name}; provision it in User Accounts first`)

    const userStyle = `/c/users/${name}/config/style.css`
    // Finish persisting the user's stylesheet link before navigating away.
    await fileIndex.set(
      "/style.css",
      (await fs.access(userStyle)) ? userStyle : 0,
    )

    if (await this.update({ activeUser: name }, { immediate: true }) !== false) {
      location.reload()
    }
  }

  async logout() {
    if (await this.update(
      { activeUser: undefined, loggedOut: this.value.activeUser },
      { immediate: true },
    ) !== false) {
      location.reload()
    }
  }

  #creating = false

  #validateNewUser(name) {
    if (!validHome(`/c/users/${name}`) || typeof name !== "string" || name !== name.trim()) throw new Error("Use 1–64 letters, numbers, spaces, underscores, periods or hyphens for a profile name")
    if (this.value.users.some(user => user.toLowerCase() === name.toLowerCase()) || fileIndex.has(`/c/users/${name}`)) throw new Error(`User folder or profile ${name} already exists`)
  }

  hasHome(name) {
    return validHome(`/c/users/${name}`) && fileIndex.isDir(`/c/users/${name}`)
  }

  async provisionUser(name) {
    if (!this.value.users.includes(name) || !validHome(`/c/users/${name}`)) throw new Error("Unknown or invalid profile")
    if (this.isReadOnly || this.#creating) throw new Error("Profile registry unavailable or busy")
    if (fileIndex.has(`/c/users/${name}`)) throw new Error("Home path already exists; existing files will not be overwritten")
    this.#creating = true
    try { await this.#initializeHome(name); await fileIndex.flush() }
    finally { this.#creating = false }
  }

  async #initializeHome(name) {
    const basePath = `/c/users/${name}`
    await fs.writeDir(basePath)
    for (const [folder, contents] of Object.entries(DEFAULT_DIRECTORIES)) {
      await fs.writeDir(`${basePath}${folder}`)
      await fs.writeText(`${basePath}${folder}/.directory`, contents)
    }
    await fs.writeText(`${basePath}/desktop/Home.desktop`, `[Desktop Entry]\nExec="$HOME/"\nIcon=user-home`)
  }

  async createUser(name) {
    if (this.isReadOnly) throw new Error("User registry is read-only")
    this.#validateNewUser(name)
    if (this.#creating) throw new Error("Another profile is being created")
    this.#creating = true
    try {

    await this.#initializeHome(name)

    const oldUsers = this.value.users
    try {
      if (await this.update({ users: [...oldUsers, name] }, { immediate: true }) === false) throw new Error("Profile registry was not saved")
    } catch (error) { this.value.users = oldUsers; throw error }
    } finally { this.#creating = false }
  }

  async forkUser(name, forkedUserName) {
    if (!this.value.users.includes(name)) {
      throw new Error(`User ${name} does not exist`)
    }
    this.#validateNewUser(forkedUserName)

    const source = `/c/users/${name}`
    const dest = `/c/users/${forkedUserName}`

    await fs.copy(source, dest, { recursive: true })
    await this.update({ users: [...this.value.users, forkedUserName] }, { immediate: true })
  }

  async chooseUserDialog() {
    document.body.classList.add("desktop")
    await loadDesktopStyle()
    const { prompt, dialog } = await import("../../../ui/layout/dialog.js")
    const { users, loggedOut } = this.value

    let selectedUser = loggedOut ?? users[0]

    const content = {
      tag: ".cols.ma-y-xs.gap-xs",
      content: [
        {
          tag: "select",
          style: {
            minWidth: "23ch",
          },
          tabIndex: 1,
          content: users,
          value: selectedUser,
          on: {
            change: (e) => {
              selectedUser = e.target.value
            },
          },
        },
        {
          tag: "button.shrink",
          tabIndex: 3,
          title: "Create User",
          picto: "user-new",
          on: {
            click: async () => {
              dialogEl.classList.toggle("hide", true)
              const name = await prompt("Enter new user name:", {
                label: "Create User",
              })
              if (name) {
                try {
                  await this.createUser(name.trim())
                  await this.login(name.trim())
                } catch (error) {
                  dialogEl.classList.toggle("hide", false)
                  const { alert } = await import("../../../ui/layout/dialog.js")
                  await alert(error)
                }
              } else {
                dialogEl.classList.toggle("hide", false)
              }
            },
          },
        },
      ],
    }

    const dialogEl = await dialog({
      label: "Session",
      icon: "apps/session",
      picto: "apps/session",
      skipSave: true,
      maximizable: false,
      closable: false,
      movable: false,
      resizable: false,
      content,
      footer: [
        {
          tag: "button.w-full",
          tabIndex: 2,
          content: "Log In",
          // picto: "key",
          on: { click: async () => {
            try { await this.login(selectedUser) }
            catch (error) { const { alert } = await import("../../../ui/layout/dialog.js"); await alert(error) }
          } },
        },

        // {
        //   tag: "button",
        //   content: "Fork User",
        //   picto: "copy",
        //   on: {
        //     click: async () => {
        //       const forked = await prompt("Which user do you want to fork?")
        //       if (forked) {
        //         const name = await prompt(
        //           `Enter new user name for the fork of ${forked}:`,
        //         )
        //         if (name) {
        //           await this.forkUser(forked, name)
        //           await this.login(name)
        //         }
        //       }
        //     },
        //   },
        // },
      ],
    })
  }
}

export const usersManager = new UsersManager("/users.json5", DEFAULTS)
usersManager.init()
