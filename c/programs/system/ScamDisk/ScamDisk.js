import { dialog } from "/42/ui/layout/dialog.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
const achieve = (method, id, ...args) => achievementsReady.then((a) => a?.[method]?.("scamdisk." + id, ...args)).catch(() => {})
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

const GRID_COLS = 28
const GRID_ROWS = 14

// Cluster types
const T_UNSCANNED = 0 // [░] Unscanned
const T_CLEAN     = 1 // [■] Clean & Repaired cluster
const T_FRAG      = 2 // [/] Fragmented sector (Health pickup)
const T_BAD       = 3 // [B] Bad Sector Boss

export async function launchApp(app) {
  let textEl

  // Player Stats
  let player = {
    x: 1,
    y: 1,
    hp: 100,
    maxHp: 100,
    level: 1,
    xp: 0,
    xpNext: 50,
    atk: 14,
    def: 4,
  }

  // Dungeon / Disk State
  let clusters = []
  let enemies = []
  let floor = 1
  let log = [
    "Microsoft ScamDisk 98 - Surface Scan in progress.",
    "Drive C: FAT16 cluster analysis initialized.",
    "Use Arrow keys or WASD to navigate sectors.",
  ]
  let isGameOver = false
  let hurtThisFloor = false
  let konamiAt = 0

  function addLog(msg) {
    log.push(msg)
    if (log.length > 5) log.shift()
  }

  function initDiskFloor() {
    clusters = Array.from({ length: GRID_ROWS }, () =>
      Array(GRID_COLS).fill(T_UNSCANNED)
    )
    enemies = []
    hurtThisFloor = false

    player.x = 1
    player.y = 1
    clusters[player.y][player.x] = T_CLEAN

    // Spawn fragmented recovery sectors [/]
    const fragCount = 5 + Math.floor(Math.random() * 4)
    for (let i = 0; i < fragCount; i++) {
      const rx = Math.floor(Math.random() * (GRID_COLS - 2)) + 1
      const ry = Math.floor(Math.random() * (GRID_ROWS - 2)) + 1
      if (rx !== player.x || ry !== player.y) {
        clusters[ry][rx] = T_FRAG
      }
    }

    // Spawn Bad Sector Bosses [B]
    const bossCount = 2 + floor
    for (let i = 0; i < bossCount; i++) {
      const bx = Math.floor(Math.random() * (GRID_COLS - 4)) + 3
      const by = Math.floor(Math.random() * (GRID_ROWS - 4)) + 3
      if (clusters[by][bx] !== T_FRAG && (bx !== player.x || by !== player.y)) {
        clusters[by][bx] = T_BAD
        enemies.push({
          x: bx,
          y: by,
          hp: 25 + floor * 15,
          maxHp: 25 + floor * 15,
          atk: 8 + floor * 4,
          // Incident 0042: one sector on the first cylinder has been sticky since 1993.
          name: floor === 1 && !enemies.some(e => e.name === "BAD_SECTOR_#0042") ? "BAD_SECTOR_#0042" : `BAD_SECTOR_#${Math.floor(1000 + Math.random() * 9000)}`,
        })
      }
    }
    if (enemies.some(e => e.name === "BAD_SECTOR_#0042")) addLog("Sector 0042: sticky (sugar, caffeine, 1993). Resistant to repair.")

    addLog(`Scanning Track ${floor * 128} - Cylinder ${floor}...`)
  }

  function movePlayer(dx, dy) {
    if (isGameOver) return

    const nx = player.x + dx
    const ny = player.y + dy

    // Boundary check
    if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) {
      addLog("Track limit reached. Sector unaddressable.")
      render()
      return
    }

    // Check if target tile holds a Bad Sector enemy
    const targetEnemy = enemies.find((e) => e.x === nx && e.y === ny)
    if (targetEnemy) {
      // Attack the Bad Sector
      const dmg = Math.max(1, player.atk + Math.floor(Math.random() * 6) - 2)
      targetEnemy.hp -= dmg
      addLog(`You scrub ${targetEnemy.name} for ${dmg} I/O damage!`)

      if (targetEnemy.hp <= 0) {
        addLog(`>> ${targetEnemy.name} reallocated! [B] -> [■]`)
        clusters[ny][nx] = T_CLEAN
        enemies = enemies.filter((e) => e !== targetEnemy)
        gainXp(30 + floor * 10)
        achieve("unlock", "kill")
        achieve("increment", "kills")
      }
    } else {
      // Move to tile
      player.x = nx
      player.y = ny

      if (clusters[ny][nx] === T_FRAG) {
        // Collect Fragmented Sector (Health Pack)
        const heal = 25 + floor * 5
        player.hp = Math.min(player.maxHp, player.hp + heal)
        clusters[ny][nx] = T_CLEAN
        addLog(`Defrag kit found at [${nx},${ny}]! Restored +${heal} HP.`)
        achieve("unlock", "kit")
        gainXp(15)
      } else if (clusters[ny][nx] === T_UNSCANNED) {
        // Scan & repair raw sector
        clusters[ny][nx] = T_CLEAN
        gainXp(4)
      }
    }

    // End of player turn: enemy reaction turn
    turnEnemies()

    // Check if current disk cylinder is fully cleared of bad sectors
    if (enemies.length === 0 && !isGameOver) {
      achieve("unlock", "cylinder")
      if (!hurtThisFloor) achieve("unlock", "flawless")
      if (player.hp <= player.maxHp * 0.1) achieve("unlock", "clutch")
      if (clusters.every((row) => !row.includes(T_UNSCANNED))) achieve("unlock", "surface")
      achieve("progress", "floors", floor)
      floor++
      addLog(`>>> CYLINDER CLEARED! Mounting Disk Track ${floor}... <<<`)
      player.hp = Math.min(player.maxHp, player.hp + 20)
      initDiskFloor()
    }

    render()
  }

  function gainXp(amount) {
    player.xp += amount
    if (player.xp >= player.xpNext) {
      player.level++
      player.xp -= player.xpNext
      player.xpNext = Math.floor(player.xpNext * 1.5)
      player.maxHp += 15
      player.hp = player.maxHp
      player.atk += 4
      player.def += 1
      addLog(`*** LEVEL UP! Bus Width upgraded to Lvl ${player.level}! ***`)
      achieve("progress", "level", player.level)
    }
  }

  function turnEnemies() {
    for (const enemy of enemies) {
      const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y)

      // Adjacent enemy strikes player
      if (dist <= 1.45) {
        const rawDmg = Math.max(1, enemy.atk - player.def + Math.floor(Math.random() * 3))
        player.hp -= rawDmg
        hurtThisFloor = true
        addLog(`*CRC ERROR*: ${enemy.name} corrupted you for ${rawDmg} DMG!`)

        if (player.hp <= 0) {
          player.hp = 0
          isGameOver = true
          addLog("FATAL: UNRECOVERABLE DRIVE FAILURE. SYSTEM HALTED.")
          achieve("unlock", "crash")
          break
        }
      } else if (dist < 6) {
        // Simple pathing towards player
        let mx = 0
        let my = 0
        if (enemy.x < player.x) mx = 1
        else if (enemy.x > player.x) mx = -1
        else if (enemy.y < player.y) my = 1
        else if (enemy.y > player.y) my = -1

        const tx = enemy.x + mx
        const ty = enemy.y + my

        // Move if destination is not player and not another enemy
        if (
          (tx !== player.x || ty !== player.y) &&
          !enemies.some((other) => other !== enemy && other.x === tx && other.y === ty)
        ) {
          clusters[enemy.y][enemy.x] = T_CLEAN
          enemy.x = tx
          enemy.y = ty
          clusters[ty][tx] = T_BAD
        }
      }
    }
  }

  function render() {
    if (!textEl) return

    let out = ""

    // Header in authentic MS-DOS ScanDisk cyan/blue banner
    out += "╔═══════════════════════════════════════════════════════════════════════╗\n"
    out += "║                    MICROSOFT SCAMDISK v98.0                           ║\n"
    out += "╚═══════════════════════════════════════════════════════════════════════╝\n"

    // Stat bar
    const hpBar = `HP: ${player.hp}/${player.maxHp}`.padEnd(16)
    const lvlBar = `LVL: ${player.level} (XP: ${player.xp}/${player.xpNext})`.padEnd(20)
    const trackBar = `CYLINDER: ${floor}  BAD REMAINING: ${enemies.length}`
    out += `${hpBar} ${lvlBar} ${trackBar}\n`
    out += "─".repeat(71) + "\n"

    // Cluster Surface Map
    for (let r = 0; r < GRID_ROWS; r++) {
      let rowStr = ""
      for (let c = 0; c < GRID_COLS; c++) {
        if (c === player.x && r === player.y) {
          rowStr += "[☺]" // Read/Write Head (Player)
        } else {
          const enemy = enemies.find((e) => e.x === c && e.y === r)
          if (enemy) {
            rowStr += "[B]" // Bad Sector Boss
          } else {
            switch (clusters[r][c]) {
              case T_UNSCANNED:
                rowStr += "[░]"
                break
              case T_CLEAN:
                rowStr += "[■]"
                break
              case T_FRAG:
                rowStr += "[/]"
                break
              default:
                rowStr += "[?]"
            }
          }
        }
      }
      out += rowStr + "\n"
    }

    out += "─".repeat(71) + "\n"

    // DOS Legend
    out += " Legend: [☺] Read Head   [░] Unscanned   [■] Clean Cluster\n"
    out += "         [/] Frag (+HP)  [B] Bad Sector Boss (Attack with bump)\n"
    out += "─".repeat(71) + "\n"

    // Diagnostic event log
    for (const line of log) {
      out += ` ${line}\n`
    }

    if (isGameOver) {
      out += "\n *** HARD DISK CRASHED! PRESS [R] TO FORMAT & RESTART ***\n"
    }

    textEl.textContent = out
  }

  // Konami code: Norton steps in. Full health, and every bad sector loses half its HP.
  function konami(e) {
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
    konamiAt = k === KONAMI[konamiAt] ? konamiAt + 1 : k === KONAMI[0] ? 1 : 0
    if (konamiAt < KONAMI.length) return
    konamiAt = 0
    achieve("unlock", "konami")
    new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(() => {})
    if (isGameOver) return
    player.hp = player.maxHp
    for (const enemy of enemies) enemy.hp = Math.max(1, Math.ceil(enemy.hp / 2))
    addLog("↑↑↓↓←→←→BA: NORTON DISK DOCTOR ENGAGED. HP restored. Bad sectors weakened.")
    render()
  }

  function handleKeyDown(e) {
    konami(e)
    if (isGameOver) {
      if (e.key === "r" || e.key === "R") {
        player.hp = 100
        player.maxHp = 100
        player.level = 1
        player.xp = 0
        player.xpNext = 50
        player.atk = 14
        player.def = 4
        floor = 1
        isGameOver = false
        log = ["Disk drive re-initialized.", "Ready for surface scan."]
        initDiskFloor()
        render()
      }
      return
    }

    switch (e.key) {
      case "ArrowUp":
      case "w":
      case "W":
        e.preventDefault()
        movePlayer(0, -1)
        break
      case "ArrowDown":
      case "s":
      case "S":
        e.preventDefault()
        movePlayer(0, 1)
        break
      case "ArrowLeft":
      case "a":
      case "A":
        e.preventDefault()
        movePlayer(-1, 0)
        break
      case "ArrowRight":
      case "d":
      case "D":
        e.preventDefault()
        movePlayer(1, 0)
        break
    }
  }

  const win = await dialog({
    label: "ScamDisk - Surface Scan",
    width: 660,
    height: 520,
    pivot: "center",
    closable: true,
    maximizable: false,
    resizable: false,
    content: {
      tag: "pre",
      style: {
        background: "#0000AA",
        color: "#FFFFFF",
        fontFamily: "'Courier New', Courier, monospace",
        fontSize: "12px",
        lineHeight: "1.15",
        margin: "0",
        padding: "8px",
        height: "100%",
        boxSizing: "border-box",
        userSelect: "none",
        overflow: "hidden",
      },
      created(el) {
        textEl = el
      },
    },
  })

  window.addEventListener("keydown", handleKeyDown)
  initDiskFloor()
  render()

  win.on("close", () => {
    window.removeEventListener("keydown", handleKeyDown)
    app.destroy()
  })
}