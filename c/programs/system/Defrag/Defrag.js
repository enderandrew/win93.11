/**
 * Defrag menubar. The game lives in index.html/script.js; this talks to it
 * through window.defrag inside the document's iframe.
 *
 * @param {import("42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  app.on("ready", () => {
    iframe = app.el.querySelector("iframe")
  })
  const game = () => iframe?.contentWindow?.defrag
  const run = (name, ...args) => {
    game()?.[name]?.(...args)
  }

  const setting = (name, label) => ({
    tag: "checkbox",
    name: `defrag-${name}`,
    label,
    value: () => Boolean(game()?.get(name)),
    action: (e, target) => game()?.set(name, target.checked),
  })

  app.menubar = [
    {
      label: "Defrag",
      content: [
        app.registerAction({ label: "Start / Pause", shortcut: "P", action: () => run("toggle") }),
        { label: "Stop", action: () => run("stop") },
        { label: "Select Drive…", action: () => run("selectDrive") },
        "---",
        { label: "Finish For Me (Defrag Pro)", action: () => run("finishForMe") },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Settings",
      content: [
        setting("sound", "Sound"),
        setting("wrap", "Walls Wrap Around"),
        {
          label: "Speed",
          content: [
            ["floppy", "Floppy (slow)"],
            ["ide", "IDE (normal)"],
            ["scsi", "SCSI (fast)"],
          ].map(([value, label]) => ({
            tag: "radio",
            name: "defrag-speed",
            value,
            label,
            checked: () => game()?.get("speed") === value,
            onchange: () => game()?.set("speed", value),
          })),
        },
        setting("rampUp", "Speed Up as Disk Fills"),
        setting("restarts", "Drive Contents Change (Restarts)"),
        setting("pauseOnBlur", "Pause When Window Loses Focus"),
      ],
    },
    {
      label: "View",
      content: [
        setting("details", "Show Details"),
        { label: "Legend…", action: () => run("legend") },
        "---",
        setting("nokia", "Nokia 3310 Theme"),
      ],
    },
    {
      label: "High Scores",
      content: [
        { label: "Hall of Fame…", action: () => run("highScores") },
        { label: "Achievements…", action: () => run("achievements") },
        "---",
        { label: "Clear High Scores…", action: () => run("clearScores") },
      ],
    },
    {
      label: "Help",
      content: [
        { label: "How to Play", action: () => run("howToPlay") },
        "---",
        app.menus.about(),
      ],
    },
  ]
}
