import "../../../../42/ui/layout/tabs.js"
import "../../../../42/ui/control/combobox.js"
import "../../../../42/ui/control/pathpicker.js"
import "../../../../42/ui/control/colorpicker.js"
import { fileIndex } from "../../../../42/api/fileIndex.js"
import { render } from "../../../../42/api/gui/render.js"
import { themesManager } from "../../../../42/api/os/managers/themesManager.js"
import { getStemname } from "../../../../42/lib/syntax/path/getStemname.js"
import { untilNextRepaint } from "../../../../42/lib/timing/untilNextRepaint.js"
import { toast } from "../../../../42/ui/layout/toast.js"
import { cssVar } from "../../../../42/lib/cssom/cssVar.js"
import { History } from "../../../../42/lib/structure/History.js"
import {
  renderWallpaperEditor,
  syncWallpaper,
} from "./renderWallpaperEditor.js"
import { getExtname } from "../../../../42/lib/syntax/path/getExtname.js"
import { createAssetEditors } from "./renderAssetEditors.js"

/** Render the live Appearance editor and its reversible theme session. */
export async function renderApp(app) {
  await themesManager.ready
  const themes = Object.fromEntries(
    fileIndex
      .glob("**/*.theme.css")
      .filter((path) => !path.endsWith("/jquery-ui.theme.css"))
      .map((path) => [getStemname(path).replace(".theme", ""), path]),
  )
  const history = new History({ limit: 100 })
  let crtDraft
  let settingsEl
  let selectEl
  let colorsEl
  let colorPickerEls = []
  let wallpaperEl
  let overridesEl
  let cursorsEl
  let soundsEl
  let iconsEl
  let undoEl
  let redoEl
  let queue = Promise.resolve()
  let restoring = false
  let closing = false
  let unsubscribe
  let applyingColors = false
  let colorUpdateQueued = false
  const pendingColors = new Map()
  function applyColors() {
    if (closing || colorUpdateQueued || pendingColors.size === 0) return
    colorUpdateQueued = true
    enqueue(async () => {
      await untilNextRepaint()
      const theme = themesManager.current
      const colors = [...pendingColors]
      pendingColors.clear()
      applyingColors = true
      try {
        for (const [property, { value, theme: sourceTheme }] of colors) {
          if (sourceTheme === theme) {
            themesManager.updateCurrentProperty(property, value)
          }
        }
        if (colors.some(([, item]) => item.theme === theme)) {
          await theme?.applyProperties()
        }
      } finally {
        applyingColors = false
      }
    }).finally(() => {
      colorUpdateQueued = false
      if (!closing && pendingColors.size > 0) applyColors()
    })
  }
  app.signal.addEventListener(
    "abort",
    () => {
      closing = true
      pendingColors.clear()
      unsubscribe?.()
    },
    { once: true },
  )

  function updateHistoryButtons() {
    undoEl.disabled = !history.canUndo()
    redoEl.disabled = !history.canRedo()
  }

  function record() {
    if (restoring || closing) return
    const state = themesManager.captureAppearanceState()
    if (JSON.stringify(state) !== JSON.stringify(history.current())) {
      history.add(state)
    }
    updateHistoryButtons()
  }

  function enqueue(action) {
    queue = queue
      .then(async () => {
        if (closing) return
        await action()
      })
      .catch((err) => toast(err))
    return queue
  }

  function change(property, value) {
    return enqueue(async () => {
      const theme = themesManager.updateCurrentProperty(property, value)
      await theme?.applyProperties()
      if (property === "--desktop-bg") syncWallpaper()
    })
  }
  const assets = createAssetEditors({ signal: app.signal, change })
  let scheme
  let tabsEl
  let activeTab = 0
  const renderedTabs = new Set()

  function renderActiveEditor() {
    const theme = themesManager.current
    if (!theme || closing) return
    const editors = {
      1: [wallpaperEl, (el) => renderWallpaperEditor(el, change)],
      3: [cursorsEl, assets.renderCursors],
      4: [soundsEl, assets.renderSounds],
      5: [iconsEl, assets.renderIcons],
    }
    const editor = editors[activeTab]
    if (!editor) return
    if (renderedTabs.has(activeTab)) return
    editor[1](editor[0])
    renderedTabs.add(activeTab)
  }

  function updateColors() {
    const colors = [...colorPickerEls].map((item) => {
      const { property } = item.dataset
      return property ? cssVar.get(property) : undefined
    })
    for (const [index, item] of [...colorPickerEls].entries()) {
      if (colors[index] !== undefined) {
        item.setValue(colors[index], { silent: true })
      }
    }
  }

  const changed = () => {
    renderedTabs.clear()
    if (!applyingColors) updateColors()
    record()
    if (scheme !== themesManager.current?.config.scheme) {
      enqueue(() => refresh(true))
    }
  }

  async function refresh(preserveSettings = false) {
    const theme = themesManager.current
    if (!theme || closing) return
    scheme = theme.config.scheme
    selectEl.setValue(theme.name, { dispatchChange: false })
    unsubscribe?.()
    theme.on("change", changed)
    unsubscribe = () => theme.off("change", changed)
    renderedTabs.clear()
    const plans = preserveSettings ? undefined : await theme.getThemePlans()
    if (closing) return
    if (!preserveSettings) {
      settingsEl.replaceChildren()
      if (plans?.settings) {
        render(
          {
            ...plans.settings,
            aria: { label: "Scheme", ...plans.settings.aria },
          },
          settingsEl,
        )
      }
      colorsEl.replaceChildren()
      if (plans?.colors) render(plans.colors, colorsEl)
      else {
        render(
          {
            tag: "p.ma-xs",
            content: "This theme does not expose editable colors.",
          },
          colorsEl,
        )
      }
      colorPickerEls = colorsEl.querySelectorAll("ui-colorpicker")
    }
    for (const item of overridesEl.elements) {
      item.checked = themesManager.value.overrides[item.name]
    }
    await untilNextRepaint()
    if (closing) return
    syncWallpaper()
    renderActiveEditor()
    updateHistoryButtons()
  }

  function preview(path, options) {
    return enqueue(async () => {
      unsubscribe?.()
      if (await themesManager.preview(path, options)) {
        await refresh()
        record()
      }
    })
  }

  function travel(direction) {
    return enqueue(async () => {
      const state = history[direction]()
      if (!state) return
      restoring = true
      unsubscribe?.()
      try {
        await themesManager.restoreAppearanceState(state)
        await refresh()
      } finally {
        restoring = false
        updateHistoryButtons()
      }
    })
  }

  app.on("decode", (fileAgent) => {
    if (getExtname(fileAgent.path) === ".theme") {
      preview(themes.windows9x, { scheme: fileAgent.path })
    }
  })

  app.ready.then(async () => {
    await tabsEl.ready
    activeTab = tabsEl.current
    themesManager.beginAppearanceSession()
    app.dialogEl.addEventListener(
      "ui:dialog.close",
      async (e) => {
        if (e.target !== app.dialogEl) return
        assets.stopAudio()
        assets.stopCursors()
        await queue
        closing = true
        unsubscribe?.()
        try {
          await (e.detail.ok
            ? themesManager.applyAppearanceSession()
            : themesManager.cancelAppearanceSession())
          if (e.detail.ok && crtDraft !== undefined && !globalThis.sys42?.safeMode && !globalThis.os?.safeMode) {
            const { setJuiceSetting } = await import("../../../../42/ui/desktop/shell/juice.js")
            setJuiceSetting("crt", crtDraft)
          }
          syncWallpaper()
        } catch (err) {
          toast(err)
        }
      },
      { signal: app.signal },
    )
    await preview(themesManager.current?.path ?? themesManager.value.current)
  })

  return {
    dialog: {
      footer: [
        {
          tag: "button.shrink",
          picto: "undo",
          title: "Undo the last appearance change",
          disabled: true,
          action: () => travel("undo"),
          created: (el) => {
            undoEl = el
          },
        },
        {
          tag: "button.shrink.ma-r-auto",
          picto: "redo",
          title: "Redo the last undone change",
          disabled: true,
          action: () => travel("redo"),
          created: (el) => {
            redoEl = el
          },
        },
        {
          tag: "button.ui-dialog__agree",
          content: "Save",
          title: "Save the previewed appearance",
          action: async () => {
            await queue
            app.dialogEl.close(true)
          },
        },
        {
          tag: "button.ui-dialog__decline",
          content: "Cancel",
          title: "Discard changes",
          action: () => app.dialogEl.close(),
        },
      ],
    },
    tag: "ui-tabs",
    created: (el) => {
      tabsEl = el
    },
    on: {
      "ui:tab-change": (e) => {
        if (activeTab === 3) {
          assets.stopCursors()
          renderedTabs.delete(3)
        }
        if (activeTab === 4) assets.stopAudio()
        activeTab = e.detail.index
        enqueue(() => renderActiveEditor())
      },
    },
    content: [
      {
        selected: true,
        label: "Theme",
        content: {
          tag: ".rows.grow.ma-xxs.gap-xs",
          content: [
            {
              tag: "ui-combobox",
              strict: true,
              aria: { label: "Theme" },
              content: Object.keys(themes),
              value: themesManager.current?.name,
              oninput: (e) => preview(themes[e.currentTarget.value]),
              created: (el) => {
                selectEl = el
              },
            },
            {tag:'button',content:'Theme packages… (close Appearance before importing)',onclick:()=>import('../../../../42/ui/desktop/shell/featureLinks.js').then(async m=>m.openSettings((await import('../../../../42/api/os.js')).os,'themes'))},
            {tag:'button',content:'Windows Editions…',onclick:()=>import('../../../../42/api/os.js').then(({os})=>os.exec('editions93'))},
            {
              tag: ".rows.shrink.gap-xs",
              created: (el) => {
                settingsEl = el
              },
            },
            {
              tag: "fieldset.grow._piled",
              title:
                "On the next theme or scheme switch, checked parts use the preset and unchecked parts keep their current values. Use Undo to recover edits.",
              label: "Overrides",
              content: {
                tag: ".split-2",
                content: [
                  "wallpaper",
                  "icons",
                  "colors",
                  "cursors",
                  "sounds",
                ].map((name) => ({
                  tag: "checkbox",
                  name,
                  checked: themesManager.value.overrides[name],
                })),
              },
              created: (el) => {
                overridesEl = el
              },
              oninput: () => {
                const overrides = Object.fromEntries(
                  [...overridesEl.elements].map((item) => [
                    item.name,
                    item.checked,
                  ]),
                )
                enqueue(async () => {
                  themesManager.setOverrides(overrides)
                  record()
                })
              },
            },
          ],
        },
      },
      {
        label: "Wallpaper",
        content: [
          {tag:'button',content:'Wallpaper slideshow / virtual desktops…',onclick:()=>import('../../../../42/ui/desktop/shell/featureLinks.js').then(async m=>m.openSettings((await import('../../../../42/api/os.js')).os,'wallpaper'))},
          {tag:'div',created:el=>{wallpaperEl=el}},
        ],
      },
      {
        label: "Colors",
        content: {
          tag: "div",
          created: (el) => {
            colorsEl = el
          },
          on: {
            selector: "ui-colorpicker",
            input: (e, target) => {
              const { property } = target.dataset
              if (!property) return
              pendingColors.set(property, {
                value: target.color.rgb,
                theme: themesManager.current,
              })
              applyColors()
            },
          },
        },
      },
      {
        label: "Cursors",
        content: {
          tag: "div",
          created: (el) => {
            cursorsEl = el
          },
        },
      },
      {
        label: "Sounds",
        content: {
          tag: "div",
          created: (el) => {
            soundsEl = el
          },
        },
      },
      {
        label: "Icons",
        // selected: true,
        content: {
          tag: "div",
          created: (el) => {
            iconsEl = el
          },
        },
      },
      {
        label: "Display",
        content: {
          tag: ".rows.ma-xs.gap-xs",
          content: [
            { tag: "p", content: "CRT Display Mode adds scanlines and a phosphor mask. Changes take effect when you Save; Cancel leaves the display unchanged." },
            { tag: "label", content: [
              { tag: "input", type: "checkbox", disabled: true,
                created: (el) => {
                  import("../../../../42/ui/desktop/shell/juice.js").then(({ juiceSettings }) => {
                  if (app.signal.aborted) return
                  el.checked = juiceSettings.crt
                  el.disabled = !!(globalThis.sys42?.safeMode || globalThis.os?.safeMode)
                  window.addEventListener("ui:juice.change", () => {
                    if (crtDraft === undefined) el.checked = juiceSettings.crt
                  }, { signal: app.signal })
                  }).catch(err => { if (!app.signal.aborted) toast(err) })
                },
                onchange: (e) => { crtDraft = e.currentTarget.checked },
              }, " CRT Display Mode" ] },
            { tag: "p", content: "Safe Mode, reduced motion and Effects Quality Off suppress the effect. This is a shared display preference, not part of an individual theme." },
            {tag:'button',content:'Effects Quality and display settings…',onclick:()=>import('../../../../42/ui/desktop/shell/featureLinks.js').then(async m=>m.openSettings((await import('../../../../42/api/os.js')).os,'display'))},
            {tag:'button',content:'Theme packages… (close Appearance before importing)',onclick:()=>import('../../../../42/ui/desktop/shell/featureLinks.js').then(async m=>m.openSettings((await import('../../../../42/api/os.js')).os,'themes'))},
          ],
        },
      },
    ],
  }
}
