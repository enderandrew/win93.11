/* Dr. Marburg Antivirus: look and feel, Windows 98 antivirus suite style */

const svgURL = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

export const LOGO = svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a8cff"/><stop offset="1" stop-color="#0a2a8a"/></linearGradient></defs>
<path d="M32 3 L56 11 V30 C56 46 45 56 32 61 C19 56 8 46 8 30 V11 Z" fill="url(#g)" stroke="#000" stroke-width="2"/>
<path d="M27 18h10v9h9v10h-9v9H27v-9h-9V27h9z" fill="#fff" stroke="#c00" stroke-width="2"/>
<circle cx="46" cy="14" r="6" fill="#ddd" stroke="#000" stroke-width="1.5"/><circle cx="46" cy="14" r="2.5" fill="#fff" stroke="#888"/>
</svg>`)

export const SHIELD_OK = svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64">
<path d="M32 3 L56 11 V30 C56 46 45 56 32 61 C19 56 8 46 8 30 V11 Z" fill="#2fa84f" stroke="#000" stroke-width="2"/>
<path d="M19 32l9 9 18-19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`)

export const SHIELD_OFF = svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64">
<path d="M32 3 L56 11 V30 C56 46 45 56 32 61 C19 56 8 46 8 30 V11 Z" fill="#d8a000" stroke="#000" stroke-width="2"/>
<path d="M32 16v22" stroke="#000" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="48" r="4" fill="#000"/>
</svg>`)

export const SEAL = svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 90 90">
<g fill="#d4a017" stroke="#8a6500" stroke-width="1.5">${Array.from({ length: 16 }, (_, i) => `<path d="M45 45 L${45 + 42 * Math.cos((i * Math.PI) / 8 - 0.12)} ${45 + 42 * Math.sin((i * Math.PI) / 8 - 0.12)} L${45 + 42 * Math.cos((i * Math.PI) / 8 + 0.12)} ${45 + 42 * Math.sin((i * Math.PI) / 8 + 0.12)}Z"/>`).join("")}</g>
<circle cx="45" cy="45" r="32" fill="#f2c94c" stroke="#8a6500" stroke-width="2"/>
<circle cx="45" cy="45" r="26" fill="none" stroke="#8a6500" stroke-dasharray="2 2"/>
<text x="45" y="41" text-anchor="middle" font-family="Georgia, serif" font-size="9" font-weight="bold" fill="#5a3f00">CERTIFIED</text>
<text x="45" y="53" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#5a3f00">SAFE</text>
<text x="45" y="63" text-anchor="middle" font-family="Georgia, serif" font-size="6" fill="#5a3f00">DR. MARBURG</text>
</svg>`)

