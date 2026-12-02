// File / folder Properties dialog: real information plus a verdict nobody
// asked for.

import "../../layout/tabs.js"
import { dialog, alert } from "../../layout/dialog.js"
import { fileIndex } from "../../../api/fileIndex.js"
import { fs } from "../../../api/fs.js"
import { getIconFromPath } from "../../../api/os/managers/iconsManager/getIconFromPath.js"
import { bytesize } from "../../../lib/type/binary/bytesize.js"
import { getBasename } from "../../../lib/syntax/path/getBasename.js"
import { getDirname } from "../../../lib/syntax/path/getDirname.js"
import { decodeDesktopEntry, isShortcutPath } from "../../../api/os/decodeDesktopEntry.js"

export const pick = (list, seed) => list[Math.abs(seed) % list.length]
export const hash = (str) => {
  let h = 0
  for (const c of str) h = (Math.imul(h, 31) + c.codePointAt(0)) | 0
  return h
}

// MARK: verdicts

const BY_EXT = {
  "7z": ["Seven zips. One for each deadly sin."],
  aac: ["An audio file that probably makes an AAAACK! sound. Probably."],
  ac3: ["A Dolby audio file. You owe them a nickel for looking at this file."],
  ai: ["Adobe Illustrator vector graphics that I don't currently supported."],
  aiff: ["Apple umcompressed lossless audio file. They say lossless but I lost my iPod somwhere."],
  amr: ["Adaptive Multi-Rate for compressing human speech. Though some speakers aren't adaptive in their arguments."],
  au: ["Simple audio format invented by Sun. I miss the old Sun Microsystems."],
  avi: ["An older video file format. Probably someone get hit in the nuts."],
  bat: ["@ECHO OFF and hope for the best."],
  bmp: ["A bitmap. Uncompressed, like your feelings."],
  bytebeat: ["Math that makes noise."],
  com: ["A .COM file from before .com meant money."],
  css: ["Cascading Style Sheets. Mostly !important."],
  csv: ["Imagine Excel 1893."],
  desktop: ["A shortcut. It's a pointer to somewhere better."],
  divx: ["Who still owns a DIVX player?"],
  dll: ["Hell is other DLLs."],
  doc: ["An older Word document. Clippy can give you a history lesson."],
  docx: ["A modern Word document. Are you trying to do real work in Windows 93.11?"],
  epub: ["A digital book. Back in 93 people still read books."],
  exe: ["Definitely not a virus.", "Run it. What could go wrong?"],
  flac: ["I did not say you can give me any flac."],
  flv: ["Flash video file. A video of someone flashing you."],
  gif: ["It's pronounced GIF.", "It moves. Or it doesn't. Schrödinger's GIF.", "GIF brand peanut butter."],
  html: ["Hypertext. Very excitable text."],
  ini: ["Settings. Do not touch. Touch."],
  iso: ["A whole disc in a file. Very spacious."],
  jpeg: ["It is a JPEG file. The extra E is for Excellence."],
  jpg: ["It is a JPG file. What more do you need to know?", "Contains pixels. Some of them are nice."],
  js: ["JavaScript. It works on my machine.", "Semicolons optional, regrets mandatory."],
  json5: ["JSON, but it went to art school."],
  json: ['{"opinion": null}'],
  log: ["A diary, written by a computer, about you."],
  m4a: ["Audio-only MPEG-4. The video portion you're missing out on was really great. Amazing."],
  md: ["Markdown. Like text, but with ambition."],
  mid: ["MIDI: the sound of 1993."],
  mka: ["From the Matroska multimedia family. Look them up on Ancestry.com"],
  mkv: ["From the Matroska multimedia family. Look them up on Ancestry.com"],
  mod: ["Tracker music. Respect."],
  mov: ["When the whole world tell you to move, your job is to plant yourself life a tree bside the river of truth, and the whole world. No, YOU move."],
  mp3: ["Sounds like music.", "Bitrate: yes."],
  mp4: ["Moving pictures. Talkies, even."],
  mpg: ["Is it MPEG-1 or the sequel? Which one have the higher Rotten Tomatoes score?"],
  odf: ["Great for long time archival storage as an open format. Too bad no one knows about it."],
  odp: ["Great for long time archival storage as an open format. Too bad no one knows about it."],
  ods: ["Great for long time archival storage as an open format. Too bad no one knows about it."],
  ogg: ["You can try to oggle this file, but it is audio only and hard to see."],
  otf: ["Open font format. Closed fonts aren't open at this hour."],
  pdf: ["Portable Document Format. Not portable, barely a document."],
  piskel: ["Piskel is a great sprite editor. It can only edit great sprites, not bad ones."],
  png: ["A PNG. Lossless, unlike your arguments."],
  ppt: ["This is an older presentation file format. Update your slides."],
  pptx: ["Next slide, please."],
  psd: ["Windows 93.11 can open a Photoshop file? Color me impressed."],
  ra: ["RealAudio. Not really real anymore."],
  rar: ["Your 40-day WinRAR trial expired in 2003."],
  rrf: ["RTFM if you want to know what an RTF is."],
  svg: ["Infinitely scalable. Infinitely smug."],
  swf: ["Flash. Forever in our hearts, banned from our browsers."],
  tar: ["What in tar-nation? Seriously, what is in this tar archive?"],
  tiff: ["Tiff. A small argument."],
  ttf: ["A font. Comic Sans, probably."],
  txt: ["Words. Possibly in the right order."],
  voc: ["Creative files that sound best on a Sound Blaster."],
  wad: ["A Doom file. Does Windows 93.11 run Doom? EVERYTHING runs Doom."],
  wav: ["Waveform audio. Wavy.", "Do the wave in a stadium. Or don't."],
  webm: ["A video, in a format your grandma's VCR can't play."],
  webp: ["Everyone should use it online and most people don't yet. But I'm still stuck in 1993."],
  wma: ["This audio format won't be invented until 1999. You can then party like it is 1999 by listening to that wma music file."],
  wmv: ["Built-in DRM! Isn't that swell!"],
  woff: ["A font file for dog noises."],
  xls: ["An older spreadsheet code. But it checks out, sir."],
  xlsx: ["A spreadsheet. Cell C4 is lying."],
  xml: ["As a mark-up language, it is never marked-down for sale."],
  xsd: ["As a mark-up language, it is never marked-down for sale."],
  zip: ["A file full of files. Fileception."],
}

