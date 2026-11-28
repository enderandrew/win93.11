import { dialog } from "/42/ui/layout/dialog.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
const achieve = (method, id, ...args) => achievementsReady.then((a) => a?.[method]?.("drivesqueeze." + id, ...args)).catch(() => {})
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

const COLS = 6
const ROWS = 13
const BLOCK_SIZE = 24

const FILE_TYPES = [
  { id: 0, label: ".TXT Doc", ext: "TXT", color: "#0000AA", text: "📄", bg: "#000080" },
  { id: 1, label: ".BMP Image", ext: "BMP", color: "#AA00AA", text: "🖼️", bg: "#800080" },
  { id: 2, label: ".MID Audio", ext: "MID", color: "#00AAAA", text: "🎵", bg: "#008080" },
  { id: 3, label: ".AVI Video", ext: "AVI", color: "#AA5500", text: "🎬", bg: "#804000" },
  { id: 4, label: ".EXE Bin", ext: "EXE", color: "#AAAAAA", text: "💾", bg: "#555555" },
  { id: 5, label: ".ZIP Pack", ext: "ZIP", color: "#AA0000", text: "📦", bg: "#800000" },
]

export async function launchApp(app) {
  let canvas, ctx
  let animId = null
  let grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null))

  let piece = null // { col, row, gems: [top, mid, bot] }
  let nextGems = getRandomTrio()
  let dropCounter = 0
  let dropInterval = 45 // Frames per step
  let score = 0
  let ratio = 1.0
  let freeMb = 512
  let isGameOver = false
  let chain = 0 // matches in a row from one drop (cascades)
  let konamiAt = 0

  function getRandomGem() {
    return Math.floor(Math.random() * FILE_TYPES.length)
  }

  function getRandomTrio() {
    return [getRandomGem(), getRandomGem(), getRandomGem()]
  }

  function spawnPiece() {
    piece = {
      col: 2,
      row: 0,
      gems: nextGems,
    }
    nextGems = getRandomTrio()

    // Collision check upon spawn
    if (grid[piece.row][piece.col] !== null) {
      isGameOver = true
      achieve("unlock", "diskfull")
    }
  }

  function cyclePiece() {
    if (!piece) return
    // Shift gems down inside the 3-block column
    const bottom = piece.gems[2]
    piece.gems[2] = piece.gems[1]
    piece.gems[1] = piece.gems[0]
    piece.gems[0] = bottom
    render()
  }

  function moveSide(dir) {
    if (!piece || isGameOver) return
    const targetCol = piece.col + dir
    if (targetCol < 0 || targetCol >= COLS) return

    for (let r = 0; r < 3; r++) {
      const checkRow = piece.row + r
      if (checkRow >= 0 && checkRow < ROWS) {
        if (grid[checkRow][targetCol] !== null) return
      }
    }
    piece.col = targetCol
    render()
  }

  function dropPiece() {
    if (!piece || isGameOver) return
    const lowestRow = piece.row + 2
    if (lowestRow + 1 < ROWS && grid[lowestRow + 1][piece.col] === null) {
      piece.row++
    } else {
      lockPiece()
    }
    render()
  }

  function instantDrop() {
    if (!piece || isGameOver) return
    while (piece.row + 3 < ROWS && grid[piece.row + 3][piece.col] === null) {
      piece.row++
    }
    achieve("unlock", "slam")
    lockPiece()
    render()
  }

  function lockPiece() {
    for (let i = 0; i < 3; i++) {
      const r = piece.row + i
      if (r >= 0 && r < ROWS) {
        grid[r][piece.col] = piece.gems[i]
      }
    }
    piece = null
    applyGravity()
    checkMatches()
  }

  function applyGravity() {
    let shifted = false
    for (let c = 0; c < COLS; c++) {
      for (let r = ROWS - 1; r > 0; r--) {
        if (grid[r][c] === null && grid[r - 1][c] !== null) {
          grid[r][c] = grid[r - 1][c]
          grid[r - 1][c] = null
          shifted = true
        }
      }
    }
    if (shifted) applyGravity()
  }

  function checkMatches() {
    const toClear = Array.from({ length: ROWS }, () => Array(COLS).fill(false))
    let found = false

    // Check horizontal, vertical, and both diagonals (Columns rules)
    const dirs = [
      [0, 1],  // Horizontal
      [1, 0],  // Vertical
      [1, 1],  // Diagonal down-right
      [1, -1], // Diagonal down-left
    ]

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const val = grid[r][c]
        if (val === null) continue

        for (const [dr, dc] of dirs) {
          let count = 1
          while (
            r + dr * count >= 0 &&
            r + dr * count < ROWS &&
            c + dc * count >= 0 &&
            c + dc * count < COLS &&
            grid[r + dr * count][c + dc * count] === val
          ) {
            count++
          }

          if (count >= 3) {
            found = true
            achieve("collect", "types", String(val))
            if (dr && dc) achieve("unlock", "diagonal")
            for (let k = 0; k < count; k++) {
              toClear[r + dr * k][c + dc * k] = true
            }
          }
        }
      }
    }

    if (found) {
      let clearedCount = 0
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (toClear[r][c]) {
            grid[r][c] = null
            clearedCount++
          }
        }
      }

      chain++
      achieve("unlock", "first")
      if (clearedCount >= 5) achieve("unlock", "big")
      if (chain >= 2) achieve("unlock", "cascade")
      if (chain >= 3) achieve("unlock", "cascade3")
      score += clearedCount * 100
      ratio = +(1.0 + score / 1200).toFixed(2)
      freeMb += clearedCount * 16
      achieve("progress", "score", score)

      applyGravity()
      // Recurse for cascades
      setTimeout(() => {
        checkMatches()
        render()
      }, 100)
    } else {
      chain = 0
      if (!isGameOver) {
        spawnPiece()
      }
    }
  }

  function render() {
    if (!ctx) return

    // Background
    ctx.fillStyle = "#000000"
    ctx.fillRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE)

    // Grid lines (retro cluster grid)
    ctx.strokeStyle = "#1a1a1a"
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath()
      ctx.moveTo(x * BLOCK_SIZE, 0)
      ctx.lineTo(x * BLOCK_SIZE, ROWS * BLOCK_SIZE)
      ctx.stroke()
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath()
      ctx.moveTo(0, y * BLOCK_SIZE)
      ctx.lineTo(COLS * BLOCK_SIZE, y * BLOCK_SIZE)
      ctx.stroke()
    }

    // Settled blocks
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const gem = grid[r][c]
        if (gem !== null) {
          drawBlock(c * BLOCK_SIZE, r * BLOCK_SIZE, gem)
        }
      }
    }

    // Active falling piece
    if (piece) {
      for (let i = 0; i < 3; i++) {
        const y = (piece.row + i) * BLOCK_SIZE
        drawBlock(piece.col * BLOCK_SIZE, y, piece.gems[i], true)
      }
    }

    // Game Over Overlay
    if (isGameOver) {
      ctx.fillStyle = "rgba(0, 0, 128, 0.75)"
      ctx.fillRect(10, 100, COLS * BLOCK_SIZE - 20, 90)
      ctx.strokeStyle = "#FFFFFF"
      ctx.strokeRect(10, 100, COLS * BLOCK_SIZE - 20, 90)

      ctx.fillStyle = "#FFFF00"
      ctx.font = "bold 14px monospace"
      ctx.textAlign = "center"
      ctx.fillText("DISK FULL!", (COLS * BLOCK_SIZE) / 2, 130)
      ctx.font = "11px monospace"
      ctx.fillStyle = "#FFFFFF"
      ctx.fillText("Compression Halted.", (COLS * BLOCK_SIZE) / 2, 152)
      ctx.fillText("Press R to Defrag", (COLS * BLOCK_SIZE) / 2, 172)
    }

    // Update info bar labels in the dialog
    const ratioEl = document.getElementById("ds-ratio")
    const freeEl = document.getElementById("ds-free")
    const scoreEl = document.getElementById("ds-score")
    if (ratioEl) ratioEl.textContent = `${ratio}:1`
    if (freeEl) freeEl.textContent = `${freeMb} MB`
    if (scoreEl) scoreEl.textContent = `${score}`
  }

  function drawBlock(x, y, gemId, isActive = false) {
    const file = FILE_TYPES[gemId]
    ctx.fillStyle = file.bg
    ctx.fillRect(x + 1, y + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2)

    // 3D Bevel
    ctx.strokeStyle = isActive ? "#FFFFFF" : "#CCCCCC"
    ctx.strokeRect(x + 1, y + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2)

    // Center icon/glyph
    ctx.font = "12px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(file.text, x + BLOCK_SIZE / 2, y + BLOCK_SIZE / 2 + 1)
  }

  function gameLoop() {
    if (!isGameOver) {
      dropCounter++
      if (dropCounter >= dropInterval) {
        dropPiece()
        dropCounter = 0
      }
    }
    render()
    animId = requestAnimationFrame(gameLoop)
  }

  // Konami code: Stacker 4.0 kicks in and squeezes away the bottom three rows
  function konami(e) {
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
    konamiAt = k === KONAMI[konamiAt] ? konamiAt + 1 : k === KONAMI[0] ? 1 : 0
    if (konamiAt < KONAMI.length) return
    konamiAt = 0
    achieve("unlock", "konami")
    new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(() => {})
    if (isGameOver) return
    for (let r = ROWS - 3; r < ROWS; r++) grid[r].fill(null)
    freeMb += 3 * COLS * 16
    applyGravity()
    render()
  }

  function handleKeyDown(e) {
    konami(e)
    if (isGameOver) {
      if (e.key === "r" || e.key === "R") {
        grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
        score = 0
        ratio = 1.0
        freeMb = 512
        isGameOver = false
        spawnPiece()
        render()
      }
      return
    }

    switch (e.key) {
      case "ArrowLeft":
      case "a":
        moveSide(-1)
        break
      case "ArrowRight":
      case "d":
        moveSide(1)
        break
      case "ArrowUp":
      case "w":
      case " ":
        cyclePiece()
        break
      case "ArrowDown":
      case "s":
        dropPiece()
        break
      case "Enter":
        instantDrop()
        break
    }
  }

  const win = await dialog({
    label: "DriveSqueeze 3 - Drive C: Compression",
    width: 380,
    height: 400,
    pivot: "center",
    closable: true,
    maximizable: false,
    resizable: false,
    content: {
      tag: ".rows.h-full.pa-xs.gap-xs",
      content: [
        // Win98 DriveSpace Style Top Status Box
        {
          tag: ".inset.pa-xs.bg-white.text-xs",
          style: { fontFamily: "monospace", border: "2px inset #fff" },
          content: [
            {
              tag: "div",
              content: "Compressing Volume: [C:] (DRVSPACE.000)",
            },
            {
              tag: ".cols.justify-between",
              content: [
                { tag: "span", content: ["Ratio: ", { tag: "b#ds-ratio", content: "1.0:1" }] },
                { tag: "span", content: ["Free: ", { tag: "b#ds-free", content: "512 MB" }] },
                { tag: "span", content: ["Saved: ", { tag: "b#ds-score", content: "0" }] },
              ],
            },
          ],
        },
        // Main Game Container (Canvas + Legend Side-by-Side)
        {
          tag: ".cols.grow.gap-xs.align-center.justify-center",
          content: [
            // Sega Columns Field
            {
              tag: "canvas#ds-canvas",
              width: COLS * BLOCK_SIZE,
              height: ROWS * BLOCK_SIZE,
              style: {
                border: "2px inset #808080",
                background: "#000",
                imageRendering: "pixelated",
              },
              created(el) {
                canvas = el
                ctx = canvas.getContext("2d")
              },
            },
            // Cluster File Type Legend
            {
              tag: ".rows.gap-2xs.pa-xs.text-2xs",
              style: { width: "160px", border: "1px solid #808080", background: "#c0c0c0" },
              content: [
                { tag: "b.text-center", content: "Cluster File Types" },
                ...FILE_TYPES.map((f) => ({
                  tag: ".cols.align-center.gap-2xs",
                  content: [
                    {
                      tag: "span",
                      style: `display:inline-block;width:16px;height:16px;background:${f.bg};color:#fff;text-align:center;line-height:16px;border:1px outset #fff;font-size:10px;`,
                      content: f.text,
                    },
                    { tag: "span", content: f.label },
                  ],
                })),
                { tag: "hr.w-full" },
                {
                  tag: "div.text-muted",
                  style: { fontSize: "10px", lineHeight: "1.2" },
                  content: "Align 3+ matching files horizontally, vertically, or diagonally to squeeze disk space.",
                },
                {
                  tag: "div.mt-xs",
                  style: { fontSize: "10px", fontWeight: "bold" },
                  content: "↑/Space: Cycle\n←/→: Shift\n↓: Soft Drop\nEnter: Slam",
                },
              ],
            },
          ],
        },
      ],
    },
  })

  // Start loop
  window.addEventListener("keydown", handleKeyDown)
  spawnPiece()
  gameLoop()

  win.on("close", () => {
    window.removeEventListener("keydown", handleKeyDown)
    if (animId) cancelAnimationFrame(animId)
    app.destroy()
  })
}