export const CSS = `
.drm { position:relative; display:flex; flex-direction:column; block-size:100%; min-block-size:0; background:#c0c0c0; color:#000;
  font: 12px Tahoma, "MS Sans Serif", Arial, sans-serif; outline:none; overflow:hidden; }
.drm * { box-sizing:border-box; }
.drm [hidden] { display:none !important; }
.drm.virus-mode { filter: invert(1) hue-rotate(180deg); }

/* the bundled search toolbar nobody asked for */
.drm .drm-toolbar { display:flex; align-items:center; gap:6px; padding:3px 6px; background:linear-gradient(#fff6c8,#f0d860); border-bottom:1px solid #a08000; flex:0 0 auto; }
.drm .drm-toolbar b { color:#a00000; white-space:nowrap; }
.drm .drm-toolbar input { flex:1 1 auto; min-inline-size:40px; font:12px Tahoma, Arial, sans-serif; padding:1px 3px; }
.drm .drm-toolbar .drm-x { cursor:default; padding:0 4px; font-weight:bold; }

.drm .drm-head { display:flex; align-items:center; gap:10px; padding:6px 10px; color:#fff; flex:0 0 auto;
  background:linear-gradient(90deg,#000060,#1a5fd0 60%,#2a9ad8); border-bottom:2px solid #000; }
.drm .drm-head img { inline-size:40px; block-size:40px; flex:0 0 auto; }
.drm .drm-head h1 { margin:0; font: bold 18px/1.1 Georgia, "Times New Roman", serif; letter-spacing:.5px; text-shadow:1px 1px #000; }
.drm .drm-head small { display:block; font-size:11px; opacity:.9; }
.drm .drm-head .drm-tier { margin-left:auto; text-align:right; font-size:11px; }
.drm .drm-head .drm-tier b { color:#ffd84a; }

.drm .drm-body { flex:1 1 0; min-block-size:0; display:flex; }
.drm nav { flex:0 0 132px; background:linear-gradient(#004a6a,#002a40); padding:6px 4px; display:flex; flex-direction:column; gap:2px; overflow:auto; }
.drm nav .drm-nav { display:flex; align-items:center; gap:6px; padding:6px 6px; color:#cfe8ff; cursor:default; border:1px solid transparent; user-select:none; }
.drm nav .drm-nav:hover { border-color:#5fa8d0; color:#fff; }
.drm nav .drm-nav.on { background:#c0c0c0; color:#000; border-color:#fff #808080 #808080 #fff; font-weight:bold; }
.drm nav .drm-nav i { font-style:normal; inline-size:18px; text-align:center; }
.drm main { flex:1 1 0; min-inline-size:0; overflow:auto; padding:10px 12px; background:#d4d0c8; border-left:2px solid #808080; }
.drm main h2 { margin:0 0 8px; font:bold 15px Georgia, serif; }
.drm main p { margin:4px 0 8px; line-height:1.35; }

.drm .drm-status { display:flex; gap:14px; align-items:center; margin-bottom:10px; }
.drm .drm-status img { inline-size:80px; block-size:80px; }
.drm .drm-verdict { font:bold 16px Georgia, serif; }
.drm .drm-verdict span { color:#006000; }
.drm .drm-verdict span.off { color:#a06000; }
.drm .drm-grid { display:grid; grid-template-columns:auto 1fr; gap:3px 12px; margin:6px 0 12px; }
.drm .drm-grid dt { font-weight:bold; }
.drm .drm-grid dd { margin:0; }
.drm .drm-actions { display:flex; flex-wrap:wrap; gap:6px; margin:6px 0; }
.drm .drm-big { font-weight:bold; padding:6px 16px; }
.drm .drm-counter { font: bold 22px "Courier New", monospace; color:#c00000; }

.drm .drm-progress { block-size:18px; border:2px inset #fff; border-color:#808080 #fff #fff #808080; background:#fff; position:relative; overflow:hidden; margin:4px 0; }
.drm .drm-progress > div { position:absolute; inset:0 auto 0 0; inline-size:0; background:repeating-linear-gradient(90deg,#000080 0 9px,transparent 9px 11px); transition: inline-size .15s linear; }
.drm .drm-progress.gold > div { background:repeating-linear-gradient(90deg,#d4a017 0 9px,transparent 9px 11px); }
.drm .drm-file { font: 11px "Courier New", monospace; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; block-size:15px; }

.drm table.drm-table { inline-size:100%; border-collapse:collapse; background:#fff; margin:6px 0; }
.drm table.drm-table th, .drm table.drm-table td { border:1px solid #c0c0c0; padding:2px 5px; text-align:left; vertical-align:top; }
.drm table.drm-table th { background:#e8e8e8; position:sticky; top:0; }
.drm table.drm-table td.path { font: 11px "Courier New", monospace; word-break:break-all; max-inline-size:200px; }
.drm table.drm-table td.num { text-align:right; white-space:nowrap; }
.drm table.drm-table tr.safe td { background:#eaffea; }
.drm table.drm-table tr.done td { color:#777; }
.drm .drm-sev { font-weight:bold; white-space:nowrap; }
.drm .drm-row-actions { display:flex; flex-wrap:wrap; gap:2px; }
.drm .drm-row-actions button { font-size:11px; padding:1px 4px; min-inline-size:0; }
.drm .drm-badge { display:inline-block; padding:0 4px; background:#2fa84f; color:#fff; font-weight:bold; font-size:11px; }
.drm .drm-tip { background:#ffffe1; border:1px solid #000; padding:5px 8px; margin:8px 0; }

.drm .drm-jail { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:8px; }
.drm .drm-cell { background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; padding:6px; display:flex; flex-direction:column; gap:4px; }
.drm .drm-cell .drm-bars { position:relative; block-size:56px; display:grid; place-items:center; background:#e8e8e8; font-size:30px; }
.drm .drm-cell .drm-bars img { inline-size:32px; block-size:32px; image-rendering:pixelated; }
.drm .drm-cell .drm-bars::after { content:""; position:absolute; inset:0; background:repeating-linear-gradient(90deg,transparent 0 9px,#333 9px 12px); border:2px solid #333; pointer-events:none; }
.drm .drm-cell b { word-break:break-word; }
.drm .drm-cell ul { margin:0; padding-left:14px; font-size:11px; max-block-size:70px; overflow:auto; }
.drm .drm-cell .drm-row-actions button { flex:1 1 auto; }
.drm .drm-wiggle { animation: drm-wiggle .4s ease-in-out 2; }
@keyframes drm-wiggle { 25% { transform: rotate(-8deg) } 75% { transform: rotate(8deg) } }

.drm footer { flex:0 0 auto; display:flex; gap:2px; padding:2px; border-top:1px solid #fff; }
.drm footer span { border:1px solid; border-color:#808080 #fff #fff #808080; padding:1px 6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.drm footer span:first-child { flex:1 1 auto; }

/* in-window dialogs */
.drm .drm-modal { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background:rgb(0 0 0 / .25); }
.drm .drm-dialog { background:#c0c0c0; border:2px outset #fff; box-shadow:2px 2px 0 #000; min-inline-size:280px; max-inline-size:94%; max-block-size:94%; display:flex; flex-direction:column; position:relative; }
.drm .drm-dialog > header { background:linear-gradient(90deg,#000080,#1084d0); color:#fff; font-weight:bold; padding:3px 6px; }
.drm .drm-dialog > .drm-dbody { padding:10px 12px; overflow:auto; display:flex; flex-direction:column; gap:8px; line-height:1.35; white-space:pre-wrap; }
.drm .drm-dialog > .drm-dfoot { display:flex; justify-content:flex-end; gap:6px; padding:0 12px 10px; position:relative; min-block-size:34px; }
.drm .drm-dialog > .drm-dfoot button { min-inline-size:80px; }
.drm .drm-dodge { position:relative; transition: transform .12s ease-out; }
.drm .drm-check { display:flex; gap:6px; align-items:center; white-space:normal; }

.drm .drm-tiers { display:grid; grid-template-columns:repeat(4,minmax(110px,1fr)); gap:6px; white-space:normal; }
.drm .drm-tiers > div { background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; padding:6px; display:flex; flex-direction:column; gap:4px; }
.drm .drm-tiers h3 { margin:0; font:bold 14px Georgia, serif; }
.drm .drm-tiers .gold { background:linear-gradient(#fff8d8,#f2d27a); }
.drm .drm-tiers .platinum { background:linear-gradient(#ffffff,#d8dde8); }
.drm .drm-tiers .plutonium { background:linear-gradient(#e8ffd8,#9eff5a); box-shadow: 0 0 10px #6f0; }
.drm .drm-tiers ul { margin:0; padding-left:14px; font-size:11px; flex:1 1 auto; }

.drm .drm-cert { background:#fffdf3; border:6px double #8a6500; padding:14px 18px; text-align:center; font-family: Georgia, "Times New Roman", serif; position:relative; white-space:normal; max-inline-size:440px; }
.drm .drm-cert h3 { margin:0 0 4px; font-size:20px; letter-spacing:2px; color:#5a3f00; }
.drm .drm-cert .name { font-size:18px; font-style:italic; margin:6px 0; color:#000060; word-break:break-word; }
.drm .drm-cert .sig { font: italic 20px "Brush Script MT", "Segoe Script", cursive; border-top:1px solid #000; display:inline-block; padding:0 20px; margin-top:8px; }
.drm .drm-cert img { position:absolute; right:8px; bottom:8px; inline-size:70px; block-size:70px; }
.drm .drm-cert small { display:block; color:#555; }

.drm .drm-rx { background:#fff; border:1px solid #888; padding:12px 16px; font-family: Georgia, serif; white-space:normal; inline-size:340px;
  background-image: repeating-linear-gradient(transparent 0 23px, #c8dcff 23px 24px); }
.drm .drm-rx .rx { font: bold 30px Georgia, serif; float:left; margin-right:8px; line-height:1; }
.drm .drm-rx ol { font: italic 15px "Segoe Script", "Comic Sans MS", cursive; clear:both; padding-left:20px; }

.drm .drm-thermo { display:flex; align-items:center; gap:10px; }
.drm .drm-thermo .tube { inline-size:16px; block-size:130px; border:2px solid #444; border-radius:8px; position:relative; background:#fff; }
.drm .drm-thermo .tube > div { position:absolute; inset:auto 2px 2px 2px; background:#d00; border-radius:5px; transition: block-size .3s; }
.drm .drm-thermo .read { font: bold 26px "Courier New", monospace; }
.drm .drm-meter { block-size:22px; border:2px inset #fff; background:#000; position:relative; }
.drm .drm-meter > div { position:absolute; inset:0 auto 0 0; background:linear-gradient(90deg,#0c0,#ee0 70%,#e00); inline-size:0; }
.drm .drm-knee { font-size:56px; cursor:pointer; text-align:center; user-select:none; transition: transform .1s; }
.drm .drm-knee.kick { transform: rotate(-35deg) translateX(10px); }

.drm .drm-boom { position:absolute; inset:0; z-index:40; display:grid; place-items:center; background:radial-gradient(circle,#fff 0,#ffe600 20%,#ff6a00 45%,#600 80%); color:#fff;
  font: bold 26px Impact, "Arial Black", sans-serif; text-shadow:2px 2px #000; text-align:center; animation: drm-boom 1.6s ease-out; padding:20px; }
@keyframes drm-boom { from { transform:scale(.1); opacity:0 } 30% { transform:scale(1.15); opacity:1 } to { transform:scale(1) } }
.drm .drm-userscan li { animation: drm-in .3s ease-out; }
@keyframes drm-in { from { opacity:0; transform:translateX(-10px) } }
`
