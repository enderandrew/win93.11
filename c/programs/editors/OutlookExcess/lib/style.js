/* Outlook Excess: look and feel (Windows 98 mail client, plus a bit too much) */

const svg = (body, size = 24) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">${body}</svg>`,
  )}`

const ENV = `<rect x="2" y="6" width="17" height="12" fill="#fff" stroke="#000"/><path d="M2 6l8.5 7L19 6" fill="none" stroke="#000"/>`

export const ICONS = {
  create: svg(`${ENV}<path d="M15 3l6 6-8 8h-3v-3z" fill="#ff0" stroke="#000"/><path d="M10 17l3-3" stroke="#000"/>`),
  reply: svg(`${ENV}<path d="M13 15h-5l2-3-5 4 5 4-2-3h7z" fill="#0a0" stroke="#000" stroke-linejoin="round"/>`),
  replyAll: svg(`${ENV}<path d="M15 15h-5l2-3-5 4 5 4-2-3h7z" fill="#0a0" stroke="#000"/><path d="M8 12l-5 4 5 4" fill="none" stroke="#060" stroke-width="1.5"/>`),
  forward: svg(`${ENV}<path d="M9 15h5l-2-3 5 4-5 4 2-3H9z" fill="#06c" stroke="#000" stroke-linejoin="round"/>`),
  print: svg(`<rect x="6" y="3" width="12" height="6" fill="#fff" stroke="#000"/><rect x="3" y="9" width="18" height="8" fill="#ccc" stroke="#000"/><rect x="6" y="14" width="12" height="7" fill="#fff" stroke="#000"/><circle cx="18" cy="12" r="1" fill="#0a0"/>`),
  delete: svg(`<path d="M5 5l14 14M19 5L5 19" stroke="#c00" stroke-width="4" stroke-linecap="round"/><path d="M5 5l14 14M19 5L5 19" stroke="#f66" stroke-width="1.5" stroke-linecap="round"/>`),
  sendrecv: svg(`${ENV}<path d="M20 2v6h-6" fill="none" stroke="#06c" stroke-width="2"/><path d="M4 22v-5h6" fill="none" stroke="#0a0" stroke-width="2"/>`),
  addresses: svg(`<rect x="5" y="2" width="14" height="20" fill="#c33" stroke="#000"/><rect x="7" y="4" width="10" height="16" fill="#fff" stroke="#000"/><circle cx="12" cy="10" r="2.5" fill="#fc9" stroke="#000"/><path d="M8 17c1-3 7-3 8 0" fill="#06c" stroke="#000"/><path d="M3 6h3M3 10h3M3 14h3M3 18h3" stroke="#000"/>`),
  find: svg(`<circle cx="10" cy="10" r="6" fill="#cef" stroke="#000" stroke-width="2"/><path d="M14.5 14.5l6 6" stroke="#000" stroke-width="3" stroke-linecap="round"/>`),
  more: svg(`<path d="M5 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="#000" stroke-width="2.5"/>`),
  send: svg(`<path d="M2 12l20-9-7 19-3-8z" fill="#fff" stroke="#000" stroke-linejoin="round"/><path d="M12 14l10-11" stroke="#000"/>`),
  attach: svg(`<path d="M16 6v10a4 4 0 0 1-8 0V5a3 3 0 0 1 6 0v10a1.5 1.5 0 0 1-3 0V7" fill="none" stroke="#000" stroke-width="1.6"/>`),
  spell: svg(`<text x="2" y="12" font-size="10" font-family="Arial" font-weight="bold">ABC</text><path d="M5 17l4 4 10-10" fill="none" stroke="#0a0" stroke-width="2.5"/>`),
  excess: svg(`<text x="1" y="19" font-size="18" font-family="Impact,Arial" fill="#f0f" stroke="#000" stroke-width=".6">!!!</text>`),

  // folders
  root: svg(`<rect x="3" y="7" width="16" height="12" fill="#ffd966" stroke="#000"/><path d="M3 7l8 6 8-6" fill="none" stroke="#000"/><path d="M8 3h10v8" fill="#fff" stroke="#000"/><path d="M11 2h10v9" fill="#fff" stroke="#000"/>`, 16),
  local: svg(`<path d="M2 6h7l2 2h11v13H2z" fill="#fc6" stroke="#000"/>`, 16),
  inbox: svg(`<path d="M2 13l3-9h14l3 9v7H2z" fill="#fff" stroke="#000"/><path d="M2 13h6l1 3h6l1-3h6" fill="#ddd" stroke="#000"/><path d="M8 6h8M7 9h10" stroke="#06c"/>`, 16),
  outbox: svg(`<path d="M2 13l3-9h14l3 9v7H2z" fill="#fff" stroke="#000"/><path d="M2 13h6l1 3h6l1-3h6" fill="#ddd" stroke="#000"/><path d="M12 11V3M8 7l4-4 4 4" fill="none" stroke="#c00" stroke-width="2"/>`, 16),
  sent: svg(`<path d="M2 12l20-9-7 19-3-8z" fill="#fff" stroke="#000" stroke-linejoin="round"/>`, 16),
  deleted: svg(`<path d="M5 6h14l-2 16H7z" fill="#ccc" stroke="#000"/><path d="M3 6h18M9 3h6v3" fill="none" stroke="#000"/><path d="M9 10v9M12 10v9M15 10v9" stroke="#666"/>`, 16),
  drafts: svg(`<rect x="4" y="2" width="14" height="19" fill="#fff" stroke="#000"/><path d="M7 7h8M7 10h8M7 13h5" stroke="#999"/><path d="M14 20l7-7 2 2-7 7h-2z" fill="#ff0" stroke="#000"/>`, 16),
  junk: svg(`<path d="M2 13l3-9h14l3 9v7H2z" fill="#fff" stroke="#000"/><text x="6" y="17" font-size="10" font-weight="bold" fill="#c00" font-family="Arial">$$</text>`, 16),
  find16: svg(`<circle cx="10" cy="10" r="6" fill="#cef" stroke="#000" stroke-width="2"/><path d="M14.5 14.5l6 6" stroke="#000" stroke-width="3"/>`, 16),
  contact: svg(`<circle cx="12" cy="8" r="5" fill="#fc9" stroke="#000"/><path d="M3 23c1-7 17-7 18 0z" fill="#06c" stroke="#000"/>`, 16),

  // message list
  unread: svg(`<rect x="2" y="6" width="20" height="13" fill="#ffffc0" stroke="#000"/><path d="M2 6l10 8 10-8" fill="none" stroke="#000"/>`, 16),
  read: svg(`<path d="M2 10l10-7 10 7v10H2z" fill="#fff" stroke="#000"/><path d="M2 10l10 6 10-6" fill="none" stroke="#000"/><rect x="5" y="6" width="14" height="7" fill="#fff" stroke="#999"/>`, 16),
  clip: svg(`<path d="M16 6v10a4 4 0 0 1-8 0V5a3 3 0 0 1 6 0v10a1.5 1.5 0 0 1-3 0V7" fill="none" stroke="#000" stroke-width="2"/>`, 16),
  flag: svg(`<path d="M5 2v21" stroke="#000" stroke-width="2"/><path d="M6 3h13l-3 5 3 5H6z" fill="#e00" stroke="#000"/>`, 16),
  high: svg(`<path d="M12 2v14" stroke="#e00" stroke-width="4"/><circle cx="12" cy="21" r="2.5" fill="#e00"/>`, 16),
  low: svg(`<path d="M12 4v14M6 12l6 7 6-7" fill="none" stroke="#06c" stroke-width="3"/>`, 16),
}

