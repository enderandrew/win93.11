/**
 * JezzBall 93 - Windows 93.11 / Sys42 Edition
 * Originally by ericcitaire, enhanced by enderandrew
 */
import { alert as uiAlert } from "/42/ui/layout/dialog.js";
import { App } from "/42/api/os/App.js";

(function () {
  'use strict';

  const app = new App();

  // Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
  const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null);
  const achieve = (method, ...args) => achievementsReady.then((a) => a?.[method]?.(...args)).catch(() => {});
  let livesLost = 0;
  let konamiUsed = false;
  let gameEnded = false;

  // Native Windows 93.11 Sys42 Alert Bridge
  const alertModal = async (message, options = {}) => {
    const formattedContent = {
      tag: "div",
      style: "white-space: pre-wrap; line-height: 1.45; font-family: inherit;",
      content: message,
    };

    if (uiAlert) {
      await uiAlert(formattedContent, {
        label: options.label ?? "JezzBall 93",
        icon: options.icon ?? "info",
        width: options.width ?? 420,
      });
    } else if (window.top?.sys42?.alert) {
      await window.top.sys42.alert(formattedContent, {
        label: options.label ?? "JezzBall 93",
        icon: options.icon ?? "info",
        width: options.width ?? 420,
      });
    } else if (window.top?.$alert) {
      await window.top.$alert(message.replace(/\n/g, "<br>"));
    } else {
      alert(message);
    }
  };

  // Web Audio Synth for retro sound effects
  let sfxEnabled = true;
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function playTone(freq, type = 'square', duration = 0.08, vol = 0.1) {
    if (!sfxEnabled || !audioCtx) return;
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
  }

  // --- Game Parameters ---
  let bonusCell = null;
  let level = 1;
  const urlMatch = window.location.href.match(/[?&]level=(\d+)/i);
  if (urlMatch) level = Math.max(1, parseInt(urlMatch[1], 10));

  const w = 960;
  const h = 480;
  const sz = 20;
  const r = sz / 2;
  const sr = r * r;
  const ssz = sz * sz;
  const v = 3; // Ball velocity
  const rows = Math.ceil(h / sz);
  const cols = Math.ceil(w / sz);

  let n = level + 1;
  let t = 250 * n;
  let s = false; // false = Vertical (↕), true = Horizontal (↔)
  let clearTarget = 75;
  let isPaused = false;

  let blue = null;
  let red = null;
  let lives = n;
  let timeLeft = t;
  let areaCleared = 0;
  let totalArea = 0;
  let percentageCleared = 0;
  let gameStartedAt = Date.now();
  let lastMouseCoords = null;
  let currentHoverCell = null;

  // --- HUD Elements ---
  const hudLevel = document.getElementById("hud-level");
  const hudLives = document.getElementById("hud-lives");
  const hudPct = document.getElementById("hud-pct");
  const hudTarget = document.getElementById("hud-target");
  const hudTime = document.getElementById("hud-time");
  const progressBar = document.getElementById("progress-bar");
  const orientLabel = document.getElementById("orient-label");
  const orientBtn = document.getElementById("orient-toggle-btn");
  const msgWin = document.getElementById("msg-win");
  const msgLose = document.getElementById("msg-lose");

  // --- Boss Screen Handler (Properly scoped for menu and keydown) ---
  const bossScreen = document.getElementById("boss-screen");
  const toggleBossKey = () => {
    if (!bossScreen) return;
    const isHidden = bossScreen.style.display === "none" || !bossScreen.style.display;
    if (isHidden) achieve("unlock", "jezzball.boss");
    bossScreen.style.display = isHidden ? "block" : "none";
    isPaused = isHidden;
    if (!isPaused) {
      force.resume();
    }
  };

  const bossClose = document.getElementById("boss-close");
  if (bossClose) bossClose.onclick = toggleBossKey;
  const bossResumeBtn = document.getElementById("boss-resume-btn");
  if (bossResumeBtn) bossResumeBtn.onclick = toggleBossKey;

  function updateOrientationUI() {
    orientLabel.textContent = s ? "↔ Horizontal" : "↕ Vertical";
  }

  // Right-Click Orientation Toggle Engine
  function toggleOrientation(coords) {
    s = !s;
    updateOrientationUI();
    playTone(s ? 520 : 680, 'sine', 0.05, 0.08);

    const pos = coords || lastMouseCoords;
    if (pos && currentHoverCell && !currentHoverCell.isWall) {
      previewLocation(currentHoverCell, pos);
    }
  }

  // --- Board Grid Setup ---
  const cells = d3.range(0, rows * cols).map((i) => {
    const c = i % cols;
    const row = Math.floor(i / cols);
    return {
      r: row,
      c: c,
      x: c * sz + r,
      y: row * sz + r,
      isWall: c === 0 || c === cols - 1 || row === 0 || row === rows - 1
    };
  });

  const balls = d3.range(0, n).map((i) => {
    const bx = (w - 4 * sz) * Math.random() + 2 * sz;
    const by = (h - 4 * sz) * Math.random() + 2 * sz;
    return {
      x: bx,
      y: by,
      px: bx + v * (Math.random() > 0.5 ? 1 : -1),
      py: by + v * (Math.random() > 0.5 ? 1 : -1),
      id: i,
      isMoving: true
    };
  });

  const container = d3.select("#playfield-container");
  const svg = container.append("svg").attr("width", w).attr("height", h);

  // --- SVG Defs: Defrag Cluster Texture & 3D Radial Ball Shading ---
  const defs = svg.append("defs");

  // Linear Gradient across full playfield (#wall-gradient)
  // Top-Right (#B400B4) to Bottom-Left (#1c222b)
  const wallGrad = defs.append("linearGradient")
    .attr("id", "wall-gradient")
    .attr("gradientUnits", "userSpaceOnUse")
    .attr("x1", w)
    .attr("y1", 0)
    .attr("x2", 0)
    .attr("y2", h);
  wallGrad.append("stop").attr("offset", "0%").attr("stop-color", "#B400B4");
  wallGrad.append("stop").attr("offset", "100%").attr("stop-color", "#1c222b");

  // Fixed Top-Left Specular Sheen
  const glossGrad = defs.append("radialGradient")
    .attr("id", "ball-gloss")
    .attr("cx", "30%")
    .attr("cy", "30%")
    .attr("r", "70%");
  glossGrad.append("stop").attr("offset", "0%").attr("stop-color", "#ffffff").attr("stop-opacity", "0.95");
  glossGrad.append("stop").attr("offset", "30%").attr("stop-color", "#ffffff").attr("stop-opacity", "0.35");
  glossGrad.append("stop").attr("offset", "65%").attr("stop-color", "#000000").attr("stop-opacity", "0");
  glossGrad.append("stop").attr("offset", "100%").attr("stop-color", "#000000").attr("stop-opacity", "0.7");

  // 5 Color Gradients for 3D Spheres
  const ballColorDefs = [
    { id: "ball-grad-0", light: "#ff9999", main: "#ee2222", dark: "#550000" }, // Red
    { id: "ball-grad-1", light: "#99ccff", main: "#1166ee", dark: "#001a66" }, // Blue
    { id: "ball-grad-2", light: "#99ffbb", main: "#00aa33", dark: "#003311" }, // Green
    { id: "ball-grad-3", light: "#ffee99", main: "#ee9900", dark: "#553300" }, // Gold
    { id: "ball-grad-4", light: "#e699ff", main: "#9911ee", dark: "#330055" }  // Purple
  ];

  ballColorDefs.forEach((c) => {
    const bg = defs.append("radialGradient")
      .attr("id", c.id)
      .attr("cx", "35%")
      .attr("cy", "35%")
      .attr("r", "65%");
    bg.append("stop").attr("offset", "0%").attr("stop-color", c.light);
    bg.append("stop").attr("offset", "55%").attr("stop-color", c.main);
    bg.append("stop").attr("offset", "100%").attr("stop-color", c.dark);
  });

  // Cell Navigators
  const rectx = (d) => d.x - r;
  const recty = (d) => d.y - r;
  const tailx = (d) => (d.dx > 0 ? d.sx - r : rectx(d) - d.dx * sz);
  const taily = (d) => (d.dy > 0 ? d.sy - r : recty(d) - d.dy * sz);
  const tailw = (d) => (d.dx === 0 ? sz : (d.sz = (d.x - d.sx) * d.dx));
  const tailh = (d) => (d.dy === 0 ? sz : (d.sz = (d.y - d.sy) * d.dy));

  const ballCell = (e) => cells[Math.floor((e.y - (e.y % sz)) / sz) * cols + Math.floor((e.x - (e.x % sz)) / sz)];
  const topCell = (c) => cells[Math.max(0, c.r - 1) * cols + c.c];
  const leftCell = (c) => cells[c.r * cols + Math.max(0, c.c - 1)];
  const bottomCell = (c) => cells[Math.min(rows - 1, c.r + 1) * cols + c.c];
  const rightCell = (c) => cells[c.r * cols + Math.min(cols - 1, c.c + 1)];
  const topLeftCell = (c) => cells[Math.max(0, c.r - 1) * cols + Math.max(0, c.c - 1)];
  const bottomLeftCell = (c) => cells[Math.min(rows - 1, c.r + 1) * cols + Math.max(0, c.c - 1)];
  const bottomRightCell = (c) => cells[Math.min(rows - 1, c.r + 1) * cols + Math.min(cols - 1, c.c + 1)];
  const topRightCell = (c) => cells[Math.max(0, c.r - 1) * cols + Math.min(cols - 1, c.c + 1)];

  // Draw Initial Tile Grid
  svg.selectAll(".cell")
    .data(cells)
    .enter()
    .append("rect")
    .attr("class", (d) => "cell " + (d.isWall ? "wall" : "air"))
    .attr("x", rectx)
    .attr("y", recty)
    .attr("width", sz)
    .attr("height", sz)
    .each(function (d) { d.elnt = d3.select(this); });

  totalArea = svg.selectAll(".air").size();

  function previewLocation(cell, mouse) {
    currentHoverCell = cell;
    lastMouseCoords = mouse;

    if (blue) blue.classed("blue", false);
    if (red) red.classed("red", false);

    let offset, target;
    if (s) { // Horizontal
      offset = mouse[0] - cell.x;
      target = offset > 0 ? rightCell(cell) : leftCell(cell);
    } else { // Vertical
      offset = mouse[1] - cell.y;
      target = offset > 0 ? bottomCell(cell) : topCell(cell);
    }

    if (cell.isWall || target.isWall) {
      blue = null;
      red = null;
    } else if (offset > 0) {
      blue = cell.elnt;
      red = target.elnt;
    } else {
      blue = target.elnt;
      red = cell.elnt;
    }

    if (blue) blue.classed("blue", (d) => !d.isWall);
    if (red) red.classed("red", (d) => !d.isWall);
  }

  // Build Walls On Click
  function handlePlayfieldClick() {
    if (percentageCleared < clearTarget && lives >= 0 && timeLeft > 0 && !isPaused) {
      const e = s ? 1 : 0;
      const l = s ? 0 : 1;
      if (blue && red) {
        playTone(320, 'square', 0.12, 0.12);
        blue.each((d) => startWall(d, "blue", -e, -l));
        red.each((d) => startWall(d, "red", e, l));
      }
    }
  }

  svg.selectAll(".air")
    .on("mouseover", function (d) { previewLocation(d, d3.mouse(this)); })
    .on("mouseout", function () {
      if (blue) blue.classed("blue", false);
      if (red) red.classed("red", false);
    })
    .on("click", handlePlayfieldClick);

  // Capture Right-Click on Playfield
  svg.on("contextmenu", function () {
    d3.event.preventDefault();
    toggleOrientation(d3.mouse(this));
  });

  // Track Mouse Position
  svg.on("mousemove", function () {
    lastMouseCoords = d3.mouse(this);
  });

  // Mousewheel Alternate Orientation
  const mousewheel = function () {
    d3.event.preventDefault();
    toggleOrientation(d3.mouse(this));
  };
  svg.on("mousewheel.zoom", mousewheel).on("DOMMouseScroll.zoom", mousewheel);

  orientBtn.addEventListener("click", () => toggleOrientation(lastMouseCoords));

  // --- Wall Construction ---
  function startWall(e, colorClass, dx, dy) {
    const config = { sx: e.x, sy: e.y, x: e.x, y: e.y, dx, dy, cl: colorClass };
    if (svg.selectAll("." + colorClass + ".head").empty()) {
      svg.selectAll("." + colorClass + ".head")
        .data([config])
        .enter()
        .append("rect")
        .attr("class", "builder " + colorClass + " head")
        .attr("x", rectx)
        .attr("y", recty)
        .attr("width", sz)
        .attr("height", sz);

      const tail = svg.selectAll("." + colorClass + ".tail").data([config]);
      tail.enter()
        .append("rect")
        .attr("class", "builder " + colorClass + " tail")
        .attr("x", tailx)
        .attr("y", taily)
        .attr("width", tailw)
        .attr("height", tailh);
      tail.exit().remove();
    }
  }

  // --- Flood Fill Algorithm (Trapped Ball Containment) ---
  function visit(c) {
    const t = topCell(c);
    if (!t.isWall && !t.visited) { t.visited = true; visit(t); }
    const l = leftCell(c);
    if (!l.isWall && !l.visited) { l.visited = true; visit(l); }
    const b = bottomCell(c);
    if (!b.isWall && !b.visited) { b.visited = true; visit(b); }
    const r = rightCell(c);
    if (!r.isWall && !r.visited) { r.visited = true; visit(r); }
  }

  function fillEmptyRooms() {
    const airs = svg.selectAll(".air");
    airs.each((d) => { d.visited = false; });

    svg.selectAll(".ball").each((d) => {
      const bc = ballCell(d);
      bc.visited = true;
      visit(bc);
    });

    airs.classed("newWall", (d) => !d.visited)
      .classed("air", (d) => d.visited)
      .each((d) => {
        if (!d.visited && !d.isWall) {
          areaCleared++;
          d.isWall = true;
        }
      });

    percentageCleared = Math.floor((100 * areaCleared) / totalArea);
    hudPct.textContent = percentageCleared + "%";
    progressBar.style.width = Math.min(100, (percentageCleared / clearTarget) * 100) + "%";

    svg.selectAll(".newWall")
      .on("mouseover", null)
      .on("mouseout", null)
      .on("click", null)
      .classed("wall", true)
      .classed("blue", false)
      .classed("red", false);

    const baseFreq = 440;
    const captureFreq = baseFreq * (1 + (percentageCleared / 100));
    playTone(captureFreq, 'triangle', 0.12, 0.15);
    setTimeout(() => playTone(captureFreq * 1.25, 'triangle', 0.12, 0.12), 60);
    setTimeout(() => playTone(captureFreq * 1.5, 'triangle', 0.18, 0.10), 120);

    if (bonusCell && bonusCell.isWall) {
      d3.select("#floppy-bonus").remove();
      bonusCell = null;
      lives++;
      timeLeft += 50;
      achieve("unlock", "jezzball.floppy");
      hudLives.textContent = lives;
      hudTime.textContent = timeLeft;
      playTone(987, 'sine', 0.25, 0.2);

      if (window.top?.sys42?.toast) {
        window.top.sys42.toast("💾 BACKUP SECURED: +1 Life, +50s Time!", {
          label: "JezzBall 93",
          picto: "floppy",
          timeout: 3000
        });
      }
    }
  }

  // --- Physics & Collision Engine ---
  function cornerSquareDistance(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  }

  function bounceX(e, length, dist, dir) {
    if (e.isMoving) {
      e.x -= (length - dist) * dir;
      e.px = e.x + dir * v;
      playTone(180, 'sine', 0.03, 0.03);
    }
  }

  function bounceY(e, length, dist, dir) {
    if (e.isMoving) {
      e.y -= (length - dist) * dir;
      e.py = e.y + dir * v;
      playTone(180, 'sine', 0.03, 0.03);
    }
  }

  function detectCollisions(ball) {
    const dirX = ball.x - ball.px > 0 ? 1 : -1;
    const dirY = ball.y - ball.py > 0 ? 1 : -1;

    svg.selectAll(".tail")
      .filter((l) => {
        const tw = tailw(l);
        const th = tailh(l);
        const tx = tailx(l);
        const ty = taily(l);
        return tx - r < ball.x && ball.x < tx + tw - r && ty - r < ball.y && ball.y < ty + th + r;
      })
      .each((wallData) => {
        lives--;
        livesLost++;
        hudLives.textContent = Math.max(0, lives);
        svg.selectAll(".head." + wallData.cl).remove();
        playTone(90, 'sawtooth', 0.25, 0.3);
      })
      .remove();

    const bc = ballCell(ball);
    const tc = topCell(bc);
    if (tc.isWall && dirY < 0) {
      const d = ball.y - tc.y;
      if (d <= sz) bounceY(ball, sz, d, dirY);
    }

    const lc = leftCell(bc);
    if (lc.isWall && dirX < 0) {
      const d = ball.x - lc.x;
      if (d <= sz) bounceX(ball, sz, d, dirX);
    }

    const dc = bottomCell(bc);
    if (dc.isWall && dirY > 0) {
      const d = dc.y - ball.y;
      if (d <= sz) bounceY(ball, sz, d, dirY);
    }

    const rc = rightCell(bc);
    if (rc.isWall && dirX > 0) {
      const d = rc.x - ball.x;
      if (d <= sz) bounceX(ball, sz, d, dirX);
    }

    svg.selectAll(".head").each((a) => {
      let l;
      if (a.y - r <= ball.y && ball.y <= a.y + r) {
        if (dirX < 0 && (l = ball.x - a.x) <= sz && l > 0) bounceX(ball, sz, l, dirX);
        if (dirX > 0 && (l = a.x - ball.x) <= sz && l > 0) bounceX(ball, sz, l, dirX);
      }
      if (a.x - r <= ball.x && ball.x <= a.x + r) {
        if (dirY < 0 && (l = ball.y - a.y) <= sz && l > 0) bounceY(ball, sz, l, dirY);
        if (dirY > 0 && (l = a.y - ball.y) <= sz && l > 0) bounceY(ball, sz, l, dirY);
      }
    });

    svg.selectAll(".ball").each((otherBall) => {
      if (ball.id !== otherBall.id) {
        const sqDist = cornerSquareDistance(ball.x, ball.y, otherBall.x, otherBall.y);
        if (sqDist <= ssz) {
          const odx = otherBall.x - otherBall.px > 0 ? 1 : -1;
          const ody = otherBall.y - otherBall.py > 0 ? 1 : -1;
          const dist = Math.sqrt(sqDist);
          if (ball.isMoving && (otherBall.x - ball.x) * dirX > r / 2) bounceX(ball, sz, dist, dirX);
          if (otherBall.isMoving && (ball.x - otherBall.x) * odx > r / 2) bounceX(otherBall, sz, dist, odx);
          if (ball.isMoving && (otherBall.y - ball.y) * dirY > r / 2) bounceY(ball, sz, dist, dirY);
          if (otherBall.isMoving && (ball.y - otherBall.y) * ody > r / 2) bounceY(otherBall, sz, dist, ody);
        }
      }
    });
  }

  // --- D3 Force Layout & 3D Shaded Balls Assembly ---
  const force = d3.layout.force().gravity(0).charge(0).friction(1).size([w, h]);

  balls.forEach((b, i) => {
    b.spinAngle = Math.random() * 360;
    const gradId = `ball-grad-${i % 5}`;

    const g = svg.append("g")
      .data([b])
      .attr("class", "ball")
      .attr("transform", `translate(${b.x},${b.y})`);

    // Drop Shadow
    g.append("circle")
      .attr("class", "ball-shadow")
      .attr("cx", 1.8)
      .attr("cy", 2.2)
      .attr("r", r)
      .attr("fill", "rgba(0, 0, 0, 0.45)");

    // 3D Sphere Body
    g.append("circle")
      .attr("class", "ball-body")
      .attr("cx", 0)
      .attr("cy", 0)
      .attr("r", r)
      .attr("fill", `url(#${gradId})`);

    // Rotating Rotor Layer
    const rotor = g.append("g")
      .attr("class", "ball-rotor")
      .attr("transform", `rotate(${b.spinAngle})`);

    rotor.append("ellipse")
      .attr("rx", r * 0.82)
      .attr("ry", r * 0.32)
      .attr("fill", "none")
      .attr("stroke", "rgba(255, 255, 255, 0.75)")
      .attr("stroke-width", 1.1)
      .attr("transform", "rotate(35)");

    rotor.append("ellipse")
      .attr("rx", r * 0.82)
      .attr("ry", r * 0.32)
      .attr("fill", "none")
      .attr("stroke", "rgba(255, 255, 255, 0.75)")
      .attr("stroke-width", 1.1)
      .attr("transform", "rotate(-35)");

    rotor.append("circle").attr("cx", r * 0.65).attr("cy", 0).attr("r", 1.4).attr("fill", "#ffffff");
    rotor.append("circle").attr("cx", -r * 0.65).attr("cy", 0).attr("r", 1.4).attr("fill", "#ffffff");
    rotor.append("circle").attr("cx", 0).attr("cy", 0).attr("r", 1.8).attr("fill", "rgba(255, 255, 255, 0.9)");

    // Stationary Specular Sheen
    g.append("circle")
      .attr("class", "ball-specular")
      .attr("cx", 0)
      .attr("cy", 0)
      .attr("r", r)
      .attr("fill", "url(#ball-gloss)");

    force.nodes().push(b);
  });

  force.on("tick", () => {
    if (isPaused) {
      force.stop();
      return;
    }

    svg.selectAll(".ball")
      .attr("transform", (d) => `translate(${d.x},${d.y})`)
      .each(function (d) {
        const dx = d.x - d.px;
        const dy = d.y - d.py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const spinDirection = dx >= 0 ? 1 : -1;
        d.spinAngle = (d.spinAngle || 0) + spinDirection * (dist / r) * 35;

        d3.select(this).select(".ball-rotor")
          .attr("transform", `rotate(${d.spinAngle})`);

        detectCollisions(d);
        const bc = ballCell(d);
        const tc = topCell(bc);
        const lc = leftCell(bc);
        const dc = bottomCell(bc);
        const rc = rightCell(bc);
        if (bc.isWall || (tc.isWall && dc.isWall) || (lc.isWall && rc.isWall)) {
          bc.elnt.classed("air", true).classed("wall", false);
          d.px = d.x = bc.x;
          d.py = d.y = bc.y;
          bc.isWall = d.isMoving = false;
        }
      });

    const heads = svg.selectAll(".head");
    heads.attr("x", (d) => { d.x += d.dx * v; return rectx(d); })
         .attr("y", (d) => { d.y += d.dy * v; return recty(d); })
         .each((d) => {
           svg.select("." + d.cl + ".tail")
              .attr("x", tailx)
              .attr("y", taily)
              .attr("width", tailw)
              .attr("height", tailh);
         });

    const airs = svg.selectAll(".air");
    const tails = svg.selectAll(".tail");
    let roomFilled = false;

    heads.filter((d) => {
      const bc = ballCell(d);
      if (d.dy < 0) return topCell(bc).isWall && d.y - topCell(bc).y < sz;
      if (d.dx < 0) return leftCell(bc).isWall && d.x - leftCell(bc).x < sz;
      if (d.dy > 0) return bottomCell(bc).isWall && bottomCell(bc).y - d.y < sz;
      if (d.dx > 0) return rightCell(bc).isWall && rightCell(bc).x - d.x < sz;
      return false;
    }).each((d) => {
      airs.filter((c) => {
        return d.dx === 0
          ? d.x === c.x && Math.min(d.sy, d.y) <= c.y && c.y <= Math.max(d.sy, d.y)
          : d.y === c.y && Math.min(d.sx, d.x) <= c.x && c.x <= Math.max(d.sx, d.x);
      }).classed("newWall", true)
        .classed("air", false)
        .each((c) => {
          if (!c.isWall) {
            areaCleared++;
            c.isWall = true;
          }
        });

      tails.filter("." + d.cl).remove();
      roomFilled = true;
    }).remove();

    if (roomFilled) fillEmptyRooms();

    const elapsedSecs = Math.floor((Date.now() - gameStartedAt) / 100);
    timeLeft = elapsedSecs > t ? 0 : t - elapsedSecs;
    hudTime.textContent = timeLeft;

    if (percentageCleared < clearTarget && lives >= 0 && timeLeft > 0) {
      force.resume();
    } else {
      force.stop();
      const won = percentageCleared >= clearTarget && lives >= 0 && timeLeft > 0;
      if (!gameEnded) {
        gameEnded = true;
        if (!won) achieve("unlock", "jezzball.gameover");
        else {
          achieve("unlock", "jezzball.level1");
          achieve("progress", "jezzball.levels", level);
          if (!konamiUsed && livesLost === 0) achieve("unlock", "jezzball.flawless");
          if (clearTarget >= 85) achieve("unlock", "jezzball.overachiever");
          if (percentageCleared >= 90) achieve("unlock", "jezzball.sweep");
          if (memLeakActive) achieve("unlock", "jezzball.memleak");
          if (t - timeLeft < 300) achieve("unlock", "jezzball.speed");
        }
      }
      if (won) {
        msgWin.style.display = "block";
        playTone(587, 'triangle', 0.25, 0.2);
        setTimeout(() => playTone(880, 'triangle', 0.4, 0.2), 250);
      } else {
        msgLose.style.display = "block";
        playTone(130, 'sawtooth', 0.5, 0.2);
      }
    }
  });

  // Start Simulation
  hudLevel.textContent = level;
  hudLives.textContent = lives;
  hudTarget.textContent = clearTarget;
  updateOrientationUI();
  force.start();
  spawnBonusFloppy();

  // --- Buttons Navigation ---
  document.getElementById("btn-next-level").onclick = () => {
    window.location.href = "?level=" + (level + 1);
  };
  document.getElementById("btn-restart").onclick = () => {
    window.location.href = "?level=1";
  };

  // --- Menubar Functionality ---
  const menuItems = document.querySelectorAll(".menu-item");
  menuItems.forEach((item) => {
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      const dd = item.querySelector(".menu-dropdown");
      const wasShown = dd.classList.contains("show");
      document.querySelectorAll(".menu-dropdown").forEach((d) => d.classList.remove("show"));
      menuItems.forEach((m) => m.classList.remove("active"));
      if (!wasShown) {
        dd.classList.add("show");
        item.classList.add("active");
      }
    });
  });

  document.addEventListener("click", () => {
    document.querySelectorAll(".menu-dropdown").forEach((d) => d.classList.remove("show"));
    menuItems.forEach((m) => m.classList.remove("active"));
  });

  // Menu Actions
  document.getElementById("opt-new").onclick = () => {
    window.location.href = "?level=1";
  };

  document.getElementById("opt-pause").onclick = () => {
    isPaused = !isPaused;
    if (!isPaused) {
      force.resume();
    }
  };

  document.getElementById("opt-hiscores").onclick = async () => {
    await alertModal(
      "JEZZBALL 93 HALL OF ATOMS:\n\n" +
      "1. Bill G. - 999,999 pts\n" +
      "2. Clippy - 42,000 pts\n" +
      "3. Captain Marfa - 13,370 pts\n" +
      "4. Quantum Ball #4 - 69 pts\n" +
      "5. Anonymous Intern - 0 pts",
      { label: "High Scores", icon: "trophy" }
    );
  };

  document.getElementById("opt-exit").onclick = () => {
    if (window.frameElement) {
      const dialog = window.frameElement.closest("ui-dialog");
      if (dialog && typeof dialog.close === "function") return dialog.close();
    }
    window.location.href = "about:blank";
  };

  document.getElementById("opt-orient").onclick = () => toggleOrientation();

  document.getElementById("opt-sound").onclick = (e) => {
    sfxEnabled = !sfxEnabled;
    e.target.textContent = `Toggle Audio Sfx [${sfxEnabled ? '✓' : ' '}]`;
  };

  document.getElementById("opt-clear75").onclick = () => {
    clearTarget = 75;
    hudTarget.textContent = 75;
  };

  document.getElementById("opt-clear85").onclick = () => {
    clearTarget = 85;
    hudTarget.textContent = 85;
  };

  // Parody Actions (All now use native alertModal)
  document.getElementById("opt-boss").onclick = () => {
    toggleBossKey();
  };

  document.getElementById("opt-divzero").onclick = async () => {
    container.style.transition = "transform 0.05s ease";
    container.style.transform = "rotate(2deg) scale(0.98)";
    playTone(150, 'sawtooth', 0.4, 0.3);
    achieve("unlock", "jezzball.divzero");
    setTimeout(() => { container.style.transform = ""; }, 400);

    await alertModal(
      "CRITICAL ANOMALY:\n\nAttempted to divide playfield volume by 0.\n\n" +
      "The laws of Newtonian bouncing ball physics have been temporarily revoked. Universe integrity: 11%.",
      { label: "Divide By Zero", icon: "warning" }
    );
  };

  document.getElementById("opt-clippy").onclick = async () => {
    await alertModal(
      "📎 CLIPPY ATOM ASSISTANT:\n\n" +
      "It looks like you're trying to trap bouncing radioactive spheres.\n\n" +
      "Would you like help with:\n" +
      "• Panicking as 3 balls head towards your unbuilt laser?\n" +
      "• Forgetting you can right-click to build horizontally?\n" +
      "• Suing the Microsoft Entertainment Pack for stress?",
      { label: "Clippy Advice", icon: "info" }
    );
  };

  document.getElementById("opt-virus").onclick = async () => {
    await alertModal(
      "BIOHAZARD QUARANTINE PROTOCOL:\n\n" +
      "Airlock pressurized.\n" +
      "Scan complete: 0 viruses found, but 2 red balls were flagged as third-party telemetry beacons.",
      { label: "Quarantine Firewall", icon: "security" }
    );
  };

  document.getElementById("opt-patch").onclick = async () => {
    let filled = 0;
    svg.selectAll(".air").each(function (d) {
      if (filled < 10 && !d.isWall) {
        d.isWall = true;
        d3.select(this).classed("newWall", true).classed("air", false);
        areaCleared++;
        filled++;
      }
    });
    fillEmptyRooms();
    await alertModal(
      "MICROSOFT HOTFIX KB-1993:\n\n" +
      "Installed security patch: Filled 10 vacant sectors with solid concrete code.",
      { label: "Windows 93.11 Service Pack", icon: "success" }
    );
  };

  document.getElementById("opt-redmond").onclick = async () => {
    await alertModal(
      "SENDING ERROR REPORT:\n\n" +
      "Connecting to 1993 dial-up modem...\n\n" +
      "Result: Error 404 (Redmond does not care).",
      { label: "Microsoft Telemetry", icon: "error" }
    );
  };

  // Memory Leak Parody Mode
  let memLeakActive = false;
  let memLeakInterval = null;

  document.getElementById("opt-memleak").onclick = (e) => {
    memLeakActive = !memLeakActive;
    e.target.textContent = `IE6 Memory Leak Mode [${memLeakActive ? '✓' : ' '}]`;

    if (memLeakActive) {
      memLeakInterval = setInterval(() => {
        if (isPaused || percentageCleared >= clearTarget || lives < 0) return;

        const newId = balls.length;
        const nb = {
          x: w / 2,
          y: h / 2,
          px: w / 2 + v * (Math.random() > 0.5 ? 1 : -1),
          py: h / 2 + v * (Math.random() > 0.5 ? 1 : -1),
          id: newId,
          isMoving: true,
          spinAngle: 0
        };

        balls.push(nb);
        force.nodes().push(nb);

        const g = svg.append("g")
          .data([nb])
          .attr("class", "ball")
          .attr("transform", `translate(${nb.x},${nb.y})`);

        g.append("circle").attr("class", "ball-shadow").attr("cx", 1.8).attr("cy", 2.2).attr("r", r).attr("fill", "rgba(0,0,0,0.45)");
        g.append("circle").attr("class", "ball-body").attr("cx", 0).attr("cy", 0).attr("r", r).attr("fill", "url(#ball-grad-2)");

        const rotor = g.append("g").attr("class", "ball-rotor");
        rotor.append("ellipse").attr("rx", r * 0.82).attr("ry", r * 0.32).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 1.1).attr("transform", "rotate(35)");
        rotor.append("circle").attr("cx", 0).attr("cy", 0).attr("r", 1.8).attr("fill", "#fff");

        g.append("circle").attr("class", "ball-specular").attr("cx", 0).attr("cy", 0).attr("r", r).attr("fill", "url(#ball-gloss)");

        playTone(120, 'sawtooth', 0.3, 0.25);

        if (window.top?.sys42?.toast) {
          window.top.sys42.toast("KERNEL WARNING: Unhandled memory leak spawned a rogue atom!", {
            label: "IEXPLORE.EXE",
            picto: "warning",
            timeout: 2500
          });
        }
      }, 35000);
    } else {
      clearInterval(memLeakInterval);
    }
  };

  // Help & About Actions (with Floppy Disk backup mentions and native W93 app.about())
  document.getElementById("opt-rules").onclick = async () => {
    await alertModal(
      "HOW TO PLAY JEZZBALL 93:\n\n" +
      "1. Build walls to trap the bouncing balls into smaller chambers.\n" +
      "2. Left-Click inside the arena to launch dual containment lasers.\n" +
      "3. Right-Click or Mousewheel to alternate between Horizontal (↔) and Vertical (↕) beams.\n" +
      "4. If a ball hits an active builder laser before it touches a wall, you lose 1 life.\n" +
      "5. Clear 75% or more of the grid to advance to the next level.\n\n" +
      "💾 FLOPPY DISK BACKUP:\n" +
      "Enclose any sector containing a 3.5\" Floppy Disk without letting atoms breach it to gain +1 Life and +50s Time!",
      { label: "JezzBall Instructions", icon: "help", width: 440 }
    );
  };

  document.getElementById("opt-cheats").onclick = async () => {
    await alertModal(
      "CONTAINMENT SECRETS:\n\n" +
      "• Floppy Extraction (💾): Isolate the floppy sector cleanly before atoms touch it for +1 Life and +50s.\n" +
      "• Ancient Konami pilots whisper that entering (↑ ↑ ↓ ↓ ← → ← → B A) will overload reactor shields with +30 lives.\n" +
      "• Press [Esc] to summon the Microsoft Excel Boss Key if your supervisor approaches.",
      { label: "Secret Protocols", icon: "info", width: 420 }
    );
  };

  document.getElementById("opt-about").onclick = async () => {
    // Official W93/Sys42 feature to open about.md
    if (app && typeof app.about === "function") {
      app.about();
    } else if (window.top?.sys42?.about) {
      window.top.sys42.about();
    } else {
      try {
        const res = await fetch("about.md");
        if (res.ok) {
          const md = await res.text();
          await alertModal(md, { label: "About JezzBall 93", icon: "info", width: 450 });
          return;
        }
      } catch (e) {}
      await alertModal(
        "JezzBall 93 - Version 3.11\nFor Windows 93.11 / Sys42 Edition\n\nOriginal Windows Entertainment Pack game by Marfa Soft.\nD3 engine by ericcitaire & enderandrew.",
        { label: "About JezzBall 93", icon: "info" }
      );
    }
  };

  // --- Keyboard Controls & Konami Code Engine ---
  const KONAMI_CODE = [
    "ArrowUp", "ArrowUp",
    "ArrowDown", "ArrowDown",
    "ArrowLeft", "ArrowRight",
    "ArrowLeft", "ArrowRight",
    "KeyB", "KeyA"
  ];
  let konamiIdx = 0;

  function triggerKonamiCheat() {
    const audioPaths = [
      "/c/users/windows93/interface/sounds/KONAMI.ogg",
      "/c/sys/sounds/KONAMI.ogg"
    ];
    const audio = new Audio(audioPaths[0]);
    audio.play().catch(() => {
      const fallback = new Audio(audioPaths[1]);
      fallback.play().catch(() => {});
    });

    lives += 30;
    konamiUsed = true;
    achieve("unlock", "jezzball.konami");
    hudLives.textContent = lives;

    hudLives.style.color = "#000080";
    hudLives.style.background = "#ffff00";
    setTimeout(() => {
      hudLives.style.color = "";
      hudLives.style.background = "";
    }, 1200);

    alertModal(
      "CONTRA PROTOCOL ACTIVATED:\n\n" +
      "30 Lives Granted!\n" +
      "Quantum containment capacitors fully supercharged.",
      { label: "KONAMI CHEAT ENABLED", icon: "trophy" }
    );
  }

  window.addEventListener("keydown", (e) => {
    let pressed = e.code;
    if (!pressed) {
      if (e.key === "ArrowUp") pressed = "ArrowUp";
      else if (e.key === "ArrowDown") pressed = "ArrowDown";
      else if (e.key === "ArrowLeft") pressed = "ArrowLeft";
      else if (e.key === "ArrowRight") pressed = "ArrowRight";
      else if (e.key === "b" || e.key === "B") pressed = "KeyB";
      else if (e.key === "a" || e.key === "A") pressed = "KeyA";
    }

    if (pressed === KONAMI_CODE[konamiIdx]) {
      konamiIdx++;
      if (konamiIdx === KONAMI_CODE.length) {
        konamiIdx = 0;
        triggerKonamiCheat();
      }
    } else {
      konamiIdx = pressed === "ArrowUp" ? 1 : 0;
    }

    if (e.key === "F2" || e.key === "f2") {
      e.preventDefault();
      window.location.href = "?level=1";
    }
    if (e.key === "p" || e.key === "P") {
      isPaused = !isPaused;
      if (!isPaused) force.resume();
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      toggleOrientation(lastMouseCoords);
    }
    if (e.key === "Escape") {
      e.preventDefault();
      toggleBossKey();
    }
  }, true);

  function spawnBonusFloppy() {
    const airCells = cells.filter((c) => !c.isWall);
    if (airCells.length === 0) return;
    bonusCell = airCells[Math.floor(Math.random() * airCells.length)];

    svg.append("text")
      .attr("id", "floppy-bonus")
      .attr("x", bonusCell.x - 7)
      .attr("y", bonusCell.y + 5)
      .attr("font-size", "14px")
      .style("pointer-events", "none")
      .text("💾");
  }

  // Sound On Start
  window.addEventListener("DOMContentLoaded", () => {
    const audio = document.getElementById("w95");
    if (audio) {
      audio.volume = 0.2;
      audio.play().catch(() => {});
    }
  });
})();