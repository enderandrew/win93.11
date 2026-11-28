/* eslint-disable complexity */

void (() => {
  const { currentScript } = document

  // realm name must always be defined by the system
  if (currentScript) window.name = ""

  const prevent = (e) => e.preventDefault()
  const noopResolve = () => Promise.resolve()

  function getDesktopRealm() {
    /** @type {Window} */
    let realm = window

    while (realm !== window.top) {
      if (realm.name === "desktop") break
      realm = realm.parent
    }

    return realm
  }

  const uid = () =>
    String.fromCodePoint(97 + ~~(Math.random() * 26)) +
    Math.random().toString(16).slice(2, 11).padEnd(9, "0")

  function core() {
    let options = {}

    if (currentScript?.dataset.options) {
      const string = currentScript.dataset.options

      try {
        options = JSON.parse(string)
      } catch {
        for (const item of string
          .replace(/^\s*{\s*/, "")
          .replace(/\s*}\s*$/, "")
          .split(",")) {
          const [key, value] = item.split(":")
          try {
            options[key.trim()] = JSON.parse(value.trim())
          } catch {}
        }
      }
    }

    if (options.skipCommon !== true) {
      const commonScript = document.createElement("script")
      commonScript.type = "module"
      commonScript.src = "/42/api/gui/common.js"
      document.head.append(commonScript)
    }

    /* MARK: inIframe
    ================= */

    const inOpaqueOrigin = globalThis.origin === "null"
    const inDesktopRealm =
      globalThis.window !== undefined &&
      (globalThis.window === globalThis.top ||
        globalThis.window.name === "desktop")

    if (!inDesktopRealm) {
      if (window.frameElement) {
        document.documentElement.classList.toggle(
          "clear",
          Boolean(window.frameElement.closest(".clear")),
        )
      }

      document.documentElement.classList.add("in-iframe")
    }

    /* MARK: Prevent drop
    ===================== */

    window.addEventListener("dragover", prevent)
    window.addEventListener("drop", prevent)

    /* MARK: Auto Resume AudioContext
    ================================= */

    options.autoResume ??= "Start audio"

    if (inOpaqueOrigin) {
      console.warn("Impossible to connect audio to mixer in sandboxed iframe")
      return
    }

    let mainAudioContext
    let mediaAudioContext

    const desktopRealm = getDesktopRealm()

    if (!inDesktopRealm) {
      for (const key of [
        "AudioContext",
        "AudioParam",
        "AudioNode",
        "AudioBuffer",
        // TODO: proxy more audio nodes
      ]) {
        window[key] = desktopRealm[key]
      }
    }

    // @ts-ignore
    desktopRealm.sys42 ??= {}

    // @ts-ignore
    const system = desktopRealm.sys42

    system.mixer ??= {}
    system.mixer.NativeAudioContext ??= window.AudioContext
    system.mixer.contexts ??= []
    system.mixer.outputs ??= []
    system.mixer.mediaWeakMap ??= new WeakMap()

    // @ts-ignore
    const getMixer = () => desktopRealm.sys42.mixer

    // One controller for the desktop mixer, even after the bootstrap object
    // is upgraded to AudioMixer. Frame gestures do not bubble to the desktop,
    // so each frame forwards to the same handler, not a separate unlock loop.
    system.mixer.activation ??= (() => {
      const gestures = ["click", "contextmenu", "auxclick", "dblclick",
        "mousedown", "mouseup", "pointerup", "touchend", "keydown", "keyup"]
      const realms = new WeakSet()
      const pending = new Map()
      const resuming = new WeakSet()

      function hideNotice() {
        const mixer = getMixer()
        if (pending.size) return
        mixer.playToStartEl?.close()
        mixer.playToStartEl?.remove()
        mixer.playToStartEl = undefined
      }
      function forget(context) {
        const listener = pending.get(context)
        if (listener) context.removeEventListener("statechange", listener)
        pending.delete(context)
        const contexts = getMixer().contexts
        const index = contexts.indexOf(context)
        if (index !== -1) contexts.splice(index, 1)
        hideNotice()
      }
      function register(context, message) {
        if (context.state === "running" || context.state === "closed" || pending.has(context)) return
        const mixer = getMixer()
        const check = () => {
          if (context.state === "running" || context.state === "closed") forget(context)
        }
        pending.set(context, check)
        if (!mixer.contexts.includes(context)) mixer.contexts.push(context)
        context.addEventListener("statechange", check)
        if (message && !mixer.userActive && !mixer.playToStartEl && desktopRealm.document.body) {
          const doc = desktopRealm.document
          const dialog = doc.createElement("dialog")
          dialog.id = "auto-resume-notice"
          dialog.className = "clear"
          const button = doc.createElement("button")
          button.append(message)
          dialog.append(button)
          doc.body.append(dialog)
          mixer.playToStartEl = dialog
          dialog.showModal()
        }
        check()
      }
      function resume() {
        getMixer().userActive = true
        for (const context of pending.keys()) {
          if (context.state === "running" || context.state === "closed") forget(context)
          else if (!resuming.has(context)) {
            resuming.add(context)
            // Call resume synchronously in the gesture, not in a later task.
            try {
              Promise.resolve(context.resume()).catch(() => {}).finally(() => {
                resuming.delete(context)
                if (context.state === "running" || context.state === "closed") forget(context)
              })
            } catch { resuming.delete(context) }
          }
        }
        hideNotice()
      }
      function bind(realm) {
        if (realms.has(realm)) return
        realms.add(realm)
        for (const name of gestures) realm.addEventListener(name, resume)
        if (realm !== desktopRealm) {
          const cleanup = event => {
            if (event.persisted) return
            for (const name of gestures) realm.removeEventListener(name, resume)
            realm.removeEventListener("pagehide", cleanup)
            realms.delete(realm)
          }
          realm.addEventListener("pagehide", cleanup)
        }
      }
      bind(desktopRealm)
      return { register, forget, bind }
    })()
    system.mixer.activation.bind(window)

    system.mixer.createAudioContext ??= (trackOptions = {}) => {
      trackOptions.id ??= uid()
      trackOptions.args ??= []

      const mixer = getMixer()
      const audioContext = new mixer.NativeAudioContext(...trackOptions.args)
      const owner = trackOptions.realm ?? desktopRealm
      mixer.activation.register(audioContext, trackOptions.autoResume ?? "Start audio")

      /* MARK: Media Node
      ------------------- */

      const NativeMediaElementAudioSourceNode =
        desktopRealm.MediaElementAudioSourceNode

      // TODO: also add proxy for MediaElementAudioSourceNode constructor

      Object.defineProperty(audioContext, "createMediaElementSource", {
        value: (mediaEl) => {
          if (mixer.mediaWeakMap.has(mediaEl)) {
            const source = mixer.mediaWeakMap.get(mediaEl)
            if (source.context === audioContext) {
              source.disconnect()
              return source
            }

            // Prevent "already connected previously" error
            // by faking a MediaElementAudioSourceNode with a MediaStreamAudioSourceNode
            const bridgeInput = new desktopRealm.MediaStreamAudioDestinationNode(
              source.context,
            )
            const bridgeOutput = new desktopRealm.MediaStreamAudioSourceNode(audioContext, {
              mediaStream: bridgeInput.stream,
            })
            source.disconnect()
            source.connect(bridgeInput)
            Object.defineProperty(bridgeOutput, "mediaElement", {
              value: mediaEl,
            })

            for (const track of mixer.tracks.values()) {
              if (track.mediaEl === mediaEl) {
                mixer.tracks.delete(track.id)
                break
              }
            }

            return bridgeOutput
          }

          const source = new NativeMediaElementAudioSourceNode(audioContext, {
            mediaElement: mediaEl,
          })

          mixer.mediaWeakMap.set(mediaEl, source)
          return source
        },
      })

      /* MARK: Destination Node
      ------------------------- */

      Object.defineProperty(audioContext, "nativeDestination", {
        value: audioContext.destination,
      })

      const trackData = { realm: owner, ...trackOptions }
      const destination = new desktopRealm.GainNode(audioContext, {
        gain: owner === desktopRealm ? 1 : 0,
      })

      destination.connect(audioContext.nativeDestination)

      if (mixer.addTrack) mixer.addTrack(destination, trackData)
      else mixer.outputs.push([destination, trackData])

      Object.defineProperty(audioContext, "destination", { value: destination })

      const nativeClose = audioContext.close.bind(audioContext)

      if (trackOptions.singleAudioContext) {
        audioContext.nativeClose = nativeClose
        audioContext.close = noopResolve
      }

      function removeOutput() {
        const outputs = getMixer().outputs
        const index = outputs.findIndex(([node]) => node === destination)
        if (index !== -1) outputs.splice(index, 1)
      }
      const onPageHide = event => {
        if (event.persisted) return
        const mixer = getMixer()
        mixer.activation.forget(audioContext)
        removeOutput()
        const track = mixer.tracks?.get(trackOptions.id)
        if (track?.realmAudioContext === audioContext) track.destroy()
        else if (audioContext.state !== "closed") {
          // The mixer may not have been initialized, or another context may
          // already have replaced the track with this id.
          nativeClose().catch(() => {})
        }
        owner.removeEventListener("pagehide", onPageHide)
      }
      const onState = () => {
        if (audioContext.state !== "closed") return
        getMixer().activation.forget(audioContext)
        removeOutput()
        const track = getMixer().tracks?.get(trackOptions.id)
        if (track?.realmAudioContext === audioContext) track.destroy()
        owner.removeEventListener("pagehide", onPageHide)
        audioContext.removeEventListener("statechange", onState)
      }
      audioContext.addEventListener("statechange", onState)
      if (owner !== desktopRealm) owner.addEventListener("pagehide", onPageHide)

      return audioContext
    }

    const patchedWorklets = new WeakSet()
    function patchAddModule(audioContext) {
      if (!inDesktopRealm) {
        // Set audioWorklet.addModule URL resolution relative to iframe URL
        if (audioContext.audioWorklet && !patchedWorklets.has(audioContext.audioWorklet)) {
          patchedWorklets.add(audioContext.audioWorklet)
          const nativeAddModule = audioContext.audioWorklet.addModule.bind(
            audioContext.audioWorklet,
          )
          audioContext.audioWorklet.addModule = (url, options) =>
            nativeAddModule(new URL(url, location.href).href, options)
        }
      }
    }

    window.AudioContext = new Proxy(window.AudioContext, {
      construct(Target, args) {
        if (mediaAudioContext?.state === "closed") mediaAudioContext = undefined
        if (mainAudioContext?.state === "closed") mainAudioContext = undefined
        if (mediaAudioContext && args.length === 0) {
          patchAddModule(mediaAudioContext)
          return mediaAudioContext
        }

        if (options.singleAudioContext && mainAudioContext) {
          return mainAudioContext
        }

        const mixer = getMixer()

        let context

        if (inOpaqueOrigin) {
          console.warn("Impossible to connect audio to mixer in opaqueOrigin")
          context = new Target(...args)
        } else if (inDesktopRealm) {
          context = mixer.createAudioContext({ args, autoResume: options.autoResume })
        } else {
          context = mixer.createAudioContext({
            args,
            // @ts-ignore
            id: window.frameElement?.closest("ui-dialog")?.app?.id,
            realm: window,
            autoResume: options.autoResume,
            singleAudioContext: options.singleAudioContext,
          })
        }

        mainAudioContext ??= context

        patchAddModule(context)

        return context
      },
    })

    /* MARK: media elements
    ======================= */
    if (options.mediaElementInMixer !== false) {
      const appendMediaElement = (mediaEl) => {
        if (mediaEl.dataset.mixer === "false") return

        const mixer = getMixer()
        if (mixer.mediaWeakMap.has(mediaEl)) return

        let audioContext

        if (mediaAudioContext?.state === "closed") mediaAudioContext = undefined
        if (mainAudioContext?.state === "closed") mainAudioContext = undefined
        if (mediaAudioContext) {
          audioContext = mediaAudioContext
        } else if (mainAudioContext) {
          audioContext = mainAudioContext
        } else {
          audioContext = mixer.createAudioContext({
            mediaEl,
            id: mediaEl.closest("ui-dialog")?.app?.id,
            realm: window,
            autoResume: options.autoResume,
          })

          mediaAudioContext = audioContext
        }

        const source = audioContext.createMediaElementSource(mediaEl)
        mixer.mediaWeakMap.set(mediaEl, source)
        source.connect(audioContext.destination)
      }

      // @ts-ignore
      window.Audio = new Proxy(window.Audio, {
        construct(Target, args) {
          const mediaEl = new Target(...args)
          appendMediaElement(mediaEl)
          return mediaEl
        },
      })

      if (options.watchMediaElement) {
        new MutationObserver((mutationList) => {
          for (const mutation of mutationList) {
            for (const child of mutation.addedNodes) {
              if (child instanceof HTMLElement === false) continue

              if (child.localName === "audio" || child.localName === "video") {
                appendMediaElement(child)
              }

              for (const item of child.querySelectorAll("audio, video")) {
                appendMediaElement(item)
              }
            }
          }
        }).observe(document.documentElement, { childList: true, subtree: true })
      }

      for (const item of document.querySelectorAll("audio, video")) {
        appendMediaElement(item)
      }
    }

    /* MARK: MIDI Learn
    =================== */

    if (options.midiLearn !== false) {
      document.addEventListener(
        "focusin",
        (e) => {
          const { target } = e
          let attachName
          if (target.tagName === "INPUT" && target.type === "range") {
            attachName = "attachRangeMidiLearn"
          } else if (target.tagName === "SELECT") {
            attachName = "attachSelectMidiLearn"
          } else if (
            target.tagName === "BUTTON" ||
            (target.tagName === "INPUT" &&
              (target.type === "button" || target.type === "checkbox"))
          ) {
            attachName = "attachButtonMidiLearn"
          } else if (target.tagName === "UI-ICON") {
            attachName = "attachIconMidiLearn"
          } else return

          import("/42/api/os/midiControl.js").then((mc) =>
            mc[attachName](target),
          )
        },
        { capture: true },
      )
    }

    /* MARK: Recordable
    =================== */

    if (options.recordable !== false) {
      document.addEventListener(
        "focusin",
        (e) => {
          const { target } = e
          if (target.tagName !== "INPUT" || target.type !== "range") return
          if (target.recordableAttached) return
          if (target.closest("[recordable]")) return
          target.recordableAttached = true

          import("/42/api/gui/trait/recordable.js").then(({ recordable }) => {
            recordable(target, {
              audioContext: desktopRealm.sys42.mixer.context,
            })
          })
        },
        { capture: true },
      )
    }

    /* MARK: Audio Modulation Targets
    ================================= */

    if (options.audioModulationTargets !== false) {
      const registerModulationTarget = (el) => {
        if (el.closest('[inert], [data-audio-param="true"]')) return
        Promise.all([
          import("/42/lib/audio/virtualAudioParam.js"),
          import("/42/lib/audio/bindAudioParam.js"),
        ]).then(([{ createVirtualAudioParam }, { bindAudioParam }]) => {
          if (el.closest('[inert], [data-audio-param="true"]')) return
          bindAudioParam(el, createVirtualAudioParam(el), {})
        })
      }

      new MutationObserver((mutationList) => {
        for (const mutation of mutationList) {
          for (const child of mutation.addedNodes) {
            if (child instanceof HTMLElement === false) continue

            if (child.localName === "input" && child.type === "range") {
              registerModulationTarget(child)
            }

            for (const item of child.querySelectorAll('input[type="range"]')) {
              registerModulationTarget(item)
            }
          }
        }
      }).observe(document.documentElement, { childList: true, subtree: true })

      for (const item of document.querySelectorAll('input[type="range"]')) {
        registerModulationTarget(item)
      }
    }
  }

  if (currentScript) core()
  else {
    const existingCore = document.head.querySelector("script[src$='core.js']")
    if (!existingCore) {
      console.warn(
        `No core.js found in ${document.URL}\nConsider adding <script src="/42/core.js"></script> to allow audio mixer to capture audio.`,
      )
      core()
    }
  }
})()
