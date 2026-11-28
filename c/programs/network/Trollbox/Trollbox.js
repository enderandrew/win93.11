/**
 * Trollbox menubar. The chat itself lives in index.html; this talks to it
 * through window.trollbox inside the document's iframe.
 *
 * @param {import("42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  const tb = () => iframe?.contentWindow?.trollbox
  const run = (name, ...args) => tb()?.[name]?.(...args)

  const baseTitle = "Trollbox"
  const hook = () => {
    const api = tb()
    if (!api) return false
    api.onUnread = (n) => app.setTitle?.(n ? `(${n}) ${baseTitle}` : baseTitle)
    return true
  }

  app.on("ready", () => {
    iframe = app.el.querySelector("iframe")
    if (!hook()) {
      iframe?.contentWindow?.addEventListener("trollbox-ready", hook)
      iframe?.addEventListener("load", () => {
        if (!hook()) iframe.contentWindow?.addEventListener("trollbox-ready", hook)
      })
    }
  })

  // a checkbox bound to one of the chat's settings
  const setting = (name, label) => ({
    tag: "checkbox",
    name: `trollbox-${name}`,
    label,
    value: () => Boolean(tb()?.get(name)),
    action: (e, target) => tb()?.set(name, target.checked),
  })

  app.menubar = [
    {
      label: "Trollbox",
      content: [
        { label: "Change Nickname…", action: () => run("changeNick") },
        { label: "Change Color…", action: () => run("changeColor") },
        "---",
        { label: "Clear Chat", action: () => run("clear") },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Rooms",
      content: [
        { label: "Show Rooms", action: () => run("showRooms") },
        { label: "Join Room…", action: () => run("joinRoom") },
        { label: "Back to Main Room", action: () => run("mainRoomJoin") },
      ],
    },
    {
      label: "People",
      content: [
        { label: "Who's Online", action: () => run("who") },
        "---",
        { label: "Block List…", action: () => run("blockList") },
        { label: "Unblock Everyone", action: () => run("unblockAll") },
      ],
    },
    {
      label: "View",
      content: [
        setting("scroll", "Auto Scroll"),
        setting("autoLinker", "Link URLs"),
        setting("imgOn", "Show Images"),
        setting("speaking", "Read Messages Aloud"),
        setting("mentionSound", "Ding When Mentioned"),
        "---",
        setting("timestamps", "Timestamps"),
        setting("large", "Larger Text"),
        "---",
        app.menus.fullscreen(),
      ],
    },
    {
      label: "Fun",
      content: [
        { label: "ASCII Art from Image…", action: () => run("ascii") },
        { label: "Lorem Ipsum…", action: () => run("lorem") },
        { label: "Insert Emoticon", action: () => run("emote") },
      ],
    },
    {
      label: "Help",
      content: [
        { label: "Commands", action: () => run("help") },
        { label: "Join the Discord", action: () => run("discord") },
        "---",
        app.menus.about(),
      ],
    },
  ]
}
