/* eslint-disable complexity */
import { notifications, ACTION_COMMANDS } from "../../api/os/notifications.js"
import { recordNotification } from "../../api/os/diagnostics.js"
import { Component } from "../../api/gui/Component.js"
import { getDesktopRealm } from "../../api/env/realm/getDesktopRealm.js"
import { untilIdle } from "../../lib/timing/untilIdle.js"
import { normalizePlanIcon } from "../../api/gui/normalizePlanIcon.js"
import { toPlanObject, render } from "../../api/gui/render.js"
import { isErrorLike } from "../../lib/type/any/isErrorLike.js"
import { animateTo, animateFrom } from "../../lib/type/element/animate.js"
import { normalizeError } from "../../lib/type/error/normalizeError.js"
import { defer } from "../../lib/type/promise/defer.js"
import { isInstanceOf } from "../../lib/type/any/isInstanceOf.js"
import { Markdown } from "../../formats/language/Markdown.js"

export class ToastComponent extends Component {
  static plan = {
    tag: "ui-toast",
    role: "status",
    id: true,
  }

  #sound
  get sound() {
    return this.#sound === false ? false : this.getAttribute("sound")
  }
  set sound(value) {
    this.#sound = value
    if (value == null || value === false || value === "false") {
      this.removeAttribute("sound")
    } else this.setAttribute("sound", value)
  }

  get silent() {
    return this.hasAttribute("silent")
  }
  set silent(value) {
    this.toggleAttribute("silent", Boolean(value))
  }
}

Component.define(ToastComponent)

/**
 * @import {Plan} from "../../api/gui/render.js"
 * @typedef {HTMLElement & {
 *   closed: Promise<void>
 *   close: () => Promise<void>
 * }} BubbleElement
 */

/** @type {HTMLElement} */
let toastContainer

/**
 * @param {Plan} message
 * @param {string} tag
 * @param {any & {container?: HTMLElement}} [options]
 * @returns {Promise<BubbleElement>}
 */
export async function balloon(message, tag, options) {
  let isError = false
  if (isErrorLike(message)) {
    isError = true
    const error = normalizeError(message)
    message = error.message
    if (isInstanceOf(error.cause, Error)) {
      // error text can carry file names, user input…: show it, don't run it
      message = `%md ${Markdown.escape(message)}\n  **Caused by:** ${Markdown.escape(error.cause.message)}`
    }
    options ??= {}
    options.label ??= error.name
    options.picto ??= "error"

    console.group(tag)
    console.log(error)
    console.groupEnd()
  } else if (typeof message === "object") {
    options = { ...options, ...message }
    message = options.message
  }

  options ??= {}
  const container = options.container ?? document.documentElement

  const done = defer()
  const placeholder = document.createComment(`${tag} placeholder`)
  container.append(placeholder)

  let img
  if (options.icon || options.img || options.picto) {
    img = await normalizePlanIcon(options)
  }

  let speed
  let timeoutId
  function autoDismiss() {
    timeoutId = setTimeout(close, speed)
  }

  let closing = false
  async function close() {
    if (closing) return done
    closing = true
    clearTimeout(timeoutId)
    el.dispatchEvent(new CustomEvent("ui:toast.close", { bubbles: true }))
    try {
      if (options.animateTo !== false) {
        await animateTo(
          el,
          options.animateTo ?? [
            {
              translate: "100%",
              boxShadow: "0 0 0 #0000",
              opacity: 0,
              minHeight: 0,
              height: 0,
              duration: 50,
            },
          ],
        )
      }
    } finally {
      el.remove()
      done.resolve()
    }
  }

  let { content, ...rest } = toPlanObject(message)
  let firstChildClass = `.${tag}__message`
  let prelabel

  if (img) {
    if (options.picto) {
      prelabel = img
      if (options.icon) {
        img = await normalizePlanIcon({ icon: options.icon })
      }
    }

    if (options.icon) {
      content = {
        tag: ".cols.items-center.gap",
        content: [{ tag: ".aside", content: img }, { content }],
      }
    }
  }

  let body
  let footer
  if (options.label) {
    firstChildClass = `.${tag}__header`

    body = {
      tag: `.${tag}__body`,
      content,
    }

    content = [{ tag: `h2.${tag}__title`, content: options.label }]
  }

  if (options.footer) {
    footer = { tag: `footer.${tag}__footer`, content: options.footer }
  }

  content = [
    options.beforeContent,
    {
      tag: `${firstChildClass}.cols.items-center.shrink.gap`,
      content: [
        prelabel,
        { content },
        options.closable !== false && {
          tag: `button.${tag}__close`,
          picto: "close",
          aria: { label: "Close" },
          style: { alignSelf: "start" },
          on: {
            click() {
              close()
              return false
            },
          },
        },
      ],
    },
    body,
    options.afterContent,
    footer,
  ]

  const el = /** @type {BubbleElement} */ (
    render({
      tag,
      role: "alert",
      sound: options.sound,
      silent: options.silent,
      aria: { live: "polite" },
      on:
        options.closeOnContextmenu === false
          ? undefined
          : {
              prevent: true,
              contextmenu: close,
            },
      content,
      ...rest,
    })
  )

  el.close = close
  el.closed = done

  if (isError) el.classList.add("ui-toast--error")

  const notificationSource = options.notificationSource ?? (tag === "ui-notif" ? "Notification" : "Toast")
  const notificationLevel = isError || options.picto === "error" ? "error" : options.notificationLevel
  const noticeTitle = el.querySelector(`.${tag}__title`)?.textContent || "Notification"
  const noticeBody = el.querySelector(`.${tag}__body, .${tag}__message`)?.textContent ?? el.textContent
  recordNotification(notificationSource, noticeTitle, noticeBody, {
    level: notificationLevel,
    simulated: options.notificationSimulated, action: options.notificationAction,
  })
  // Do not suppress interactive, anchored, or error/progress UI.
  const managed = options.notificationPassive === true
  const plain = typeof message === "string" && !options.footer && !options.beforeContent && !options.afterContent &&
    (options.label == null || typeof options.label === "string") && options.contained !== true && options.closable !== false &&
    !message.startsWith("%") && !Object.keys(rest).length
  if (tag === "ui-toast" && (managed || plain) && options.notificationForce !== true && options.timeout !== false && !notifications.shouldPresent(notificationSource, notificationLevel)) {
    placeholder.remove()
    done.resolve()
    el.close = async () => {}
    return el
  }
  placeholder.replaceWith(el)
  el.dispatchEvent(new CustomEvent("ui:toast.open", { bubbles: true }))

  if (options.animateFrom !== false) {
    await animateFrom(
      el,
      options.animateFrom ?? { translate: "100%", opacity: 0 },
    )
  }

  if (options.timeout !== false) {
    el.onpointerenter = () => clearTimeout(timeoutId)
    el.onpointerleave = () => autoDismiss()

    if (typeof options.timeout === "number") speed = options.timeout
    else {
      let words = el.textContent.length
      words /= 5
      speed = (words / (180 / 60)) * 1000 + 3000
    }

    autoDismiss()
  }

  return el
}

