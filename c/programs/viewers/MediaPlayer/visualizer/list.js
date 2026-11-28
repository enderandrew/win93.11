// The visualizations, in menu order. `id` is the file in ./visual/ (without .js).
// "v2" ones are bananamp's originals from Windows 93 v2, run unchanged
// (apart from image.js) by host.js; the others were made for v3 in the same format.

export const VISUALIZATIONS = [
  // bananamp, Windows 93 v2
  { id: "frequency", title: "Frequency Bars", from: "v2" },
  { id: "frequency.svg", title: "Frequency Line", from: "v2" },
  { id: "sinewave.svg", title: "Sinewave", from: "v2" },
  { id: "sinewave.fixedSize", title: "Sine Porthole", from: "v2" },
  { id: "kickdetection", title: "Kick Detection", from: "v2" },
  { id: "spectrogram", title: "Spectrogram", from: "v2" },
  { id: "frequency.textmode", title: "Textmode", from: "v2" },
  { id: "frequency.textmode.clean", title: "Textmode Clean", from: "v2" },
  { id: "starfield.codef", title: "Starfield", from: "v2" },
  { id: "jankenpopp.acidbox.codef", title: "AcidBox", from: "v2" },
  { id: "frequency.3d", title: "FreqBar3D", from: "v2" },
  { id: "jankenpopp.3d", title: "JankenTest", from: "v2" },
  { id: "image", title: "IMage", from: "v2" },

  // new in v3
  { id: "classic.bars", title: "Classic Bars", from: "v3" },
  { id: "oscilloscope", title: "Oscilloscope 93", from: "v3" },
  { id: "fire", title: "Demoscene Fire", from: "v3" },
  { id: "plasma", title: "Plasma", from: "v3" },
  { id: "mystify", title: "Mystify Your Speakers", from: "v3" },
  { id: "tunnel", title: "MilkDrip 0.93", from: "v3" },
  { id: "dolphin", title: "Dolphin Dance", from: "v3" },
  { id: "matrix", title: "Digital Rain", from: "v3" },
]

export const DEFAULT_VIZ = "classic.bars"

export const vizById = (id) => VISUALIZATIONS.find((v) => v.id === id)
