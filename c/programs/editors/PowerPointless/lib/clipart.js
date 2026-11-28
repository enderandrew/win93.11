/*
  WordPad 93 Clip Art Gallery: original, lovingly mediocre 1990s-style clip art.
  Each piece is an SVG; it's turned into a PNG when inserted so it survives
  saving to RTF and DOCX.
*/

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`

export const CLIPART = [
  {
    name: "Under Construction",
    svg: svg(
      160, 140,
      `<polygon points="80,4 156,80 80,136 4,80" fill="#ffd200" stroke="#000" stroke-width="5"/>
       <g transform="translate(80 58)"><circle r="9" fill="#000"/><path d="M-4 9 L-14 40 M4 9 L10 26 L22 22 M-2 16 L-22 22" stroke="#000" stroke-width="7" stroke-linecap="round" fill="none"/>
       <path d="M18 18 L32 40" stroke="#000" stroke-width="5"/><path d="M26 34 h18 v8 h-22z" fill="#000"/></g>
       <rect x="20" y="104" width="120" height="16" fill="#000"/>
       <text x="80" y="116" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="10.5" fill="#ffd200" text-anchor="middle">UNDER CONSTRUCTION</text>`,
    ),
  },
  {
    name: "Business Growth",
    svg: svg(
      160, 130,
      `<rect x="1" y="1" width="158" height="128" fill="#fff" stroke="#000" stroke-width="2"/>
       <path d="M20 112 H148 M20 112 V14" stroke="#000" stroke-width="3"/>
       <rect x="30" y="80" width="20" height="32" fill="#0000c0"/><rect x="58" y="64" width="20" height="48" fill="#00a000"/>
       <rect x="86" y="46" width="20" height="66" fill="#e0c000"/><rect x="114" y="22" width="20" height="90" fill="#c00000"/>
       <path d="M26 92 L60 58 L80 70 L132 18" stroke="#ff0000" stroke-width="6" fill="none" stroke-linejoin="round"/>
       <polygon points="140,8 142,32 118,18" fill="#ff0000"/>
       <text x="84" y="126" font-family="Arial" font-size="9" text-anchor="middle">SYNERGY</text>`,
    ),
  },
  {
    name: "Bright Idea",
    svg: svg(
      120, 150,
      `<g stroke="#e8a000" stroke-width="5" stroke-linecap="round"><path d="M60 6v14M14 54h14M92 54h14M24 18l10 10M96 18l-10 10M18 92l10-8M102 92l-10-8"/></g>
       <path d="M60 26a32 32 0 0 0-20 57c6 6 6 12 6 20h28c0-8 0-14 6-20a32 32 0 0 0-20-57z" fill="#fff35a" stroke="#000" stroke-width="4"/>
       <path d="M52 100 L52 74 L60 82 L68 74 L68 100" stroke="#000" stroke-width="2" fill="none"/>
       <rect x="44" y="104" width="32" height="8" fill="#aaa" stroke="#000" stroke-width="3"/>
       <rect x="44" y="114" width="32" height="8" fill="#aaa" stroke="#000" stroke-width="3"/>
       <path d="M50 124h20l-4 10h-12z" fill="#555" stroke="#000" stroke-width="3"/>`,
    ),
  },
  {
    name: "Information Superhighway",
    svg: svg(
      150, 150,
      `<circle cx="75" cy="70" r="58" fill="#3a7bff" stroke="#000" stroke-width="4"/>
       <path d="M40 34c14 4 18 16 10 24s6 18-4 30-20 4-26-6M88 22c-6 10 6 16 18 14s14 16 4 22-10 22 4 30" fill="#2fbf3f" stroke="#000" stroke-width="3"/>
       <ellipse cx="75" cy="70" rx="58" ry="22" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>
       <ellipse cx="75" cy="70" rx="24" ry="58" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>
       <path d="M0 150 L58 118 H92 L150 150z" fill="#444"/><path d="M75 122 V130 M75 136 V146" stroke="#ffd200" stroke-width="4"/>
       <text x="75" y="114" font-family="Arial Black, Arial" font-weight="900" font-size="11" fill="#fff" stroke="#000" stroke-width=".6" text-anchor="middle">www.</text>`,
    ),
  },
  {
    name: "Smiley :-)",
    svg: svg(
      120, 120,
      `<circle cx="60" cy="60" r="54" fill="#ffe500" stroke="#000" stroke-width="5"/>
       <ellipse cx="42" cy="46" rx="7" ry="12"/><ellipse cx="78" cy="46" rx="7" ry="12"/>
       <path d="M30 72 Q60 104 90 72" stroke="#000" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    ),
  },
  {
    name: "Floppy Disk (1.44 MB of Pure Power)",
    svg: svg(
      120, 120,
      `<path d="M6 6 H104 L114 16 V114 H6z" fill="#222" stroke="#000" stroke-width="3"/>
       <rect x="28" y="6" width="58" height="36" fill="#c8c8c8"/><rect x="66" y="12" width="12" height="24" fill="#222"/>
       <rect x="20" y="58" width="80" height="56" fill="#fff"/>
       <path d="M28 72h64M28 84h64M28 96h40" stroke="#33f" stroke-width="2"/>
       <text x="60" y="70" font-family="Comic Sans MS, cursive" font-size="10" text-anchor="middle" fill="#c00">MY STUFF!!</text>`,
    ),
  },
  {
    name: "World's Best Document",
    svg: svg(
      130, 150,
      `<path d="M30 14 H100 V44 A35 35 0 0 1 30 44z" fill="#ffc400" stroke="#000" stroke-width="4"/>
       <path d="M30 22 C6 22 8 52 34 56 M100 22 C124 22 122 52 96 56" fill="none" stroke="#000" stroke-width="5"/>
       <rect x="56" y="78" width="18" height="26" fill="#ffc400" stroke="#000" stroke-width="4"/>
       <rect x="34" y="104" width="62" height="16" fill="#8b4513" stroke="#000" stroke-width="4"/>
       <rect x="26" y="120" width="78" height="20" fill="#8b4513" stroke="#000" stroke-width="4"/>
       <text x="65" y="134" font-family="Arial" font-weight="bold" font-size="9" fill="#ffd700" text-anchor="middle">#1 DOC</text>
       <path d="M65 26 l5 10 11 1 -8 7 3 11 -11 -6 -11 6 3 -11 -8 -7 11 -1z" fill="#fff"/>`,
    ),
  },
  {
    name: "Party Time!",
    svg: svg(
      150, 140,
      `<path d="M18 132 L56 26 L94 110z" fill="#ff3ca0" stroke="#000" stroke-width="4"/>
       <path d="M44 60 L72 72 M34 88 L82 100" stroke="#ffe500" stroke-width="7"/>
       <circle cx="56" cy="22" r="8" fill="#00d0ff" stroke="#000" stroke-width="3"/>
       <ellipse cx="116" cy="42" rx="20" ry="26" fill="#ff2020" stroke="#000" stroke-width="3"/><path d="M116 68 q-6 20 6 40 t0 30" fill="none" stroke="#000" stroke-width="2"/>
       <g stroke-width="5" stroke-linecap="round"><path d="M100 96l8 6" stroke="#0a0"/><path d="M126 86l2 9" stroke="#00f"/><path d="M18 30l8 4" stroke="#f80"/><path d="M90 14l6 -5" stroke="#a0f"/><path d="M130 116l9-3" stroke="#f0a"/></g>`,
    ),
  },
  {
    name: "Generic Handshake Of Synergy",
    svg: svg(
      170, 110,
      `<path d="M0 30 H44 L64 40 V80 H0z" fill="#1f3c88" stroke="#000" stroke-width="3"/>
       <path d="M170 30 H126 L106 40 V80 H170z" fill="#555" stroke="#000" stroke-width="3"/>
       <path d="M58 44 C76 36 96 36 112 44 L120 60 C112 72 100 82 82 84 C70 84 62 78 56 70z" fill="#f2c79a" stroke="#000" stroke-width="3"/>
       <path d="M74 54 L104 58 M70 64 L102 70 M72 74 L96 78" stroke="#000" stroke-width="2"/>
       <rect x="40" y="28" width="12" height="54" fill="#fff" stroke="#000" stroke-width="2"/>
       <rect x="118" y="28" width="12" height="54" fill="#fff" stroke="#000" stroke-width="2"/>
       <text x="85" y="104" font-family="Times New Roman" font-style="italic" font-size="13" text-anchor="middle">Partnership</text>`,
    ),
  },
]

export const svgDataURL = (markup) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`

// Draw any image source to a PNG data: URL (for saving in RTF/DOCX)
export function toPNG(src, maxWidth = 640) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxWidth / (img.naturalWidth || maxWidth))
      const w = Math.max(1, Math.round((img.naturalWidth || 100) * scale))
      const h = Math.max(1, Math.round((img.naturalHeight || 100) * scale))
      const canvas = document.createElement("canvas")
      canvas.width = w
      canvas.height = h
      canvas.getContext("2d").drawImage(img, 0, 0, w, h)
      resolve({ src: canvas.toDataURL("image/png"), width: w, height: h })
    }
    img.onerror = () => reject(new Error("That picture could not be read."))
    img.src = src
  })
}
