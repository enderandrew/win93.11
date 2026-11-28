# Bananamp Visualizer

**Version 0.93.** Pictures for your music, as seen in bananamp on Windows 93 v2, plus a few new ones.

Open it from the **VIS** button in MediaPlayer. It follows whatever MediaPlayer is playing, and closes when MediaPlayer does.

- **← →** change visualization, **R** random, **F** or double-click for full screen
- *Visualization > Change Every 30 Seconds* for parties
- The bananamp classics by Jankenpopp, Zombectro, ziad87 and friends, running as they did in v2
- New for v3: Classic Bars, Oscilloscope 93, Demoscene Fire, Plasma, Mystify Your Speakers, MilkDrip 0.93, Dolphin Dance and Digital Rain

Writing your own: put a file in `visualizer/visual/` that calls `define({ options, init })` like the others, and add it to `visualizer/list.js`.