const BY_MIME = {
  image: ["It is a picture. Look at it.", "Worth roughly a thousand words."],
  audio: ["It makes sounds when asked nicely."],
  video: ["Pictures that move. Witchcraft."],
  text: ["Letters, arranged.", "Text. Read it yourself."],
  font: ["Letters' clothes."],
  application: ["A file. It does file things."],
}

const GENERIC = [
  "It's a file. Files are like that.",
  "We looked at it. It looked back.",
  "Contains 0% cholesterol.",
]

export function verdictFor(path, infos, { size, count } = {}) {
  const seed = hash(path)
  if (path === "/trash/" || path === "/trash") return "Things you gave up on."
  if (path.endsWith("/")) {
    if (count === 0) return "Empty. Like a folder with no files in it."
    if (!Number.isFinite(count)) return "Contains things. Open Properties for a census."
    return `Contains ${count} item${count === 1 ? "" : "s"} and ${pick(
      ["1 existential dread", "a faint smell of 1997", "no regrets", "a hidden .DS_Store, probably", "several bad decisions"],
      seed,
    )}.`
  }
  if (size === 0) return "0 bytes of pure potential."
  const ext = (infos?.ext ?? "").replace(/^\./, "").toLowerCase()
  if (BY_EXT[ext]) return pick(BY_EXT[ext], seed)
  const type = infos?.mime?.type ?? infos?.mimetype?.split("/")[0]
  if (BY_MIME[type]) return pick(BY_MIME[type], seed)
  return pick(GENERIC, seed)
}

export const NONSENSE = [
  ["Bitrate", "yes"],
  ["Color depth", "deep"],
  ["Vibe", "immaculate"],
  ["Compression", "emotional"],
  ["Encoding", "UTF-8-ish"],
  ["Author", "a computer"],
  ["Rating", "★★★★☆ (would open again)"],
  ["Copyright", "© 1993 nobody"],
  ["Dimensions", "3D, viewed in 2D"],
  ["Haunted", "unclear"],
  ["Calories", "0 kcal"],
  ["Tags", "#file #blessed"],
]

// MARK: data

function times(path) {
  const desc = fileIndex.get(path.endsWith("/") ? path.slice(0, -1) : path)
  if (Array.isArray(desc) && desc[2] && typeof desc[2] === "object") return desc[2]
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
})

function formatTime(ms, fallback = "Before time began") {
  return Number.isFinite(ms) ? dateFormat.format(new Date(ms)) : fallback
}

