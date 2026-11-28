// Equalizer presets: dB for 31, 62, 125, 250, 500, 1K, 2K, 4K, 8K, 16K Hz, plus preamp.
export const EQ_PRESETS = [
  { id: "flat", label: "Flat", bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], preamp: 0 },
  { id: "rock", label: "Rock", bands: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5], preamp: -3 },
  { id: "pop", label: "Pop", bands: [-1, 1, 3, 4, 4, 2, 0, -1, -1, -1], preamp: -2 },
  { id: "techno", label: "Techno", bands: [6, 5, 1, -2, -2, 0, 2, 4, 5, 5], preamp: -4 },
  { id: "dance", label: "Dance", bands: [7, 6, 3, 0, 0, -3, -4, -4, 0, 0], preamp: -4 },
  { id: "classical", label: "Classical", bands: [0, 0, 0, 0, 0, 0, -4, -4, -4, -6], preamp: 0 },
  { id: "vocal", label: "Vocal", bands: [-3, -3, -1, 1, 4, 5, 4, 2, 0, -2], preamp: -2 },
  { id: "full-bass", label: "Full Bass", bands: [8, 8, 7, 5, 2, -2, -4, -6, -7, -7], preamp: -5 },
  { id: "full-treble", label: "Full Treble", bands: [-8, -8, -7, -3, 1, 5, 9, 11, 12, 12], preamp: -6 },
  { id: "loudness", label: "Loudness (Big Smile)", bands: [7, 5, 2, 0, -2, -2, 0, 2, 5, 7], preamp: -4 },
  // the parody ones
  { id: "laptop", label: "Laptop Speakers", bands: [-12, -12, -12, -9, -2, 3, 5, 4, 0, -6], preamp: 0 },
  { id: "bass-boosted", label: "BASS BOOSTED", bands: [12, 12, 12, 10, 4, 0, 0, 0, 0, 0], preamp: 0 },
  { id: "earbuds", label: "Earbuds from a Plane", bands: [-12, -10, -8, -4, 2, 6, 6, 2, -4, -10], preamp: 0 },
  { id: "underwater", label: "Underwater", bands: [6, 6, 4, 0, -6, -12, -12, -12, -12, -12], preamp: 0 },
]

// Speed presets: playback rate, keep pitch, reverb wet level
export const SPEED_PRESETS = [
  { id: "normal", label: "Normal", rate: 1, preservesPitch: true, reverb: 0 },
  { id: "nightcore", label: "Nightcore", rate: 1.25, preservesPitch: false, reverb: 0 },
  { id: "chipmunk", label: "Chipmunks", rate: 1.6, preservesPitch: false, reverb: 0 },
  { id: "vaporwave", label: "Vaporwave", rate: 0.8, preservesPitch: false, reverb: 0.6 },
  { id: "slowed", label: "Slowed + Reverb", rate: 0.85, preservesPitch: false, reverb: 0.45 },
  { id: "screwed", label: "Chopped & Screwed", rate: 0.7, preservesPitch: false, reverb: 0.15 },
]

export const DEFAULT_FX = {
  eq: { on: true, preset: "flat", bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], preamp: 0 },
  balance: 0,
  mono: false,
  karaoke: false,
  fade: 0, // seconds, 0 = off
  vinyl: false,
  tape: "off", // off | fresh | worn
  neighbor: false,
  hold: false,
  crush: false,
  cdSkip: false,
  intro: true,
}