export const LOGO = svg(
  `<rect x="2" y="9" width="17" height="12" fill="#ffd966" stroke="#000"/><path d="M2 9l8.5 7L19 9" fill="none" stroke="#000"/>
   <rect x="5" y="2" width="12" height="8" fill="#fff" stroke="#000" transform="rotate(-12 11 6)"/>
   <rect x="9" y="1" width="12" height="8" fill="#fff" stroke="#000" transform="rotate(10 15 5)"/>
   <rect x="7" y="4" width="12" height="8" fill="#fff" stroke="#000"/>
   <path d="M9 7h8M9 9h6" stroke="#06c"/>`,
  48,
)

// OE-style "stationery" (for the backgrounds you never asked for)
export const STATIONERY = [
  { id: "none", label: "(None)", css: "" },
  { id: "ivy", label: "Ivy", css: "background: linear-gradient(90deg,#2e7d32 0 14px,#a5d6a7 14px 18px,#fffef5 18px); padding-left:28px !important; font-family: Georgia, serif;" },
  { id: "balloons", label: "Balloons", css: "background: radial-gradient(circle at 92% 20%, #f44 0 18px, transparent 19px), radial-gradient(circle at 84% 34%, #48f 0 16px, transparent 17px), radial-gradient(circle at 95% 46%, #fd0 0 15px, transparent 16px), #fffaf0;" },
  { id: "comic", label: "Comic Sans Party", css: "background: repeating-linear-gradient(45deg,#fff0fa 0 12px,#f0fff4 12px 24px); font-family: 'Comic Sans MS', 'Comic Neue', cursive; color:#a0a;" },
  { id: "flames", label: "Flaming Skulls", css: "background: linear-gradient(0deg,#f60 0,#900 30%,#000 70%); color:#ff0; font-family: Impact, Arial Black, sans-serif; letter-spacing:.5px;" },
  { id: "construction", label: "Under Construction", css: "border: 10px solid; border-image: repeating-linear-gradient(45deg,#000 0 10px,#fc0 10px 20px) 10; background:#fffbe0; font-family: 'Courier New', monospace;" },
  { id: "matrix", label: "Hacker", css: "background:#000; color:#0f0; font-family:'Courier New', monospace; text-shadow:0 0 3px #0f0;" },
  { id: "stars", label: "Starry Night (GeoCities)", css: "background: radial-gradient(#fff 1px, transparent 1.5px) 0 0/23px 23px, radial-gradient(#ff8 1px, transparent 1.5px) 11px 9px/31px 31px, #000033; color:#fff; font-family: 'Times New Roman', serif;" },
  { id: "notebook", label: "Notebook Paper", css: "background: linear-gradient(90deg, transparent 38px, #f88 38px 40px, transparent 40px), repeating-linear-gradient(#fff 0 21px, #9cf 21px 22px) 0 6px; background-attachment: local; line-height:22px; padding-left:48px !important; font-family: 'Comic Sans MS', 'Segoe Print', cursive; color:#123;" },
  { id: "hearts", label: "Hearts (Valentine's Day)", css: "background: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36'%3E%3Cpath d='M18 29s-10-6.4-10-13a5.5 5.5 0 0 1 10-3.2A5.5 5.5 0 0 1 28 16c0 6.6-10 13-10 13z' fill='%23ffb3d1'/%3E%3C/svg%3E\") 0 0/36px 36px, #fff0f6; background-attachment: local; color:#b0005a; font-family: Georgia, serif; font-style: italic;" },
  { id: "tiedye", label: "Tie-Dye", css: "background: conic-gradient(from 0deg at 50% 50%, #ff5a5a, #ffd75a, #7dff5a, #5affe6, #5a7dff, #d75aff, #ff5a5a); color:#000; font-weight:bold; text-shadow: 0 0 3px #fff, 0 0 6px #fff;" },
  { id: "blueprint", label: "Blueprint", css: "background: linear-gradient(#ffffff22 1px, transparent 1px) 0 0/20px 20px, linear-gradient(90deg, #ffffff22 1px, transparent 1px) 0 0/20px 20px, #1d4e89; background-attachment: local; color:#fff; font-family: 'Courier New', monospace; text-transform: uppercase; letter-spacing:1px;" },
  { id: "parchment", label: "Ye Olde Parchment", css: "background: radial-gradient(ellipse at center, #fbf0d0 40%, #e3c88d 100%); color:#4a2f0b; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, serif; font-size:14px;" },
  { id: "vaporwave", label: "Vaporwave", css: "background: linear-gradient(transparent 70%, #ff71ce22 70%), repeating-linear-gradient(90deg, #01cdfe33 0 1px, transparent 1px 40px), linear-gradient(#2b1055, #ff71ce); color:#fff; font-family: 'Arial', sans-serif; letter-spacing:3px; text-shadow: 2px 2px #01cdfe, -1px -1px #ff71ce;" },
  { id: "bsod", label: "Blue Screen", css: "background:#0000aa; color:#fff; font-family: 'Lucida Console', 'Courier New', monospace;" },
  { id: "hotdog", label: "Hot Dog Stand", css: "background:#ff0000; color:#ffff00; font-family: 'Arial Black', Arial, sans-serif; font-weight:bold;" },
  { id: "fax", label: "Bad Fax", css: "background: repeating-radial-gradient(circle at 17% 23%, #0000000d 0 1px, transparent 1px 3px), repeating-linear-gradient(#00000008 0 1px, transparent 1px 4px), #f2f2ec; color:#222; font-family: 'Courier New', monospace; filter: blur(.35px) contrast(1.3);" },
  { id: "camo", label: "Camouflage", css: "background: radial-gradient(ellipse at 20% 30%, #556b2f 0 18%, transparent 19%) 0 0/120px 90px, radial-gradient(ellipse at 70% 60%, #3b2f1e 0 16%, transparent 17%) 0 0/110px 100px, radial-gradient(ellipse at 40% 80%, #8f9779 0 20%, transparent 21%) 0 0/90px 80px, #6b7c3f; color:#fff; font-family: Impact, 'Arial Black', sans-serif; letter-spacing:1px; text-shadow: 1px 1px #000;" },
]

