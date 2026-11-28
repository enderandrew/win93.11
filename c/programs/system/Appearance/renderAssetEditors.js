import "../../../../42/ui/layout/repeater.js"
import "../../../../42/ui/media/icon.js"
import { render } from "../../../../42/api/gui/render.js"
import { themesManager } from "../../../../42/api/os/managers/themesManager.js"
import { iconsManager } from "../../../../42/api/os/managers/iconsManager.js"
import { folderPicker } from "../../../../42/ui/desktop/explorer.js"
import { cssVar } from "../../../../42/lib/cssom/cssVar.js"
import { scrapeCSSUrls } from "../../../../42/lib/cssom/scrapeCSSUrls.js"
import {
  CURSORS,
  getCursorSource,
} from "../../../../42/api/gui/applyCursorPolyfill.js"
import { loadArrayBuffer } from "../../../../42/api/load/loadArrayBuffer.js"
import { loadImage } from "../../../../42/api/load/loadImage.js"
import { decodeIco } from "../../../../42/formats/container/ICO.js"
import { parseAni } from "../../../../42/formats/container/ANI.js"
import { ensureURL } from "../../../../42/api/os/ensureURL.js"
import { encodePath } from "../../../../42/api/encodePath.js"
import { playSound, stopSound } from "../../../../42/api/os/systemSounds.js"
import { toast } from "../../../../42/ui/layout/toast.js"

const SOUNDS = [
  "Default",
  "SystemStart",
  "SystemExit",
  "SystemStartMenu",
  "SystemHand",
  "SystemQuestion",
  "SystemExclamation",
  "SystemAsterisk",
  "SystemNotification",
  "EmptyRecycleBin",
  "Navigating",
  "MenuPopup",
  "MenuCommand",
  "Open",
  "Close",
  "Maximize",
  "Minimize",
  "RestoreDown",
  "RestoreUp",
]
const ICONS = [
  "places/desktop",
  "places/folder",
  "places/user-home",
  "places/user-trash",
  "devices/computer",
  "apps/generic",
]

