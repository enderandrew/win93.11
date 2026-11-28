// "Send To" submenu for files and folders.

import { alert, confirm } from "../../layout/dialog.js"
import { fs } from "../../../api/fs.js"
import { fileIndex } from "../../../api/fileIndex.js"
import { appsManager } from "../../../api/os/managers/appsManager.js"
import { trashManager } from "../../../api/os/managers/trashManager.js"
import { incrementFilename } from "../../../api/fs/incrementFilename.js"
import { getBasename } from "../../../lib/syntax/path/getBasename.js"
import { getDirname } from "../../../lib/syntax/path/getDirname.js"
import { normalizeDirname } from "../../../api/fs/normalizeFilename.js"

const strip = (path) => (path.endsWith("/") ? path.slice(0, -1) : path)

// MARK: zip
export async function compressToZip(selection) {
  const paths = [selection].flat()
  const [{ zip }, { progress }, { fileUndo }] = await Promise.all([
    import("../../../formats/compression/zip.js"),
    import("./progress.js"),
    import("../../../api/os/fileUndo.js"),
  ])

  const first = strip(paths[0])
  const dir = normalizeDirname(getDirname(first))
  const base = paths.length === 1 ? getBasename(first).replace(/\.[^.]+$/, "") || getBasename(first) : getBasename(strip(dir)) || "Archive"
  const target = incrementFilename(`${dir}${base}.zip`)

  // gather [{ name }, blob] entries
  const files = []
  for (const path of paths) {
    if (path.endsWith("/")) {
      const root = getBasename(strip(path))
      files.push({ name: `${root}/`, type: "directory" })
      fileIndex.readDir(path, { absolute: true, recursive: true, includeDirs: true }, (p, isDir) => {
        const rel = `${root}/${p.slice(path.length)}`
        if (isDir || p.endsWith("/")) files.push({ name: rel, type: "directory" })
        else files.push({ name: rel, path: p })
      })
    } else {
      files.push({ name: getBasename(path), path })
    }
  }

  const p = progress({ title: "Compressing…", from: dir, to: target, total: files.length })
  try {
    const entries = []
    for (const item of files) {
      if (item.type === "directory") entries.push([{ name: item.name, type: "directory" }])
      else entries.push([{ name: item.name }, await fs.open(item.path)])
      p.step(item.name)
    }
    const blob = await zip.pack(entries)
    await fs.write(target, blob)
    fileUndo.push("Compress", () => (fileIndex.has(target) ? trashManager.add(target) : undefined))
    return target
  } finally {
    p.done()
  }
}

// MARK: floppy
async function insertDisk() {
  for (let i = 0; i < 3; i++) {
    const retry = await confirm("Please insert a disk into drive A:", {
      label: "Floppy (A:)",
      icon: "warning",
      agree: "Retry",
      decline: "Cancel",
    })
    if (!retry) return
  }
  await alert(
    "A: is not accessible. The device is not ready. Also, it's not 1995 anymore.",
    { label: "Floppy (A:)", icon: "error" },
  )
}

// MARK: menu
export async function makeSendToMenu(selection) {
  const paths = [selection].flat()
  const inTrash = paths.some((p) => p.startsWith("/trash/"))
  await appsManager.ready
  const mailApp = Object.values(appsManager.value).find((m) =>
    /outlook|mail/i.test(`${m.name} ${m.command}`),
  )

  return [
    {
      label: "Compressed (zipped) Folder",
      picto: "stack",
      action: () =>
        compressToZip(paths).catch((err) =>
          alert(`Couldn't compress: ${err?.message ?? err}`, { icon: "error" }),
        ),
    },
    {
      label: "Desktop (create shortcut)",
      picto: "desktop",
      action: async () => {
        const { createLinkTo } = await import("../../../api/os/actions.js")
        await createLinkTo(paths, "~/desktop/")
      },
    },
    mailApp && {
      label: "Mail Recipient",
      picto: "file",
      action: () => appsManager.launch(mailApp.name, paths),
    },
    {
      label: "Recycle Bin",
      picto: "trash",
      disabled: inTrash,
      action: async () => {
        const { moveFileToTrash } = await import("../../../api/os/actions.js")
        await moveFileToTrash(paths)
      },
    },
    "---",
    { label: "Floppy (A:)", picto: "save", action: insertDisk },
    {
      label: "My Briefcase",
      picto: "folder",
      action: () =>
        alert("My Briefcase was discontinued in 2008. It's in a better place now.", {
          label: "My Briefcase",
          icon: "info",
        }),
    },
    {
      label: "My Friends",
      picto: "smiley",
      action: () =>
        alert(
          `${paths.length === 1 ? "This file has" : "These files have"} been sent to all of your friends (0 recipients).`,
          { label: "My Friends", icon: "info" },
        ),
    },
    {
      label: "The Cloud",
      picto: "up",
      action: () =>
        alert("The Cloud is just someone else's computer. They said no.", {
          label: "The Cloud",
          icon: "error",
        }),
    },
  ].filter(Boolean)
}
