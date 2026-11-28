// Minesweeper engine: board shapes, the rules, and a solver that thinks like a
// careful player. No screen code here: script.js draws and handles clicks,
// generator-worker.js runs the board generator off the main thread.
//
// What the solver is used for:
//   no-guess boards  the generator only keeps a board the solver can finish
//                    from the first click without ever guessing
//   Mindless mode    ...using only the simplest rule (a number already has
//                    all its mines / all its free squares)
//   Autopilot mode   applies that simplest rule for you during play, and its
//                    boards always need at least one harder deduction
//   Guess punishment checks whether a clicked square *could* be a mine given
//                    what's on screen, and if so, quietly makes it one
//
// Works as a plain <script> (window.MSEngine), in a worker (importScripts),
// and in Node (for testing).

;(function (root) {
  "use strict"

  /* MARK: shapes
  =============== */

  // Pixel sizes. Squares match the classic 16 px sprites.
  const SQ = 16
  const HEX_W = 16 // pointy-top hexagon, width
  const HEX_S = HEX_W / Math.sqrt(3) // its side (and circumradius)
  const TRI_A = 20 // triangle side
  const TRI_H = (TRI_A * Math.sqrt(3)) / 2

  // Mine density and size of the three classic presets
  const DIFFICULTIES = {
    beginner: { cells: 64, mines: 10, aspect: 1 },
    intermediate: { cells: 256, mines: 40, aspect: 1 },
    expert: { cells: 480, mines: 99, aspect: 30 / 16 },
  }

  // Square boards with a shape cut out of them. u, v run from -1 to 1.
  const MASKS = {
    classic: () => true,
    cross: (u, v) => Math.abs(u) < 0.36 || Math.abs(v) < 0.36,
    diamond: (u, v) => Math.abs(u) + Math.abs(v) <= 1.08,
    donut: (u, v) => {
      const d = u * u + v * v
      return d >= 0.17 && d <= 1.02
    },
    heart: (u, v) => {
      const x = u * 1.22
      const y = -v * 1.28 + 0.18
      const a = x * x + y * y - 1
      return a * a * a - x * x * y * y * y <= 0
    },
  }

  const SHAPES = {
    classic: { label: "Classic", tiling: "square" },
    hexagons: { label: "Hexagons", tiling: "hex" },
    triangles: { label: "Triangles", tiling: "tri" },
    cross: { label: "Cross", tiling: "square" },
    diamond: { label: "Diamond", tiling: "square" },
    donut: { label: "Donut", tiling: "square" },
    heart: { label: "Heart", tiling: "square" },
  }

  // Polygons in whole-number units (so shared corners match exactly), plus
  // the size of one unit in pixels.
  function polygons(shape, rows, cols) {
    const tiling = SHAPES[shape]?.tiling ?? "square"
    const list = []
    if (tiling === "hex") {
      // units: x = half a hexagon's width, y = half its side
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = 2 * c + (r & 1) + 1
          const cy = 3 * r + 2
          list.push({
            pts: [[cx, cy - 2], [cx + 1, cy - 1], [cx + 1, cy + 1], [cx, cy + 2], [cx - 1, cy + 1], [cx - 1, cy - 1]],
            row: r,
            col: c,
          })
        }
      }
      return { list, ux: HEX_W / 2, uy: HEX_S / 2, tiling }
    }
    if (tiling === "tri") {
      // units: x = half a side, y = one row
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const up = (r + c) % 2 === 0
          list.push({
            pts: up ? [[c + 1, r], [c + 2, r + 1], [c, r + 1]] : [[c, r], [c + 2, r], [c + 1, r + 1]],
            row: r,
            col: c,
            up,
          })
        }
      }
      return { list, ux: TRI_A / 2, uy: TRI_H, tiling }
    }
    const keep = MASKS[shape] ?? MASKS.classic
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = ((c + 0.5) / cols) * 2 - 1
        const v = ((r + 0.5) / rows) * 2 - 1
        if (!keep(u, v)) continue
        list.push({ pts: [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]], row: r, col: c })
      }
    }
    return { list, ux: SQ, uy: SQ, tiling }
  }

  /**
   * A board's cells, their neighbours (any cell sharing a corner) and their
   * on-screen polygons.
   */
  function buildTopology(shape, rows, cols) {
    const { list, ux, uy, tiling } = polygons(shape, rows, cols)

    // neighbours = cells that share at least one corner
    const byVertex = new Map()
    list.forEach((cell, i) => {
      for (const [x, y] of cell.pts) {
        const key = x * 4096 + y
        if (!byVertex.has(key)) byVertex.set(key, [])
        byVertex.get(key).push(i)
      }
    })
    let neighbors = list.map((cell, i) => {
      const set = new Set()
      for (const [x, y] of cell.pts) for (const j of byVertex.get(x * 4096 + y)) if (j !== i) set.add(j)
      return [...set]
    })

    // keep only the biggest connected piece: islands would need a guess
    const seen = new Int32Array(list.length).fill(-1)
    let bestId = -1
    let bestSize = 0
    for (let i = 0; i < list.length; i++) {
      if (seen[i] !== -1) continue
      const stack = [i]
      seen[i] = i
      let size = 0
      while (stack.length) {
        const k = stack.pop()
        size++
        for (const n of neighbors[k]) if (seen[n] === -1) {
          seen[n] = i
          stack.push(n)
        }
      }
      if (size > bestSize) {
        bestSize = size
        bestId = i
      }
    }
    const remap = new Int32Array(list.length).fill(-1)
    const kept = []
    list.forEach((cell, i) => {
      if (seen[i] === bestId) {
        remap[i] = kept.length
        kept.push(cell)
      }
    })
    neighbors = kept.map((_, newI) => {
      const oldI = list.indexOf(kept[newI])
      return neighbors[oldI].map((n) => remap[n]).filter((n) => n !== -1)
    })

    // pixels, with the board's top-left corner at 0,0
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const cell of kept) for (const [x, y] of cell.pts) {
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }
    const cells = kept.map((cell) => {
      const poly = cell.pts.map(([x, y]) => [(x - minX) * ux, (y - minY) * uy])
      let cx = 0
      let cy = 0
      for (const [x, y] of poly) {
        cx += x
        cy += y
      }
      cx /= poly.length
      cy /= poly.length
      if (tiling === "tri") cy = cell.up ? poly[2][1] - TRI_H / 3 : poly[0][1] + TRI_H / 3
      return { poly, cx, cy, row: cell.row, col: cell.col, up: cell.up }
    })

    let maxNeighbors = 0
    for (const n of neighbors) maxNeighbors = Math.max(maxNeighbors, n.length)

    return {
      shape,
      tiling,
      rows,
      cols,
      cells,
      neighbors,
      maxNeighbors,
      width: Math.ceil((maxX - minX) * ux),
      height: Math.ceil((maxY - minY) * uy),
    }
  }

  // columns that make a board roughly `aspect` wide for its height
  function colsFor(tiling, rows, aspect) {
    if (tiling === "hex") return Math.max(4, Math.round((aspect * rows * (1.5 * HEX_S)) / HEX_W))
    if (tiling === "tri") return Math.max(5, Math.round(aspect * rows * Math.sqrt(3) - 1))
    return Math.max(4, Math.round(rows * aspect))
  }

  /** A preset ("beginner" …) board for any shape, about as big as the classic one. */
  function presetBoard(shape, difficulty) {
    const preset = DIFFICULTIES[difficulty] ?? DIFFICULTIES.beginner
    const tiling = SHAPES[shape]?.tiling ?? "square"
    let best = null
    for (let rows = 4; rows <= 40; rows++) {
      const cols = colsFor(tiling, rows, preset.aspect)
      const topo = buildTopology(shape, rows, cols)
      const diff = Math.abs(topo.cells.length - preset.cells)
      if (!best || diff < best.diff) best = { topo, diff }
      if (topo.cells.length > preset.cells * 1.3) break
    }
    const topo = best.topo
    const mines = Math.max(1, Math.round((topo.cells.length * preset.mines) / preset.cells))
    return { topo, mines }
  }

  /** The most mines a board can hold and still have a free first click. */
  function maxMines(topo) {
    return Math.max(1, Math.min(Math.round(topo.cells.length / 3), topo.cells.length - topo.maxNeighbors - 1))
  }

  function countsFor(topo, mines) {
    const counts = new Uint8Array(topo.cells.length)
    topo.neighbors.forEach((list, i) => {
      let n = 0
      for (const j of list) n += mines[j]
      counts[i] = n
    })
    return counts
  }

  /* MARK: the solver
  =================== */

  // What a player knows: which cells are open (with their numbers) and which
  // closed cells are proven mines. Returns the closed cells that are certainly
  // safe and certainly mines, using rules up to `level`:
  //   "trivial"  one number at a time
  //   "full"     also pairs of overlapping numbers, small exhaustive searches
  //              and the total mine count
  function deduce(topo, open, counts, provenMine, minesTotal, level) {
    const n = topo.cells.length
    const safe = new Set()
    const mine = new Set()

    const constraints = []
    const byCell = Array.from({ length: n }, () => [])
    for (let i = 0; i < n; i++) {
      if (!open[i]) continue
      let need = counts[i]
      const cells = []
      for (const j of topo.neighbors[i]) {
        if (open[j]) continue
        if (provenMine[j]) need--
        else cells.push(j)
      }
      if (!cells.length) continue
      const k = constraints.length
      constraints.push({ cells, need })
      for (const j of cells) byCell[j].push(k)
    }

    // one number at a time
    for (const { cells, need } of constraints) {
      if (need === 0) for (const j of cells) safe.add(j)
      else if (need === cells.length) for (const j of cells) mine.add(j)
    }
    if (level === "trivial" || safe.size || mine.size) return { safe: [...safe], mine: [...mine] }

    // pairs of overlapping numbers
    const done = new Set()
    for (let a = 0; a < constraints.length; a++) {
      const A = constraints[a]
      const setA = new Set(A.cells)
      for (const cell of A.cells) {
        for (const b of byCell[cell]) {
          if (b <= a) continue
          const key = a * 100003 + b
          if (done.has(key)) continue
          done.add(key)
          const B = constraints[b]
          const setB = new Set(B.cells)
          const onlyA = A.cells.filter((j) => !setB.has(j))
          const onlyB = B.cells.filter((j) => !setA.has(j))
          const both = A.cells.length - onlyA.length
          const maxI = Math.min(both, A.need, B.need)
          const minI = Math.max(0, A.need - onlyA.length, B.need - onlyB.length)
          for (const [need, only] of [[A.need, onlyA], [B.need, onlyB]]) {
            if (!only.length) continue
            if (need - maxI === only.length) for (const j of only) mine.add(j)
            else if (need - minI === 0) for (const j of only) safe.add(j)
          }
        }
      }
    }
    if (safe.size || mine.size) return { safe: [...safe], mine: [...mine] }

    // exhaustive search of each separate frontier region, then the mine count
    const result = enumerate(topo, open, provenMine, constraints, byCell, minesTotal)
    for (const j of result.safe) safe.add(j)
    for (const j of result.mine) mine.add(j)
    return { safe: [...safe], mine: [...mine] }
  }

  const ENUM_NODE_BUDGET = 60000

  function enumerate(topo, open, provenMine, constraints, byCell, minesTotal) {
    const n = topo.cells.length
    const safe = []
    const mine = []

    // frontier regions: cells joined through shared numbers
    const regionOf = new Int32Array(n).fill(-1)
    const regions = []
    for (let i = 0; i < n; i++) {
      if (regionOf[i] !== -1 || !byCell[i].length) continue
      const cells = []
      const cons = new Set()
      const stack = [i]
      regionOf[i] = regions.length
      while (stack.length) {
        const j = stack.pop()
        cells.push(j)
        for (const k of byCell[j]) {
          if (cons.has(k)) continue
          cons.add(k)
          for (const m of constraints[k].cells) if (regionOf[m] === -1) {
            regionOf[m] = regions.length
            stack.push(m)
          }
        }
      }
      regions.push({ cells, cons: [...cons] })
    }

    let unknownTotal = 0
    let proven = 0
    for (let i = 0; i < n; i++) {
      if (open[i]) continue
      if (provenMine[i]) proven++
      else unknownTotal++
    }
    let frontierTotal = 0
    for (const r of regions) frontierTotal += r.cells.length
    const interior = unknownTotal - frontierTotal
    const remaining = minesTotal - proven

    // every solution of each region: which counts are possible, and for each
    // count which cells can be a mine / can be safe
    let allSolved = true
    for (const region of regions) {
      region.byCount = solveRegion(region, constraints)
      if (!region.byCount) allSolved = false
    }

    if (!allSolved) {
      // still use what each region forces on its own
      for (const region of regions) {
        if (!region.byCount) continue
        collectForced(region, [...region.byCount.keys()], safe, mine)
      }
      return { safe, mine }
    }

    // which counts each region can have, given the others and the interior
    const sums = regions.map((r) => [...r.byCount.keys()])
    for (let i = 0; i < regions.length; i++) {
      let reach = new Set([0])
      for (let j = 0; j < regions.length; j++) {
        if (j === i) continue
        const next = new Set()
        for (const s of reach) for (const k of sums[j]) if (s + k <= remaining) next.add(s + k)
        reach = next
      }
      const valid = sums[i].filter((k) => {
        for (const s of reach) {
          const z = remaining - k - s
          if (z >= 0 && z <= interior) return true
        }
        return false
      })
      collectForced(regions[i], valid, safe, mine)
    }

    // the interior: cells next to no number at all. Which totals can it hold?
    if (interior > 0) {
      let reach = new Set([0])
      for (const list of sums) {
        const next = new Set()
        for (const s of reach) for (const k of list) if (s + k <= remaining) next.add(s + k)
        reach = next
      }
      const totals = new Set()
      for (const s of reach) {
        const z = remaining - s
        if (z >= 0 && z <= interior) totals.add(z)
      }
      const only = totals.size === 1 ? [...totals][0] : null
      if (only === 0 || only === interior) {
        for (let i = 0; i < n; i++) {
          if (open[i] || provenMine[i] || byCell[i].length) continue
          ;(only === 0 ? safe : mine).push(i)
        }
      }
    }
    return { safe, mine }
  }

  function collectForced(region, validCounts, safe, mine) {
    if (!validCounts.length) return
    region.cells.forEach((cell, idx) => {
      let canMine = false
      let canSafe = false
      for (const k of validCounts) {
        const info = region.byCount.get(k)
        if (info.mine[idx]) canMine = true
        if (info.safe[idx]) canSafe = true
      }
      if (canMine && !canSafe) mine.push(cell)
      if (canSafe && !canMine) safe.push(cell)
    })
  }

  // All mine layouts of one frontier region (null if there are too many to try)
  function solveRegion(region, constraints) {
    const cells = region.cells
    const index = new Map(cells.map((c, i) => [c, i]))
    const cons = region.cons.map((k) => ({
      cells: constraints[k].cells.map((c) => index.get(c)),
      need: constraints[k].need,
    }))
    const consOf = cells.map(() => [])
    cons.forEach((c, k) => c.cells.forEach((i) => consOf[i].push(k)))
    const placed = new Int32Array(cons.length) // mines so far
    const left = Int32Array.from(cons, (c) => c.cells.length) // undecided cells
    const value = new Int8Array(cells.length)
    const byCount = new Map()
    let nodes = 0
    let aborted = false

    function record(count) {
      let info = byCount.get(count)
      if (!info) {
        info = { mine: new Uint8Array(cells.length), safe: new Uint8Array(cells.length) }
        byCount.set(count, info)
      }
      for (let i = 0; i < cells.length; i++) {
        if (value[i]) info.mine[i] = 1
        else info.safe[i] = 1
      }
    }

    function dfs(i, count) {
      if (aborted) return
      if (++nodes > ENUM_NODE_BUDGET) {
        aborted = true
        return
      }
      if (i === cells.length) return record(count)
      for (const v of [0, 1]) {
        let ok = true
        for (const k of consOf[i]) {
          const p = placed[k] + v
          const l = left[k] - 1
          if (p > cons[k].need || p + l < cons[k].need) {
            ok = false
            break
          }
        }
        if (!ok) continue
        value[i] = v
        for (const k of consOf[i]) {
          placed[k] += v
          left[k]--
        }
        dfs(i + 1, count + v)
        for (const k of consOf[i]) {
          placed[k] -= v
          left[k]++
        }
      }
      value[i] = 0
    }
    dfs(0, 0)
    return aborted ? null : byCount
  }

  /* MARK: playing it out
  ======================= */

  // Opens cells the way the game does: a 0 opens its neighbours too.
  function flood(topo, open, counts, start, onOpen) {
    const stack = [start]
    while (stack.length) {
      const i = stack.pop()
      if (open[i]) continue
      open[i] = 1
      onOpen?.(i)
      if (counts[i] === 0) for (const j of topo.neighbors[i]) if (!open[j]) stack.push(j)
    }
  }

  /**
   * Plays a board from the first click using only deduction.
   * Returns how far it got, and how often it needed more than the simplest rule.
   */
  function simulate(topo, mines, minesTotal, first, level) {
    const n = topo.cells.length
    const counts = countsFor(topo, mines)
    const open = new Uint8Array(n)
    const proven = new Uint8Array(n)
    let opened = 0
    flood(topo, open, counts, first, () => opened++)
    const safeTotal = n - minesTotal
    let hardSteps = 0
    while (opened < safeTotal) {
      let found = deduce(topo, open, counts, proven, minesTotal, "trivial")
      if (!found.safe.length && !found.mine.length) {
        if (level === "trivial") break
        found = deduce(topo, open, counts, proven, minesTotal, "full")
        if (!found.safe.length && !found.mine.length) break
        hardSteps++
      }
      for (const j of found.mine) proven[j] = 1
      for (const j of found.safe) if (!open[j]) flood(topo, open, counts, j, () => opened++)
    }
    return { solved: opened >= safeTotal, opened, open, proven, hardSteps }
  }

  /* MARK: generating boards
  ========================== */

  function rng(seed) {
    // mulberry32: small, fast, good enough for shuffling mines
    let a = seed >>> 0
    return () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = a
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  /**
   * A mine layout for a first click on `first`.
   * options.guarantee: false (plain random, first click safe),
   *   "full" (solvable without guessing), "trivial" (solvable with the
   *   simplest rule only: Mindless)
   * options.requireHard: also needs a deduction beyond the simplest rule
   *   (Autopilot, which does the simple ones for you)
   * options.timeLimit: ms to keep trying
   * options.maxTries / options.seed: for boards that must come out the same
   *   everywhere (the daily board), try a fixed number of times instead
   */
  function generate(topo, minesTotal, first, options = {}) {
    const n = topo.cells.length
    const random = rng(options.seed ?? (Math.random() * 2 ** 32) >>> 0)
    const zone = new Set([first, ...topo.neighbors[first]])
    const pool = []
    for (let i = 0; i < n; i++) if (!zone.has(i)) pool.push(i)
    minesTotal = Math.min(minesTotal, pool.length)

    const mines = new Uint8Array(n)
    // shuffle and take the first minesTotal
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    for (let i = 0; i < minesTotal; i++) mines[pool[i]] = 1

    if (!options.guarantee) return { mines, solvable: null, tries: 0 }

    const level = options.guarantee === "trivial" ? "trivial" : "full"
    const wantHard = Boolean(options.requireHard) && level === "full"
    const deadline = options.maxTries ? Infinity : Date.now() + (options.timeLimit ?? 3000)
    const maxTries = options.maxTries ?? Infinity
    const good = (r) => r.solved && (!wantHard || r.hardSteps > 0)

    let result = simulate(topo, mines, minesTotal, first, level)
    let fallback = result.solved ? mines.slice() : null // solvable, even if too easy
    let tries = 0
    while (!good(result) && Date.now() < deadline && tries < maxTries) {
      tries++
      // Move one mine. Prefer one touching the place where the solver got
      // stuck, and put it somewhere the solver hasn't reached yet.
      const open = result.open
      const stuckMines = []
      const farFree = []
      const anyFree = []
      for (const i of pool) {
        if (mines[i]) {
          if (!result.proven[i] && topo.neighbors[i].some((j) => open[j])) stuckMines.push(i)
        } else if (!open[i]) {
          anyFree.push(i)
          if (!topo.neighbors[i].some((j) => open[j])) farFree.push(i)
        }
      }
      const minesNow = pool.filter((i) => mines[i])
      const from = stuckMines.length && random() < 0.85
        ? stuckMines[Math.floor(random() * stuckMines.length)]
        : minesNow[Math.floor(random() * minesNow.length)]
      const targets = farFree.length && random() < 0.8 ? farFree : anyFree.length ? anyFree : pool.filter((i) => !mines[i])
      if (!targets.length || from === undefined) break
      const to = targets[Math.floor(random() * targets.length)]
      mines[from] = 0
      mines[to] = 1
      const next = simulate(topo, mines, minesTotal, first, level)
      if (next.solved && !fallback) fallback = mines.slice()
      // keep the move if it got at least as far (or it's an easy board we
      // need to make harder); otherwise put the mine back, mostly
      const better = next.opened >= result.opened || (wantHard && result.solved) || random() < 0.05
      if (better) result = next
      else {
        mines[to] = 0
        mines[from] = 1
      }
    }
    if (good(result)) return { mines, solvable: true, hard: result.hardSteps, tries }
    if (fallback) return { mines: fallback, solvable: true, hard: 0, tries }
    return { mines, solvable: false, tries }
  }

  /* MARK: guess punishment
  ========================= */

  const QUERY_NODE_BUDGET = 400000

  /**
   * Is there a layout that fits every number on screen (and the mine count)
   * where `cell` is a mine (wantMine) or safe (!wantMine)? Returns that layout
   * (a full mines array), null if there is none, or undefined if the search
   * ran out of time (too many possibilities to be sure).
   */
  function findLayout(topo, open, counts, minesTotal, cell, wantMine) {
    const n = topo.cells.length
    const cons = []
    const consOf = Array.from({ length: n }, () => [])
    for (let i = 0; i < n; i++) {
      if (!open[i]) continue
      const cells = topo.neighbors[i].filter((j) => !open[j])
      if (!cells.length) continue
      const k = cons.length
      cons.push({ cells, need: counts[i] })
      for (const j of cells) consOf[j].push(k)
    }
    const frontier = []
    const interior = []
    for (let i = 0; i < n; i++) {
      if (open[i]) continue
      if (consOf[i].length) frontier.push(i)
      else interior.push(i)
    }
    // the clicked cell first, then neighbours of what's decided (prunes early)
    frontier.sort((a, b) => (a === cell ? -1 : b === cell ? 1 : 0))

    const placed = new Int32Array(cons.length)
    const left = Int32Array.from(cons, (c) => c.cells.length)
    const value = new Int8Array(n)
    const cellIsInterior = !consOf[cell]?.length && !open[cell]
    let nodes = 0
    let aborted = false
    let found = null

    function dfs(i, count) {
      if (found || aborted) return
      if (++nodes > QUERY_NODE_BUDGET) {
        aborted = true
        return
      }
      if (count > minesTotal) return
      if (i === frontier.length) {
        const rest = minesTotal - count
        const lo = cellIsInterior && wantMine ? 1 : 0
        const hi = interior.length - (cellIsInterior && !wantMine ? 1 : 0)
        if (rest >= lo && rest <= hi) found = { frontierCount: count }
        return
      }
      const c = frontier[i]
      const choices = c === cell ? [wantMine ? 1 : 0] : [0, 1]
      for (const v of choices) {
        let ok = true
        for (const k of consOf[c]) {
          const p = placed[k] + v
          if (p > cons[k].need || p + left[k] - 1 < cons[k].need) {
            ok = false
            break
          }
        }
        if (!ok) continue
        value[c] = v
        for (const k of consOf[c]) {
          placed[k] += v
          left[k]--
        }
        dfs(i + 1, count + v)
        for (const k of consOf[c]) {
          placed[k] -= v
          left[k]++
        }
        if (found) return
      }
      value[c] = 0
    }
    dfs(0, 0)
    if (aborted) return undefined
    if (!found) return null

    const mines = new Uint8Array(n)
    for (const c of frontier) mines[c] = value[c]
    let rest = minesTotal - found.frontierCount
    const spots = interior.filter((c) => c !== cell)
    if (cellIsInterior && wantMine) {
      mines[cell] = 1
      rest--
    }
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[spots[i], spots[j]] = [spots[j], spots[i]]
    }
    for (let i = 0; i < rest; i++) mines[spots[i]] = 1
    return mines
  }

  /**
   * Closed cells that are certainly safe / certainly mines right now, working
   * only from the numbers on screen (for Hint, and for Guess punishment's
   * fairness check).
   */
  function provablySafe(topo, open, counts, minesTotal) {
    const proven = new Uint8Array(topo.cells.length)
    for (let round = 0; round < 50; round++) {
      const found = deduce(topo, open, counts, proven, minesTotal, "full")
      for (const j of found.mine) proven[j] = 1
      if (found.safe.length) return { safe: found.safe, mine: provenList(proven) }
      if (!found.mine.length) break
    }
    return { safe: [], mine: provenList(proven) }
  }

  function provenList(proven) {
    const list = []
    proven.forEach((v, i) => v && list.push(i))
    return list
  }

  /**
   * The fewest clicks that clear a board (its "3BV"): one per opening (a
   * patch of 0s with the numbers around it), plus one per number that isn't
   * on the edge of an opening. Flags not needed.
   */
  function minimumClicks(topo, mines, counts) {
    const n = topo.cells.length
    const done = new Uint8Array(n)
    let clicks = 0
    for (let i = 0; i < n; i++) {
      if (done[i] || mines[i] || counts[i] !== 0) continue
      clicks++
      const stack = [i]
      done[i] = 1
      while (stack.length) {
        const k = stack.pop()
        if (counts[k] !== 0) continue
        for (const j of topo.neighbors[k]) {
          if (done[j] || mines[j]) continue
          done[j] = 1
          stack.push(j)
        }
      }
    }
    for (let i = 0; i < n; i++) if (!done[i] && !mines[i]) clicks++
    return clicks
  }

  /** A whole number from a string, for seeding (FNV-1a). */
  function hashSeed(text) {
    let h = 0x811c9dc5
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i)
      h = Math.imul(h, 0x01000193)
    }
    return h >>> 0
  }

  root.MSEngine = {
    minimumClicks,
    hashSeed,
    SHAPES,
    DIFFICULTIES,
    buildTopology,
    presetBoard,
    maxMines,
    countsFor,
    deduce,
    flood,
    simulate,
    generate,
    findLayout,
    provablySafe,
  }
})(typeof self !== "undefined" ? self : globalThis)
