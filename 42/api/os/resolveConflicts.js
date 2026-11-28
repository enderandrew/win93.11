// Asks what to do when a copy, move, paste or import would land on an
// existing item: Replace, Keep both ("name (2)") or Skip.

import { getBasename } from "../../lib/syntax/path/getBasename.js"
import { getDirname } from "../../lib/syntax/path/getDirname.js"
import { demand } from "../../ui/layout/dialog.js"
import { fileIndex } from "../fileIndex.js"
import { incrementFilename } from "../fs/incrementFilename.js"

const isDir = (path) => path.endsWith("/")
const strip = (path) => (isDir(path) ? path.slice(0, -1) : path)

/** @returns {Promise<{ choice: "replace" | "keep" | "skip", all: boolean }>} */
async function ask(to, count) {
  const name = getBasename(strip(to))
  const where = getBasename(strip(getDirname(strip(to)))) || "/"
  const folder = isDir(to)
  let choice = "skip"
  let all = false

  const res = await demand({
    label: folder ? "Confirm Folder Replace" : "Confirm File Replace",
    icon: "warning",
    class: { "ui-dialog-confirm": true },
    content: [
      {
        tag: "p.ma-0",
        content: `This folder (${where}) already contains ${folder ? "a folder" : "a file"} named “${name}”.`,
      },
      {
        tag: "p",
        content: folder
          ? "Replace it? The existing folder and everything in it will be deleted."
          : "Would you like to replace the existing file?",
      },
      count > 1
        ? {
            tag: "checkbox",
            label: `Do this for the other ${count - 1} conflict${count > 2 ? "s" : ""}`,
            onchange: (e) => (all = Boolean(e.target.checked)),
          }
        : undefined,
    ].filter(Boolean),
    agree: {
      content: "Replace",
      onclick(e) {
        choice = "replace"
        e.preventDefault()
        e.stopPropagation()
        e.target.closest("ui-dialog").close(true)
      },
    },
    afterAgree: {
      tag: "button",
      content: "Keep both",
      onclick(e) {
        choice = "keep"
        e.stopPropagation()
        e.target.closest("ui-dialog").close(true)
      },
    },
    decline: "Skip",
  })

  if (!res?.detail?.ok) choice = "skip"
  return { choice, all }
}

/**
 * @param {{ from?: string, to: string }[]} items destinations ending in "/"
 * are folders
 * @param {{ onReplace?: (to: string) => any }} [options]
 * @returns {Promise<{ from?: string, to: string, replace: boolean }[]>}
 * the items to process (skipped ones are removed, "keep both" ones renamed)
 */
export async function resolveConflicts(items, options) {
  const conflicts = items.filter(
    ({ from, to }) => strip(to) !== (from && strip(from)) && fileIndex.has(strip(to)),
  )

  const out = []
  let remembered
  let remaining = conflicts.length

  for (const item of items) {
    if (!conflicts.includes(item)) {
      out.push({ ...item, replace: false })
      continue
    }

    const answer = remembered ?? (await ask(item.to, remaining))
    if (answer.all) remembered = answer // "do this for the other conflicts"
    remaining--
    const { choice } = answer

    if (choice === "replace") {
      await options?.onReplace?.(item.to)
      out.push({ ...item, replace: true })
    } else if (choice === "keep") {
      const to = incrementFilename(strip(item.to))
      out.push({ ...item, to: isDir(item.to) ? `${to}/` : to, replace: false })
    }
  }

  return out
}
