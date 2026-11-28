// HTML sanitizing for markup that comes from outside the current realm:
// iframes (drag and drop), app manifests (About boxes), Markdown with
// interpolated text, etc.
//
// Uses DOMPurify (Apache-2.0 / MPL-2.0, ./vendor/purify.js). Native
// Element.setHTML() isn't used: it isn't available everywhere yet.

import DOMPurify from "./vendor/purify.js"

const BASE = {
  // 42's own custom elements (ui-picto, ui-icon, ui-menu…) and their attributes
  CUSTOM_ELEMENT_HANDLING: {
    tagNameCheck: /^ui-[a-z\d-]+$/,
    attributeNameCheck: /^[a-z][\w-]*$/,
    allowCustomizedBuiltInElements: false,
  },
  ADD_ATTR: ["target", "picto", "value", "label"],
}

const WITH_IFRAMES = {
  ...BASE,
  ADD_TAGS: ["iframe"],
  ADD_ATTR: [...BASE.ADD_ATTR, "allow", "allowfullscreen", "frameborder", "sandbox", "loading"],
}

// links that open a new tab can't reach back into Windows 93.11
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.getAttribute?.("target") === "_blank") {
    node.setAttribute("rel", "noopener noreferrer")
  }
})

/**
 * @param {string} str
 * @param {{ iframes?: boolean }} [options]
 * @returns {string} safe HTML
 */
export function sanitizeHTML(str, options) {
  return DOMPurify.sanitize(String(str ?? ""), options?.iframes ? WITH_IFRAMES : BASE)
}

/**
 * @param {string} str
 * @param {{ iframes?: boolean }} [options]
 * @returns {DocumentFragment}
 */
export function sanitizeFragment(str, options) {
  return DOMPurify.sanitize(String(str ?? ""), {
    ...(options?.iframes ? WITH_IFRAMES : BASE),
    RETURN_DOM_FRAGMENT: true,
  })
}

/**
 * Sanitize and return the first element (what drag and drop needs).
 * @param {string} str
 * @returns {Element | null}
 */
export function sanitize(str) {
  return sanitizeFragment(str).firstElementChild
}

/**
 * Escape text so it shows literally inside HTML or Markdown.
 * @param {any} text
 */
export function escapeHTML(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}
