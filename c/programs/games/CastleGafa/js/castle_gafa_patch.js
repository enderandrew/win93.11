/**
 * Castle Gafa Parody Extensions for html5-wolfenstein3D / Windows 93.11
 */
(function (root) {
  'use strict';

  const Gafa = {
    isBSOD: false,
    isDialing: false,

    getSys42() {
      try {
        return window.sys42 || window.parent.sys42 || window.top.sys42 || null;
      } catch (e) {
        return null;
      }
    },

    // 1. Level-Start Native W93 Consent Dialog
    async checkLevelConsent(floorNum, onAccepted) {
      const sys42 = this.getSys42();
      const message =
        `FLOOR ${floorNum} COMPLIANCE AUDIT:\n\n` +
        "Before entering this corporate campus tier, you must consent to " +
        "mandatory telemetry tracking, biometric facial harvesting, and " +
        "surrendering all intellectual property created during this gaming session.";

      if (sys42 && sys42.alert) {
        await sys42.alert(message, {
          label: "GAFA PRIVACY & DATA CONSENT",
          icon: "warning",
          width: 380,
          agree: "Accept & Work",
        });
      } else {
        alert(message);
      }

      if (onAccepted) onAccepted();
    },

    // 2. DOM-based BSOD (No canvas context error)
    showBSOD(game) {
      if (this.isBSOD) return;
      this.isBSOD = true;

      let bsod = document.getElementById("gafa_bsod");
      if (!bsod) {
        bsod = document.createElement("div");
        bsod.id = "gafa_bsod";
        bsod.style.cssText = `
          position: absolute;
          inset: 0;
          z-index: 10000;
          background-color: #0000aa;
          color: #ffffff;
          font-family: monospace;
          padding: 30px;
          box-sizing: border-box;
          user-select: none;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          line-height: 1.5;
          font-size: 14px;
        `;
        bsod.innerHTML = `
          <div style="background: #aaaaaa; color: #0000aa; padding: 2px 8px; font-weight: bold; margin-bottom: 20px;">
            Windows 93.11 / GAFA OS
          </div>
          <div style="max-width: 580px; text-align: left;">
            <p>*** STOP: 0x0000000A (IRQL_NOT_LESS_OR_EQUAL) ***</p>
            <p>A fatal exception 0E has occurred at 0028:C0011E36 in VXD GAFA(01).</p>
            <p>* Employee performance metric dropped below acceptable threshold (0 HP).<br>
               * Unsaved career aspirations have been dumped to disk.<br>
               * Server room airlock sealed.</p>
            <p style="text-align: center; margin-top: 30px; font-weight: bold; animation: blink 1s infinite;">
              Press [ SPACE ] to reboot workstation session...
            </p>
          </div>
        `;
        const container = document.getElementById("game") || document.body;
        container.appendChild(bsod);
      } else {
        bsod.style.display = "flex";
      }

      const onSpace = (e) => {
        if (e.keyCode === 32 || e.code === "Space") {
          window.removeEventListener("keydown", onSpace);
          bsod.style.display = "none";
          this.isBSOD = false;

          // Reload the level cleanly
          if (game && Wolf && Wolf.Level && Wolf.Player) {
            $("#game .renderer .death").css("display", "none");
            const lives = game.player.lives;
            const score = game.player.startScore;
            game.level = Wolf.Level.reload(game.level);
            Wolf.Level.scanInfoPlane(game.level, game.skill);
            game.player = Wolf.Player.spawn(game.level.spawn, game.level, game.skill);
            game.player.lives = Math.max(0, lives - 1);
            game.player.score = score;
            game.player.startScore = score;
            game.level.state.startTime = (new Date()).getTime();
            game.level.state.elapsedTime = 0;
            Wolf.Input.lockPointer();
          }
        }
      };

      window.addEventListener("keydown", onSpace);
    },

    // 3. Dial-Up Lag
    trigger56kDialup(onComplete) {
      if (this.isDialing) return;
      this.isDialing = true;

      const overlay = document.createElement("div");
      overlay.id = "gafa_dialing_overlay";
      overlay.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.45);
      `;

      const img = document.createElement("img");
      img.src = "art/dialing_progress.gif";
      img.style.cssText = `
        max-width: 360px;
        border: 2px solid #dfdfdf;
        box-shadow: inset -1px -1px #000, inset 1px 1px #fff, 4px 4px 12px rgba(0,0,0,0.6);
        image-rendering: pixelated;
      `;

      overlay.appendChild(img);
      document.body.appendChild(overlay);

      setTimeout(() => {
        overlay.remove();
        this.isDialing = false;
        if (onComplete) onComplete();
      }, 3000);
    }
  };

  root.CastleGafa = Gafa;
})(window);

/**
 * Wolf.Minimap: Retro GPS HUD Overlay for Castle Gafa
 */
window.CastleGafa = window.CastleGafa || {};
window.Wolf = window.Wolf || {};

(function () {
  'use strict';

  let container = null;
  let canvas = null;
  let ctx = null;
  let visible = false;

  const tileSize = 3.2; // 64 * 3.2 = ~205px
  const mapWidth = 205;
  const mapHeight = 205;

  function init() {
    if (container) return container;

    container = document.createElement("div");
    container.id = "gafa_minimap_container";
    container.style.cssText = [
      "position: absolute",
      "top: 8px",
      "right: 8px",
      "width: " + mapWidth + "px",
      "height: " + (mapHeight + 22) + "px",
      "background: rgba(12, 16, 24, 0.95)",
      "border: 2px solid #dfdfdf",
      "box-shadow: inset -1px -1px #000, inset 1px 1px #fff, 0 4px 16px rgba(0,0,0,0.85)",
      "z-index: 99999",
      "font-family: monospace",
      "display: none",
      "image-rendering: pixelated",
      "user-select: none",
      "pointer-events: none"
    ].join(";");

    const header = document.createElement("div");
    header.style.cssText = [
      "background: #000080",
      "color: #ffffff",
      "font-size: 11px",
      "font-weight: bold",
      "padding: 2px 6px",
      "display: flex",
      "justify-content: space-between",
      "align-items: center"
    ].join(";");
    header.innerHTML = "<span>GAFA_GPS [TAB/M]</span><span id='gafa_minimap_coords'>X:0 Y:0</span>";
    container.appendChild(header);

    canvas = document.createElement("canvas");
    canvas.width = mapWidth;
    canvas.height = mapHeight;
    canvas.style.display = "block";
    container.appendChild(canvas);
    ctx = canvas.getContext("2d");

    // Mount to #game so it renders within the 640x400 game box above the 3D raycaster
    const target = document.getElementById("game") || document.getElementById("main") || document.body;
    target.appendChild(container);

    return container;
  }

  function toggle() {
    init();
    visible = !visible;
    container.style.display = visible ? "block" : "none";
    console.log("Minimap display:", visible ? "VISIBLE" : "HIDDEN");

    if (visible) {
      const activeGame = window.Wolf?.Game?.getCurrentGame?.();
      if (activeGame) draw(activeGame);
    }
  }

  function hide() {
    if (container) {
      visible = false;
      container.style.display = "none";
    }
  }

  function draw(game) {
    if (!visible) return;
    init();

    const activeGame = game || window.Wolf?.Game?.getCurrentGame?.();
    if (!activeGame || !activeGame.level || !activeGame.player) return;

    const level = activeGame.level;
    const player = activeGame.player;

    ctx.fillStyle = "#0c1018";
    ctx.fillRect(0, 0, mapWidth, mapHeight);

    // 1. Grid & Walls
    for (let x = 0; x < 64; x++) {
      for (let y = 0; y < 64; y++) {
        const tile = level.tileMap[x][y];
        const rx = x * tileSize;
        const ry = y * tileSize;

        if (tile & Wolf.ELEVATOR_TILE) {
          ctx.fillStyle = "#00ffcc";
          ctx.fillRect(rx, ry, tileSize, tileSize);
        } else if (tile & Wolf.DOOR_TILE) {
          ctx.fillStyle = "#facc15";
          ctx.fillRect(rx, ry, tileSize, tileSize);
        } else if (tile & Wolf.SECRET_TILE) {
          ctx.fillStyle = "#c084fc";
          ctx.fillRect(rx, ry, tileSize, tileSize);
        } else if ((tile & Wolf.SOLID_TILE) || (level.wallTexX && level.wallTexX[x][y] > 0)) {
          ctx.fillStyle = "#475569";
          ctx.fillRect(rx, ry, tileSize, tileSize);
        }
      }
    }

    // 2. Guards / Drones
    if (level.state && level.state.guards) {
      ctx.fillStyle = "#ef4444";
      for (let i = 0; i < level.state.guards.length; i++) {
        const g = level.state.guards[i];
        if (g.state < Wolf.st_die1) {
          const gx = (g.x / 65536) * tileSize;
          const gy = (g.y / 65536) * tileSize;
          ctx.fillRect(gx - 1, gy - 1, 3, 3);
        }
      }
    }

    // 3. Player Position & Orientation Vector
    const px = (player.position.x / 65536) * tileSize;
    const py = (player.position.y / 65536) * tileSize;
    const rad = Wolf.FINE2RAD ? Wolf.FINE2RAD(player.angle) : (player.angle / Wolf.ANGLES) * Math.PI * 2;

    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(rad) * 8, py + Math.sin(rad) * 8);
    ctx.stroke();

    // 4. Coordinates
    const coordEl = document.getElementById("gafa_minimap_coords");
    if (coordEl) {
      coordEl.textContent = `X:${player.position.x >> 16} Y:${player.position.y >> 16}`;
    }
  }

  const MinimapAPI = {
    init,
    toggle,
    hide,
    draw,
    get visible() { return visible; }
  };

  // Expose globally under both namespaces
  window.Wolf.Minimap = MinimapAPI;
  window.CastleGafa.Minimap = MinimapAPI;

  // Immediate global listener (no dependency on engine binding)
  window.addEventListener("keydown", function (e) {
    if (e.keyCode === 9 || e.key === "Tab") {
      e.preventDefault();
      toggle();
    }
  }, true);

  // Initialize DOM container once document is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/**
 * Castle Gafa Screen Scaler (640x400, 960x600, 1280x800)
 */
(function () {
  'use strict';

  const SIZES = [
    { scale: 1.0, width: 640, height: 400, label: "640x400" },
    { scale: 1.5, width: 960, height: 600, label: "960x600" },
    { scale: 2.0, width: 1280, height: 800, label: "1280x800" }
  ];

  let currentIndex = parseInt(localStorage.getItem("gafa_screen_scale_idx") || "0", 10);
  if (isNaN(currentIndex) || currentIndex < 0 || currentIndex >= SIZES.length) {
    currentIndex = 0;
  }

  function applyScale(index) {
    currentIndex = index % SIZES.length;
    localStorage.setItem("gafa_screen_scale_idx", currentIndex);

    const setting = SIZES[currentIndex];
    const mainEl = document.getElementById("main");

    if (mainEl) {
      mainEl.style.transform = `scale(${setting.scale})`;
      mainEl.style.webkitTransform = `scale(${setting.scale})`;
      mainEl.style.transformOrigin = "center center";
      mainEl.style.imageRendering = "pixelated";
      $(mainEl).data("scale", setting.scale);
    }

    // Update menu label text
    const labelEl = document.querySelector("#menu .control li.screensize .value");
    if (labelEl) {
      labelEl.textContent = setting.label;
    }

    // If running in a Windows 93.11 Sys42 window, resize the outer window frame
    try {
      if (window.frameElement) {
        const dialogEl = window.frameElement.closest("ui-dialog");
        if (dialogEl && typeof dialogEl.resize === "function") {
          dialogEl.resize(setting.width, setting.height);
        }
      }
    } catch (e) {}

    console.log(`[Castle Gafa] Display scaled to: ${setting.label}`);
  }

  function cycleScreenSize() {
    applyScale((currentIndex + 1) % SIZES.length);
  }

  window.CastleGafa = window.CastleGafa || {};
  window.CastleGafa.cycleScreenSize = cycleScreenSize;
  window.CastleGafa.applyScale = applyScale;
  window.CastleGafa.getScreenSizeLabel = () => SIZES[currentIndex].label;

  // Apply saved scale on startup
  window.addEventListener("DOMContentLoaded", () => {
    applyScale(currentIndex);
  });
})();