function size(n) {
  if (!Number.isFinite(n)) return "Unknown (it's shy)"
  if (n < 1000) return `${n} byte${n === 1 ? "" : "s"}`
  return `${bytesize(n)} (${n.toLocaleString()} bytes)`
}

async function measure(paths) {
  let bytes = 0
  let files = 0
  let folders = 0
  const list = []
  for (const path of paths) {
    if (path.endsWith("/")) {
      folders++
      try {
        fileIndex.readDir(path, { absolute: true, recursive: true, includeDirs: true }, (p, isDir) => {
          if (isDir || p.endsWith("/")) folders++
          else list.push(p)
        })
      } catch {}
    } else list.push(path)
  }
  files = list.length
  // reading thousands of blobs takes a while: cap it
  const sample = list.slice(0, 2000)
  const sizes = await Promise.all(
    sample.map((p) =>
      fs.open(p).then(
        (blob) => blob?.size ?? 0,
        () => 0,
      ),
    ),
  )
  for (const s of sizes) bytes += s
  return { bytes, files, folders, partial: list.length > sample.length }
}

// MARK: dialog

function row(label, value) {
  return [
    { tag: "th.txt-left.pa-r.font-normal", content: label },
    { tag: "td", content: value },
  ]
}

export async function getPropertiesData(selection, { preview = false } = {}) {
  const paths = [selection].flat().filter(Boolean)
  if (paths.length === 0) return

  const single = paths.length === 1 ? paths[0] : undefined
  const isFolder = single?.endsWith("/")
  const infos = single ? await getIconFromPath(single, "32x32").catch(() => undefined) : undefined
  const stats = preview ? { bytes: undefined, files: undefined, folders: undefined, partial: false } : await measure(paths)

  // for a folder: how full the disk it lives on really is (the browser's
  // storage for this site, the only disk there is)
  let disk
  if (isFolder && !preview) {
    try {
      const { usage, quota } = await navigator.storage.estimate()
      if (usage !== undefined && quota) {
        const percent = Math.max(0, Math.min(100, Math.round((usage / quota) * 100)))
        disk = `${bytesize(usage)} used of ${bytesize(quota)} (${percent}% full)`
      }
    } catch {}
  }
  // Stored local blobs and ordinary shortcuts can report their size without
  // fetching arbitrary remote media or walking a folder tree.
  if (preview && single && !isFolder && (Array.isArray(fileIndex.get(single)) || (isShortcutPath(single) && !fileIndex.isLink(single)))) {
    try { stats.bytes = (await fs.open(single))?.size } catch {}
  }
  const t = single ? times(single) : undefined

  const name = single ? getBasename(isFolder ? single.slice(0, -1) : single) || "/" : `${paths.length} items`
  const location = single ? getDirname(isFolder ? single.slice(0, -1) : single) || "/" : getDirname(paths[0])

  let target
  let webShortcut = false
  if (isShortcutPath(single)) {
    const ini = await decodeDesktopEntry(single).catch(() => undefined)
    target = ini?.Exec ?? ini?.URL
    webShortcut = !ini?.Exec && Boolean(ini?.URL)
  }

  let typeLabel = "Several things"
  if (single) {
    typeLabel = isFolder
      ? "File Folder"
      : webShortcut
        ? "Internet Shortcut (opens in Cat Explorer)"
        : isShortcutPath(single)
        ? "Shortcut"
        : `${(infos?.ext ?? "").replace(/^\./, "").toUpperCase() || "Mysterious"} File${infos?.mimetype ? ` (${infos.mimetype})` : ""}`
  }

  const verdict = single
    ? verdictFor(single, infos, {
        size: isFolder ? undefined : stats.bytes,
        count: isFolder ? stats.files + stats.folders - 1 : undefined,
      })
    : `${paths.length} things, all equally special.`

  const hidden = single ? getBasename(isFolder ? single.slice(0, -1) : single).startsWith(".") : false

  return { paths, single, isFolder, infos, stats, disk, t, name, location, target, typeLabel, verdict, hidden }
}

// Passive previews do not enumerate directory trees or fetch entire files.
export async function getPropertiesPreview(path) {
  const data = await getPropertiesData(path, { preview: true })
  if (!data) return
  const {name, infos, typeLabel, location, target, t, verdict, hidden, isFolder, stats} = data
  return { name, image: infos?.image, verdict, rows: [
    ["Type", typeLabel], ["Location", location], ...(target ? [["Target", target]] : []),
    [isFolder ? "Contents" : "Size", Number.isFinite(stats.bytes) ? size(stats.bytes) : "Open Properties to measure"],
    ["Created", formatTime(t?.b)], ["Modified", formatTime(t?.m)],
    ["Accessed", formatTime(t?.a, "Never. Nobody visits.")], ["Hidden", hidden ? "Yes" : "No"],
  ] }
}