/**
 * @param {Plan} message
 * @param {any} [options]
 */
export async function toast(message, options) {
  if (options?.contained !== true) {
    const desktopRealm = getDesktopRealm()
    if (desktopRealm !== window && desktopRealm.sys42?.toast) {
      return desktopRealm.sys42?.toast(message, options)
    }
  }

  // Let the UI settle before showing the toast
  if (options?.instant !== true) await untilIdle({ timeout: 500 })

  if (!toastContainer) {
    toastContainer = document.querySelector("ui-toaster")

    if (!toastContainer) {
      toastContainer = document.createElement("ui-toaster")
      document.documentElement.append(toastContainer)
    }

    toastContainer.role = "region"
    toastContainer.tabIndex = -1
    toastContainer.ariaLabel = "0 notification."
  }

  // const el = await balloon(message, "ui-toast", toastContainer, options)
  const el = await balloon(message, "ui-toast", {
    container: toastContainer,
    ...options,
  })

  toastContainer.ariaLabel = `${toastContainer.children.length} notification.`
  toastContainer.scrollTop = toastContainer.scrollHeight

  return el
}

// Shared text-only API. Existing toast/balloon/assistant presenters remain
// usable and all contribute to the same session history.
export function notify({ title = "Windows 93.11", message = "", source = "System", level = "info", simulated = false, timeout, silent = false, action } = {}) {
  const string = (value, max) => String(value ?? "").slice(0, max)
  const command = ACTION_COMMANDS.includes(action) ? action : undefined
  return toast({
    message: { content: { tag: "span", text: string(message, 1000) } },
    label: { tag: "span", text: string(title, 160) },
    notificationSource: string(source, 80),
    notificationLevel: level,
    notificationSimulated: simulated,
    notificationAction: command,
    notificationPassive: true,
    footer: command ? { tag: "button", content: "Open utility", onclick: async () => {
      try {
        const os = getDesktopRealm().sys42
        await os?.apps?.ready
        if (os?.apps?.getManifest?.(command)) await os.exec(command)
      } catch (error) { console.warn("Notification action failed", error) }
    } } : undefined,
    silent,
    timeout,
  })
}