/** Resolve a CSS URL or quoted theme asset path. */
export function assetPath(value) {
  return (
    scrapeCSSUrls(value, { includeEmbedded: true })[0] ??
    value.trim().replaceAll(/^["']|["']$/g, "")
  )
}

/** Serialize a filesystem path as a CSS URL. */
export function assetURL(path) {
  return `url(${JSON.stringify(encodePath(path))})`
}

async function cursorPreview(canvasEl, path, signal) {
  if (signal.aborted) return
  const context = canvasEl.getContext("2d")
  context.clearRect(0, 0, canvasEl.width, canvasEl.height)
  if (!path) {
    context.font = "9px sans-serif"
    context.fillStyle = getComputedStyle(canvasEl).color
    context.fillText("System", 0, canvasEl.height / 2 + 3)
    return
  }
  try {
    if (/\.(?:ani|cur|ico)$/i.test(path)) {
      const bytes = new Uint8Array(await loadArrayBuffer(path))
      if (signal.aborted) return
      const ani = /\.ani$/i.test(path) ? parseAni(bytes) : undefined
      const frames = await Promise.all(
        (ani?.images ?? [bytes]).map(
          async (data) => (await decodeIco(data))[0].imageData,
        ),
      )
      if (signal.aborted) return
      let step = 0
      let timer
      const draw = () => {
        if (signal.aborted) return
        const frame = frames[ani?.seq?.[step] ?? step]
        context.clearRect(0, 0, canvasEl.width, canvasEl.height)
        context.putImageData(
          frame,
          Math.floor((canvasEl.width - frame.width) / 2),
          Math.floor((canvasEl.height - frame.height) / 2),
        )
        if (!ani) return
        const delay = ((ani.rate?.[step] ?? ani.metadata.iDispRate) * 1000) / 60
        step = (step + 1) % (ani.seq?.length ?? frames.length)
        timer = setTimeout(draw, delay)
      }
      signal.addEventListener("abort", () => clearTimeout(timer), {
        once: true,
      })
      draw()
    } else {
      const image = await loadImage(path)
      if (!signal.aborted) {
        context.drawImage(image, 0, 0, canvasEl.width, canvasEl.height)
      }
    }
  } catch {
    if (!signal.aborted) canvasEl.title = "Preview unavailable"
  }
}

const pathFor = (name) =>
  scrapeCSSUrls(
    themesManager.current?.properties[`--cursor-${name}`] ??
      getCursorSource(name),
  )[0] ?? ""

/** Create cursor, sound, and icon editors sharing the app's mutation transaction. */
export function createAssetEditors({ change, signal }) {
  let cursor = "default"
  let previews = []
  let previewController
  const stopCursors = () => {
    previewController?.abort()
    previewController = undefined
    previews = []
  }
  let audio
  let playingEl
  let playingPictoEl
  const stopAudio = () => {
    audio?.controller.abort()
    if (audio?.node) stopSound(audio.node)
    audio = undefined
    if (playingEl) {
      playingPictoEl.value = "play"
      playingEl.title = `Play ${playingEl.dataset.sound}`
      playingEl.ariaLabel = `Play ${playingEl.dataset.sound}`
      playingEl = undefined
      playingPictoEl = undefined
    }
  }
  signal.addEventListener(
    "abort",
    () => {
      stopCursors()
      stopAudio()
    },
    { once: true },
  )

  function renderCursors(el) {
    if (signal.aborted) return
    let selectedEl
    let editorEl
    stopCursors()
    previewController = new AbortController()
    const previewSignal = previewController.signal
    previews = []
    previewSignal.addEventListener(
      "abort",
      () => {
        for (const preview of previews) preview.controller.abort()
      },
      { once: true },
    )
    const preview = (name, size = 48, editor = false) => ({
      tag: ".shrink.self-center",
      content: {
        // tag: "canvas.block.pattern-checkerboard-dark",
        tag: "canvas.block",
        width: size,
        height: size,
        role: "img",
        aria: { label: `${name} cursor preview` },
        created: (canvasEl) => {
          const controller = new AbortController()
          previews.push({ name, canvasEl, controller, editor })
          cursorPreview(canvasEl, pathFor(name), controller.signal)
        },
      },
    })
    const renderEditor = () => {
      for (const preview of previews.filter((item) => item.editor)) {
        preview.controller.abort()
      }
      previews = previews.filter((item) => !item.editor)
      editorEl.replaceChildren()
      render(
        {
          tag: "fieldset.shrink",
          label: `Cursor: ${cursor}`,
          content: {
            tag: ".cols.gap-xs.ma-t-false",
            content: [
              {
                tag: ".shrink.inset.pattern-checkerboard-dark",
                content: preview(cursor, 48, true),
              },
              {
                tag: ".rows.grow.gap-xs",
                content: [
                  {
                    tag: "ui-pathpicker.shrink",
                    aria: { label: `${cursor} cursor file` },
                    accept: ".cur,.ani,image/*",
                    value: pathFor(cursor),
                    oninput: async (e) => {
                      const name = cursor
                      const path = e.currentTarget.value
                      await change(
                        `--cursor-${name}`,
                        path ? `${assetURL(path)}, ${name}` : name,
                      )
                      if (previewSignal.aborted || signal.aborted) return
                      for (const preview of previews) {
                        if (preview.name !== name) continue
                        preview.controller.abort()
                        preview.controller = new AbortController()
                        cursorPreview(
                          preview.canvasEl,
                          path,
                          preview.controller.signal,
                        )
                      }
                    },
                  },
                  {
                    tag: `div.grow.inset.pattern-checkerboard-dark.center-content.txt-center.cursor-${cursor}`,
                    style: { color: "#fff" },
                    content: "Move the pointer here to preview",
                  },
                ],
              },
            ],
          },
        },
        editorEl,
      )
    }
    el.replaceChildren()
    render(
      {
        tag: ".rows.gap-xs.ma-xxs.fit",
        content: [
          {
            tag: ".shrink",
            created: (el) => {
              editorEl = el
              renderEditor()
            },
          },
          {
            tag: ".grow.relative",
            content: {
              tag: ".fit.scroll-auto.inset",
              content: {
                tag: "div.grid-4",
                role: "group",
                aria: { label: "Cursors" },
                content: CURSORS.map((name) => ({
                  tag: "button.rows.pa-xs",
                  aria: { pressed: name === cursor },
                  label: [preview(name, 32), { tag: "span", content: name }],
                  created: (el) => {
                    if (name === cursor) selectedEl = el
                    el.title = name
                  },
                  onpointerdown: (e) => {
                    if (e.button === 0) e.preventDefault()
                  },
                  action: (e) => {
                    if (cursor === name) return
                    selectedEl.ariaPressed = "false"
                    selectedEl = e.currentTarget
                    selectedEl.ariaPressed = "true"
                    cursor = name
                    renderEditor()
                  },
                })),
              },
            },
          },
        ],
      },
      el,
    )
  }

  function renderSounds(el) {
    stopAudio()
    const names = new Set(SOUNDS)
    const styles = getComputedStyle(document.documentElement)
    for (const key of styles) {
      if (key.startsWith("--Sound-")) names.add(key.slice(8))
    }
    el.replaceChildren()
    render(
      {
        tag: ".datatable.ma-xs.fit",
        content: {
          tag: "table.striped.w-full",
          content: [
            [
              { tag: "th", content: "Event" },
              { tag: "th", content: "Sound" },
              { tag: "th", title: "Preview" },
            ],
            ...[...names].map((name) => {
              const property = `--Sound-${name}`
              const path = assetPath(cssVar.get(property))
              const id = `appearance-sound-${name}`
              let pickerEl
              let playEl
              let playPictoEl
              return [
                {
                  tag: "label",
                  for: id,
                  content: name.replaceAll(/([a-z])([A-Z])/g, "$1 $2"),
                },
                {
                  tag: "ui-pathpicker",
                  id,
                  accept: "audio/*",
                  value: path,
                  created: (el) => {
                    pickerEl = el
                  },
                  oninput: () => {
                    stopAudio()
                    playEl.disabled = !pickerEl.value
                    change(
                      property,
                      pickerEl.value ? assetURL(pickerEl.value) : '""',
                    )
                  },
                },
                {
                  tag: "button",
                  content: {
                    tag: "ui-picto",
                    value: "play",
                    created: (el) => {
                      playPictoEl = el
                    },
                  },
                  title: `Play ${name}`,
                  aria: { label: `Play ${name}` },
                  dataset: { sound: name },
                  disabled: !path,
                  created: (el) => {
                    playEl = el
                  },
                  action: async () => {
                    const wasPlaying = playingEl === playEl
                    stopAudio()
                    if (wasPlaying) return
                    playingEl = playEl
                    playingPictoEl = playPictoEl
                    playPictoEl.value = "stop"
                    playEl.title = `Stop ${name}`
                    playEl.ariaLabel = `Stop ${name}`
                    const playback = { controller: new AbortController() }
                    audio = playback
                    try {
                      const src = await ensureURL(encodePath(pickerEl.value), {
                        signal: playback.controller.signal,
                      })
                      if (audio !== playback || signal.aborted) return
                      const finish = () => {
                        if (audio === playback) stopAudio()
                      }
                      const player = playSound(src, {
                        onError: (err) => {
                          if (audio !== playback) return
                          finish()
                          toast(err)
                        },
                      })
                      playback.node = player
                      player.mediaElement.addEventListener("ended", finish, {
                        signal: playback.controller.signal,
                        once: true,
                      })
                      player.mediaElement.addEventListener("error", finish, {
                        signal: playback.controller.signal,
                        once: true,
                      })
                    } catch (err) {
                      const cancelled = playback.controller.signal.aborted
                      if (audio === playback) stopAudio()
                      if (!cancelled) toast(err)
                    }
                  },
                },
              ]
            }),
          ],
        },
      },
      el,
    )
  }

  const updateSets = (items) =>
    change(
      "--icons",
      items.map((path) => JSON.stringify(path)).join(", ") || '""',
    )

  function renderIcons(el) {
    const preferred =
      cssVar
        .get("--icons")
        .match(/"(?:[^"\\]|\\.)*"|'[^']*'/g)
        ?.map((path) => path.slice(1, -1))
        .filter(Boolean) ?? []
    const theme = themesManager.current
    const customized =
      Object.hasOwn(theme?.config.properties ?? {}, "--icons") ||
      (themesManager.value.overrides.icons === false &&
        Object.hasOwn(themesManager.value.slotValues.icons ?? {}, "--icons"))
    const sets =
      preferred.length > 0 || customized
        ? preferred
        : [...iconsManager.value.icons].reverse()
    const names = new Set(ICONS)
    for (const key of Object.keys(themesManager.current?.properties ?? {})) {
      if (key.startsWith("--icon--")) {
        names.add(key.slice(8).replaceAll("__", "/"))
      }
    }
    el.replaceChildren()
    render(
      {
        tag: ".rows.gap-xs.ma-xxs.fit",
        content: [
          {
            // tag: "fieldset.rows.gap-xs.shrink",
            tag: "fieldset.rows.gap-xs.grow",
            label: "Icon sets",
            title:
              "Highest priority first. Missing icons fall back to the next set, then built-in icons.",
            content: [
              {
                tag: "ui-repeater",
                title: "Alt+Up/Down: reorder. F2: edit path. Delete: remove.",
                aria: { label: "Icon set preference" },
                content: sets,
                sortable: true,
                // actions: "bottom",
                // actions: "top",
                actions: "items",
                onAdd: async () => {
                  const result = await folderPicker({})
                  return result.ok ? result.directory : false
                },
                onEdit: async (path) => {
                  const result = await folderPicker({ path })
                  return result.ok ? result.directory : false
                },
                onRemove: () => true,
                onChange: updateSets,
              },
            ],
          },
          // {
          //   tag: "fieldset.rows.grow",
          //   label: "Individual icons",
          //   content: {
          //     tag: ".grow.relative",
          //     content: {
          //       tag: ".datatable.fit",
          //       content: {
          //         tag: "table.striped.w-full",
          //         content: [...names].map((name) => {
          //           const property = `--icon--${name.replaceAll("/", "__")}`
          //           const id = `appearance-icon-${name.replaceAll("/", "-")}`
          //           return [
          //             { tag: "ui-icon", picto: name, compact: true },
          //             {
          //               tag: "label",
          //               for: id,
          //               title: name,
          //               content:
          //                 {
          //                   "places/desktop": "Desktop",
          //                   "places/folder": "Folder",
          //                   "places/user-home": "Home",
          //                   "places/user-trash": "Trash",
          //                   "devices/computer": "Computer",
          //                   "apps/generic": "Application",
          //                 }[name] ?? name,
          //             },
          //             {
          //               tag: "ui-pathpicker",
          //               id,
          //               accept: "image/*,.ico",
          //               value: assetPath(cssVar.get(property)),
          //               oninput: (e) =>
          //                 change(
          //                   property,
          //                   e.currentTarget.value
          //                     ? assetURL(e.currentTarget.value)
          //                     : '""',
          //                 ),
          //             },
          //           ]
          //         }),
          //       },
          //     },
          //   },
          // },
        ],
      },
      el,
    )
  }

  return { renderCursors, renderSounds, renderIcons, stopAudio, stopCursors }
}
