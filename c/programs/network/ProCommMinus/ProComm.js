/**
 * ProComm Minus menubar. The terminal lives in index.html (js/app.js);
 * this talks to it through window.procomm inside the document's iframe.
 *
 * Also answers to "telnet": `telnet vert.synchro.net` or `telnet bbs.example.com 2323`
 * from the Terminal opens ProComm Minus and dials.
 *
 * @param {import("42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  const pc = () => iframe?.contentWindow?.procomm
  const run = (name, ...args) => pc()?.[name]?.(...args)

  // the address to dial, if we were started with one
  const args = (app.config?._ ?? []).map(String).filter((a) => !a.startsWith("-"))
  const start = () => {
    if (!args.length) return
    const [addr, port] = args
    const m = addr.match(/^(?:telnet:\/\/)?([^/:\s]+)(?::(\d+))?/i)
    if (m) run("dialAddress", m[1], Number(port) || Number(m[2]) || 23)
  }

  app.on("ready", () => {
    iframe = app.el.querySelector("iframe")
    const hook = () => {
      if (!pc()) return false
      pc().onStatus = ({ online, name }) => app.setTitle?.(online && name ? name : undefined)
      start()
      return true
    }
    if (!hook()) {
      iframe?.addEventListener("load", () => {
        if (!hook()) iframe.contentWindow?.addEventListener("procomm-ready", hook)
      })
    }
  })

  const setting = (name, label) => ({
    tag: "checkbox",
    name: `procomm-${name}`,
    label,
    value: () => Boolean(pc()?.get(name)),
    action: (e, target) => run("set", name, target.checked),
  })

  const radios = (name, list) =>
    list.map(([value, label]) => ({
      tag: "radio",
      name: `procomm-${name}`,
      value: String(value),
      label,
      checked: () => pc()?.get(name) === value,
      onchange: () => run("set", name, value),
    }))

  async function saveScreen() {
    const bytes = pc()?.screenBytes()
    if (!bytes) return
    const { fs } = await import("/42/api/fs.js")
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")
    const path = `/c/users/windows93/desktop/${pc().screenName()}-${stamp}.ans`
    try {
      await fs.write(path, new Blob([bytes]))
      const { toast } = await import("/42/ui/layout/toast.js")
      toast({ label: "ProComm Minus", message: `Screen saved to ${path}` })
      import("/42/api/os/achievements.js")
        .then(({ achievements }) => achievements.unlock("procomm.ansi"))
        .catch(() => {})
    } catch (err) {
      const { alert } = await import("/42/ui/layout/dialog.js")
      alert(`Couldn't save the screen: ${err?.message ?? err}`, { label: "ProComm Minus" })
    }
  }

  const transfers = (direction) =>
    ["Xmodem", "Ymodem", "Zmodem", "Kermit", "Carrier Pigeon (RFC 1149)"].map((p) => ({
      label: p,
      action: () => run("transfer", direction, p),
    }))

  app.menubar = [
    {
      label: "File",
      content: [
        app.registerAction({ label: "Dialing Directory…", shortcut: "Alt+D", action: () => run("directory") }),
        app.registerAction({ label: "Manual Dial…", shortcut: "Alt+M", action: () => run("manualDial") }),
        app.registerAction({ label: "Hang Up", shortcut: "Alt+H", action: () => run("hangup") }),
        "---",
        { label: "Save Screen as ANSI", action: saveScreen },
        { label: "Copy Screen Text", action: () => run("copyScreen") },
        { label: "Paste to Remote", action: () => run("pasteClipboard") },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Modem",
      content: [
        {
          label: "Baud Rate",
          content: radios("baud", [
            [300, "300 (bring a book)"],
            [1200, "1,200"],
            [2400, "2,400"],
            [9600, "9,600"],
            [14400, "14,400"],
            [28800, "28,800"],
            [33600, "33,600"],
            [57600, "56K (57,600)"],
            [31337000, "31,337,000 (T3, elite only)"],
            [0, "Unlimited (cable modem from the future)"],
          ]),
        },
        {
          label: "Simulated Latency",
          content: radios("latency", [
            [0, "None"],
            [50, "Local call (50 ms)"],
            [250, "Long distance (250 ms)"],
            [700, "Satellite (700 ms)"],
            [2500, "Dial-up via the Moon (2.5 s)"],
          ]),
        },
        setting("noise", "Line Noise"),
        setting("sound", "Speaker (Dial-Up Sounds)"),
        "---",
        { label: "Pick Up the Other Phone", action: () => run("pickUpPhone") },
        { label: "Call Waiting", action: () => run("callWaiting") },
        { label: "Send +++ATH0", action: () => run("pingOfDeath") },
        "---",
        { label: "Upgrade to ISDN…", action: () => run("isdn") },
        { label: "Check Phone Bill…", action: () => run("phoneBill") },
      ],
    },
    {
      label: "Transfer",
      content: [
        { label: "Download", content: transfers("download") },
        { label: "Upload", content: transfers("upload") },
      ],
    },
    {
      label: "Options",
      content: [
        {
          label: "Character Set",
          content: radios("charset", [
            ["cp437", "CP437 (IBM PC, for ANSI art)"],
            ["utf-8", "UTF-8"],
          ]),
        },
        {
          label: "Enter Key Sends",
          content: radios("enter", [
            ["crlf", "CR+LF"],
            ["cr", "CR"],
          ]),
        },
        setting("ice", "iCE Colors (bright backgrounds instead of blinking)"),
        setting("crt", "CRT Monitor Effect"),
        "---",
        app.registerAction({ label: "Proxy Servers…", shortcut: "Alt+P", action: () => run("proxySettings") }),
        { label: "Reset Dialing Directory", action: () => run("resetDirectory") },
      ],
    },
    {
      label: "Help",
      content: [
        app.registerAction({ label: "Keyboard Help", shortcut: "Alt+Z", action: () => run("help") }),
        { label: "What Is a BBS?", action: () => run("whatIsBBS") },
        "---",
        app.menus.about(),
      ],
    },
  ]
}