export const CSS = `
.olx { position:relative; display:flex; flex-direction:column; block-size:100%; min-block-size:0; background:#c0c0c0; color:#000;
  font: 11px Tahoma, "MS Sans Serif", Arial, sans-serif; overflow:hidden; outline:none; user-select:none; }
.olx * { box-sizing:border-box; }
.olx [hidden] { display:none !important; }
.olx button { font: inherit; }

/* toolbar */
.olx-tools { display:flex; align-items:stretch; gap:1px; padding:2px 4px; border-bottom:1px solid #808080; box-shadow: 0 1px 0 #fff; flex:0 0 auto; flex-wrap:nowrap; overflow:hidden; }
.olx-tb { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; min-inline-size:52px; padding:2px 5px; background:none; border:1px solid transparent; color:#000; cursor:default; }
.olx-tb img { inline-size:24px; block-size:24px; image-rendering:pixelated; }
.olx-tb:hover:not(:disabled) { border-color:#fff #808080 #808080 #fff; }
.olx-tb:active:not(:disabled) { border-color:#808080 #fff #fff #808080; }
.olx-tb:disabled { color:#808080; }
.olx-tb:disabled img { filter: grayscale(1) opacity(.45); }
.olx-sep { inline-size:2px; margin:3px 3px; border-left:1px solid #808080; border-right:1px solid #fff; }
.olx-more { position:absolute; z-index:20; display:grid; grid-template-columns: repeat(3, auto); gap:1px; padding:3px; background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 rgb(0 0 0/.4); }
.olx-more .olx-tb { flex-direction:row; justify-content:flex-start; min-inline-size:0; padding:3px 8px; }

/* folder bar ("Inbox" title strip) */
.olx-bar { flex:0 0 auto; display:flex; align-items:center; gap:6px; padding:3px 8px; background:linear-gradient(90deg,#000080,#1084d0); color:#fff; font-size:14px; font-weight:bold; }
.olx-bar img { inline-size:16px; block-size:16px; }
.olx-bar .quota { margin-inline-start:auto; font-size:10px; font-weight:normal; display:flex; align-items:center; gap:5px; }
.olx-bar .quota i { display:inline-block; inline-size:90px; block-size:9px; background:#fff; border:1px solid #000; position:relative; overflow:hidden; }
.olx-bar .quota i::after { content:""; position:absolute; inset:0; background:repeating-linear-gradient(90deg,#c00 0 6px,#f33 6px 8px); animation: olx-over 1s linear infinite; }
@keyframes olx-over { to { transform: translateX(8px); } }

/* body: folders | list + preview */
.olx-main { flex:1 1 auto; display:flex; min-block-size:0; gap:3px; padding:3px; }
.olx-left { flex:0 0 170px; display:flex; flex-direction:column; gap:3px; min-block-size:0; }
.olx-pane { background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; overflow:auto; min-block-size:0; }
.olx-pane-title { background:#c0c0c0; padding:2px 4px; border-bottom:1px solid #808080; font-weight:normal; display:flex; justify-content:space-between; position:sticky; top:0; z-index:1; }
.olx-tree { flex:1 1 60%; }
.olx-contacts { flex:1 1 40%; }
.olx-node { display:flex; align-items:center; gap:4px; padding:1px 4px; white-space:nowrap; cursor:default; }
.olx-node img { inline-size:16px; block-size:16px; flex:none; }
.olx-node span { padding:0 2px; }
.olx-node.sel span { background:#000080; color:#fff; outline:1px dotted #ff0; }
.olx-node.bold span { font-weight:bold; }
.olx-node .count { color:#00f; font-weight:bold; }
.olx-node.drop span { background:#c0c0ff; }
.olx-right { flex:1 1 auto; display:flex; flex-direction:column; gap:3px; min-inline-size:0; min-block-size:0; }

/* message list */
.olx-list { flex:1 1 45%; }
.olx-list table { inline-size:100%; border-collapse:collapse; table-layout:fixed; }
.olx-list th { position:sticky; top:0; z-index:1; background:#c0c0c0; border:1px solid; border-color:#fff #808080 #808080 #fff; padding:1px 4px; text-align:start; font-weight:normal; white-space:nowrap; overflow:hidden; }
.olx-list th.sorted::after { content:" ▼"; font-size:8px; }
.olx-list th.sorted.asc::after { content:" ▲"; }
.olx-list th.icon { inline-size:20px; padding:1px 2px; text-align:center; }
.olx-list th.icon img { inline-size:12px; block-size:12px; vertical-align:middle; }
.olx-list td { padding:1px 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; border-bottom:1px solid transparent; }
.olx-list td.icon { padding:0 2px; text-align:center; }
.olx-list td.icon img { inline-size:14px; block-size:14px; vertical-align:middle; }
.olx-list tr.unread td { font-weight:bold; }
.olx-list tr.sel td { background:#000080; color:#fff; }
.olx-list tr.sel td.icon img { filter: drop-shadow(0 0 1px #fff); }
.olx-list .empty { padding:20px; color:#808080; text-align:center; }

/* preview */
.olx-preview { flex:1 1 55%; display:flex; flex-direction:column; }
.olx-head { flex:0 0 auto; background:#c0c0c0; padding:4px 6px; border-bottom:1px solid #808080; display:grid; grid-template-columns:auto 1fr; gap:1px 8px; user-select:text; }
.olx-head b { font-weight:bold; }
.olx-head .subj { font-weight:bold; }
.olx-atts { grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:4px; margin-top:2px; }
.olx-att { display:inline-flex; align-items:center; gap:3px; padding:1px 6px 1px 3px; background:#fff; border:1px solid #808080; cursor:pointer; }
.olx-att:hover { background:#ffffe1; }
.olx-att img { inline-size:12px; block-size:12px; }
.olx-body { flex:1 1 auto; overflow:auto; padding:8px 10px; white-space:pre-wrap; word-break:break-word; font: 13px "Arial", sans-serif; user-select:text; line-height:1.35; }
.olx-body .quote { color:#00007f; }
.olx-body a { color:#00f; text-decoration:underline; cursor:pointer; }
.olx-body.expired { position:relative; }
.olx-body .stamp { display:inline-block; margin:8px 0; padding:4px 10px; border:3px double #c00; color:#c00; font: bold 16px "Courier New", monospace; transform:rotate(-4deg); }
.olx-placeholder { color:#808080; padding:20px; text-align:center; font:11px Tahoma, Arial, sans-serif; white-space:normal; }
.olx-banner { flex:0 0 auto; background:#ffffe1; border-bottom:1px solid #808080; padding:3px 8px; display:flex; gap:8px; align-items:center; }

/* start page */
.olx-start { padding:14px 18px; font: 12px Tahoma, Arial, sans-serif; white-space:normal; display:flex; flex-direction:column; gap:10px; }
.olx-start h1 { margin:0; font: bold italic 26px "Arial Black", Arial, sans-serif; color:#000080; display:flex; align-items:center; gap:10px; }
.olx-start h1 small { font: italic 12px Georgia, serif; color:#555; display:block; }
.olx-start .tip { background:#ffffe1; border:1px solid #808080; padding:8px; }
.olx-start a { color:#00f; text-decoration:underline; cursor:pointer; }
.olx-start ul { margin:0; padding-inline-start:18px; display:grid; gap:3px; }

/* status bar */
.olx-status { flex:0 0 auto; display:flex; gap:2px; padding:2px; }
.olx-status > div { border:1px solid; border-color:#808080 #fff #fff #808080; padding:1px 6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.olx-status > div:first-child { flex:1 1 auto; }
.olx-status .online { display:flex; align-items:center; gap:4px; cursor:pointer; }
.olx-status .led { inline-size:8px; block-size:8px; border-radius:50%; background:#0c0; box-shadow:inset -1px -1px 0 rgb(0 0 0/.4); }
.olx.offline .olx-status .led { background:#c00; }

/* in-app windows (compose, reader, progress, address book) */
.olx-shade { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background:rgb(0 0 0/.08); }
.olx-win { display:flex; flex-direction:column; background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 rgb(0 0 0/.5); min-inline-size:260px; max-inline-size:calc(100% - 16px); max-block-size:calc(100% - 16px); }
.olx-win.big { inline-size:calc(100% - 24px); block-size:calc(100% - 24px); }
.olx-win-title { display:flex; align-items:center; gap:4px; padding:2px 3px 2px 5px; background:linear-gradient(90deg,#000080,#1084d0); color:#fff; font-weight:bold; }
.olx-win-title img { inline-size:16px; block-size:16px; }
.olx-win-title span { flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.olx-win-title button { inline-size:16px; block-size:14px; padding:0; line-height:10px; font: bold 10px Arial, sans-serif; background:#c0c0c0; border:1px outset #fff; color:#000; }
.olx-win-body { flex:1 1 auto; display:flex; flex-direction:column; gap:4px; padding:4px; min-block-size:0; overflow:auto; }
.olx-fields { display:grid; grid-template-columns:auto 1fr; gap:3px 6px; align-items:center; }
.olx-fields input, .olx-fields select { font: 11px Tahoma, Arial, sans-serif; padding:2px 3px; border:2px inset #fff; border-color:#808080 #fff #fff #808080; background:#fff; min-inline-size:0; }
.olx-compose textarea { flex:1 1 auto; min-block-size:120px; resize:none; font: 13px Arial, sans-serif; padding:6px; border:2px inset #fff; border-color:#808080 #fff #fff #808080; user-select:text; }
.olx-row { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
.olx-btn { min-inline-size:72px; padding:3px 10px; background:#c0c0c0; border:2px outset #fff; color:#000; }
.olx-btn:active { border-style:inset; }
.olx-progress { block-size:16px; border:2px inset #fff; border-color:#808080 #fff #fff #808080; background:#fff; padding:1px; }
.olx-progress i { display:block; block-size:100%; inline-size:0; background:repeating-linear-gradient(90deg,#000080 0 8px,transparent 8px 10px); transition:inline-size .25s; }
.olx-tasks { background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; padding:4px; display:grid; gap:2px; max-block-size:120px; overflow:auto; }
.olx-tasks div::before { content:"• "; }
.olx-tasks div.done::before { content:"✓ "; color:#080; }
.olx-tasks div.fail::before { content:"✗ "; color:#c00; }
.olx-book td { padding:1px 6px; white-space:nowrap; }
.olx-book tr:hover td { background:#000080; color:#fff; cursor:pointer; }
`
