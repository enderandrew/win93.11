export const CSS = /* css */ `
.cd-root {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 200px;
  background: #000;
  color: #fff;
  overflow: hidden;
}
.cd-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  background: #000;
}
.cd-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  background: #000;
}
.cd-overlays,
.cd-scanlines {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* CRT: scanlines, a vignette and a slight curve of light */
.cd-scanlines { display: none; }
.cd-crt .cd-scanlines {
  display: block;
  background:
    repeating-linear-gradient(to bottom, rgb(0 0 0 / 0.28) 0 1px, transparent 1px 3px),
    radial-gradient(ellipse at center, transparent 55%, rgb(0 0 0 / 0.55) 100%);
  mix-blend-mode: multiply;
}
.cd-potato .cd-scanlines {
  display: block;
  background: repeating-conic-gradient(rgb(255 255 255 / 0.03) 0 25%, transparent 0 50%) 0 0 / 6px 6px;
}

.cd-flash {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, rgb(255 255 160 / 0.85), rgb(255 120 0 / 0.4) 60%, transparent);
  animation: cd-flash 0.9s ease-out forwards;
}
@keyframes cd-flash { from { opacity: 1 } to { opacity: 0 } }

/* status bar, Windows 9x style */
.cd-status {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 6px;
  font: 11px/16px var(--font-family, "Tahoma", sans-serif);
  color: var(--ButtonText, #000);
  background: var(--ButtonFace, #c0c0c0);
  border-top: 1px solid var(--ButtonHilight, #fff);
  white-space: nowrap;
  overflow: hidden;
}
.cd-status[hidden] { display: none; }
.cd-status-text { overflow: hidden; text-overflow: ellipsis; }

/* Clippy */
.cd-clippy {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: flex;
  align-items: flex-end;
  gap: 4px;
  max-width: min(360px, 80%);
  z-index: 3;
  animation: cd-pop 0.25s ease-out;
}
.cd-clippy[hidden] { display: none; }
@keyframes cd-pop { from { transform: translateY(20px); opacity: 0 } to { transform: none; opacity: 1 } }
.cd-clippy-bubble {
  position: relative;
  padding: 8px 10px;
  color: #000;
  background: #ffffe1;
  border: 1px solid #000;
  border-radius: 8px;
  font: 12px/1.35 "Tahoma", sans-serif;
  box-shadow: 2px 2px 0 rgb(0 0 0 / 0.4);
}
.cd-clippy-bubble::after {
  content: "";
  position: absolute;
  right: -9px;
  bottom: 14px;
  border: 8px solid transparent;
  border-left-color: #ffffe1;
}
.cd-clippy-buttons { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
.cd-clippy-body {
  font-size: 40px;
  line-height: 1;
  filter: drop-shadow(2px 2px 0 rgb(0 0 0 / 0.5));
  animation: cd-bob 1.6s ease-in-out infinite;
}
@keyframes cd-bob { 50% { transform: translateY(-4px) rotate(-6deg) } }

/* Blue screen of death (yours) */
.cd-bsod {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background: #0000aa;
  color: #fff;
  font: 14px/1.3 "Lucida Console", "Courier New", monospace;
  cursor: pointer;
}
.cd-bsod[hidden] { display: none; }
.cd-bsod-title span { background: #aaa; color: #0000aa; padding: 0 6px; font-weight: bold; }
.cd-bsod-body { margin: 0; max-width: 62ch; white-space: pre-wrap; font: inherit; }
.cd-bsod-foot { animation: cd-blink 1s steps(2) infinite; }
@keyframes cd-blink { 50% { opacity: 0.4 } }

/* messages: errors, "No IWAD", "It's now safe to turn off your computer" */
.cd-msg {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 0.85);
}
.cd-msg[hidden] { display: none; }
.cd-msg-box {
  max-width: 440px;
  padding: 16px;
  color: var(--ButtonText, #000);
  background: var(--ButtonFace, #c0c0c0);
  border: 2px outset #fff;
  font: 12px/1.4 "Tahoma", sans-serif;
}
.cd-msg-box pre { white-space: pre-wrap; font-size: 11px; }
.cd-msg-buttons { display: flex; gap: 6px; justify-content: center; margin-top: 12px; flex-wrap: wrap; }
.cd-dialup { font-family: "Courier New", monospace; white-space: pre-line; }
.cd-safe {
  text-align: center;
  color: #ffa500;
  font: bold 24px/1.2 "Arial Black", "Arial", sans-serif;
  text-shadow: 0 0 6px rgb(255 140 0 / 0.5);
}
.cd-safe p { margin: 0; }

/* Setup screen: a nod to Chocolate Doom's setup.exe */
.cd-setup {
  position: absolute;
  inset: 0;
  z-index: 6;
  overflow: auto;
  padding: 12px;
  background: #0000a8;
  color: #fff;
  font: 13px/1.35 "Lucida Console", "Courier New", monospace;
}
.cd-setup[hidden] { display: none; }
.cd-setup-form { max-width: 560px; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
.cd-setup h2 {
  margin: 0;
  text-align: center;
  background: #a8a8a8;
  color: #000;
  font: bold 14px/1.6 inherit;
}
.cd-setup-sub, .cd-dim { margin: 0; text-align: center; color: #a8a8ff; }
.cd-setup fieldset {
  margin: 0;
  padding: 6px 10px 8px;
  border: 2px double #a8a8a8;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cd-setup legend { padding: 0 6px; color: #fcfc54; }
.cd-row { display: grid; grid-template-columns: 9em 1fr; gap: 8px; align-items: center; }
.cd-row[hidden] { display: none; }
.cd-check { display: flex; gap: 6px; align-items: center; }
.cd-pwads { display: flex; flex-direction: column; gap: 4px; }
.cd-pwads:empty { display: none; }
.cd-setup select, .cd-setup button {
  font: inherit;
  color: #000;
  background: #a8a8a8;
  border: 1px solid #fff;
  padding: 1px 4px;
}
.cd-setup select:focus, .cd-setup button:focus, .cd-setup input:focus { outline: 2px solid #fcfc54; }
.cd-setup-buttons { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; padding-top: 4px; }
.cd-setup-buttons button[type="submit"] { background: #fcfc54; font-weight: bold; }
`
