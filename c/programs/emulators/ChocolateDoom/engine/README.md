# Engines

Three engines from one source tree, all GPL-2.0 (see COPYING.md):

| File | Game |
| --- | --- |
| `websockets-doom.js` / `.wasm` | Chocolate Doom 3 (Doom, Doom II, Final Doom, Freedoom, Chex Quest) |
| `websockets-heretic.js` / `.wasm` | Chocolate Heretic (Heretic, Heretic shareware) |
| `websockets-hexen.js` / `.wasm` | Chocolate Hexen (Hexen, the 4-level demo) |

The base is Cloudflare's doom-wasm, commit
65e0d3ae2ffa604155eebd96ed40da6567bd08f4
(https://github.com/cloudflare/doom-wasm). Cloudflare kept only Doom, so
`src/heretic/` and `src/hexen/` come from upstream Chocolate Doom at commit
376368b46b9d5f454b8f0075bfb2e843367ca618
(https://github.com/chocolate-doom/chocolate-doom), the commit doom-wasm was
forked from. `w93-changes.patch` holds every change on top of those two:

- `src/doom/w93.c`, `src/heretic/w93.c`, `src/hexen/w93.c`: the same exported
  functions in each engine for the Windows 93.11 window (`w93_get`, `w93_cheat`,
  `w93_konami`, `w93_message`, `w93_set_string`, `w93_pause`). Heretic and
  Hexen trim messages to the screen width (their message line doesn't clip,
  and a too-wide message is a fatal "Bad V_DrawPatch").
- `src/heretic/d_main.c`, `src/hexen/h2_main.c`: the game loop runs from
  `emscripten_set_main_loop` instead of `while (1)`, like doom-wasm's Doom.
- `src/i_system.c`: `I_Error` stops the browser main loop and exits, so the
  page hears about errors (the app uses that to try another IWAD).
- `opl/opl.c`: OPL music works in the browser (no busy wait for an audio
  callback that can't run until the first click).
- `src/doom/g_game.c`: the canvas fullscreen key is off (the window handles it).
- `configure.ac`, `Makefile.am` files: Heretic and Hexen are built too; no
  SAFE_HEAP / stack checks (faster), memory can grow,
  FS/ccall/cwrap/callMain exported.

Built with Emscripten 3.1.50, LLVM 18, Binaryen 115:

    git clone https://github.com/cloudflare/doom-wasm && cd doom-wasm
    git checkout 65e0d3ae2ffa604155eebd96ed40da6567bd08f4
    git clone https://github.com/chocolate-doom/chocolate-doom ../choco
    git -C ../choco checkout 376368b46b9d5f454b8f0075bfb2e843367ca618
    cp -r ../choco/src/heretic ../choco/src/hexen src/
    git apply w93-changes.patch
    emconfigure autoreconf -fiv
    ac_cv_exeext=".html" emconfigure ./configure --host=none-none-none
    emmake make
    for g in doom heretic hexen; do
      wasm-opt src/websockets-$g.wasm --strip-debug --all-features -o websockets-$g.wasm
    done

Heretic and Hexen need `graphical_startup 0` in their config (the app sets
it): their startup screens switch video modes and wait in a loop, which a
browser tab can't do.