export async function showProperties(selection) {
  const data = await getPropertiesData(selection)
  if (!data) return
  const { paths, single, isFolder, infos, stats, disk, t, name, location, target, typeLabel, verdict, hidden } = data
  const general = {
    tag: ".rows.gap.pa",
    content: [
      {
        tag: ".cols.items-center.gap",
        content: [
          infos?.image ? { tag: "img", src: infos.image, width: 32, height: 32, draggable: false } : undefined,
          { tag: "strong.truncate", content: name },
        ].filter(Boolean),
      },
      { tag: "hr.w-full" },
      {
        tag: "table",
        content: [
          row("Type:", typeLabel),
          row("Location:", location),
          target ? row("Target:", target) : undefined,
          row("Size:", size(stats.bytes) + (stats.partial ? " (at least)" : "")),
          isFolder || !single
            ? row("Contains:", `${stats.files} Files, ${Math.max(0, stats.folders - (isFolder ? 1 : 0))} Folders`)
            : undefined,
          disk ? row("Disk:", disk) : undefined,
        ].filter(Boolean),
      },
      { tag: "hr.w-full" },
      single
        ? {
            tag: "table",
            content: [
              row("Created:", formatTime(t?.b)),
              row("Modified:", formatTime(t?.m)),
              row("Accessed:", formatTime(t?.a, "Never. Nobody visits.")),
            ],
          }
        : undefined,
      single ? { tag: "hr.w-full" } : undefined,
      {
        tag: ".cols.gap",
        content: [
          "Attributes:",
          {
            tag: "checkbox",
            label: "Read-only",
            checked: false,
            onchange: async (e) => {
              e.target.checked = false
              await alert("Nothing in Windows 93.11 is read-only. Not even this checkbox.", { icon: "info" })
            },
          },
          {
            tag: "checkbox",
            label: "Hidden",
            checked: hidden,
            disabled: !single || single === "/",
            onchange: async (e) => {
              const want = e.target.checked
              const base = getBasename(isFolder ? single.slice(0, -1) : single)
              const dir = getDirname(isFolder ? single.slice(0, -1) : single)
              const next = want ? `.${base}` : base.replace(/^\.+/, "")
              if (!next || next === base) return
              const to = `${dir === "/" ? "" : dir}/${next}`
              if (fileIndex.has(to)) {
                e.target.checked = !want
                await alert(`“${next}” already exists.`, { icon: "error" })
                return
              }
              await fileIndex.move(isFolder ? single.slice(0, -1) : single, to)
              dialogEl.close()
            },
          },
        ],
      },
      { tag: "hr.w-full" },
      { tag: "p.ma-0", content: { tag: "em", content: verdict } },
    ].filter(Boolean),
  }

  const seed = hash(single ?? paths.join())
  const details = {
    tag: ".pa",
    content: {
      tag: "table",
      content: [
        row("Name:", name),
        ...Array.from({ length: 5 }, (_, i) => NONSENSE[(Math.abs(seed) + i * 5) % NONSENSE.length]).map(
          ([k, v]) => row(`${k}:`, v),
        ),
      ],
    },
  }

  const dialogEl = await dialog({
    label: `${name} Properties`,
    picto: "info",
    width: 360,
    height: 440,
    maximizable: false,
    minimizable: false,
    resizable: false,
    class: { "ui-dialog-properties": true },
    content: {
      tag: ".rows.fit",
      content: [
        {
          tag: "ui-tabs",
          content: [
            { label: "General", content: general },
            { label: "Details", content: details },
          ],
        },
        {
          tag: "footer.cols.gap-xs.pa-xs.justify-end",
          content: [
            { tag: "button", content: "OK", autofocus: true, onclick: () => dialogEl.close(true) },
            { tag: "button", content: "Cancel", onclick: () => dialogEl.close() },
            {
              tag: "button",
              content: "Apply",
              onclick: (e) => {
                e.target.textContent = "Applied ✓"
                e.target.disabled = true
              },
            },
          ],
        },
      ],
    },
  })

  return dialogEl
}

showProperties.meta = {
  label: "Properties",
  picto: "info",
  shortcut: "Alt+Enter",
}
