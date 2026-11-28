# FFmpeg 93

ffmpeg.wasm, for MediaPlayer: formats the browser can't play are converted here first
(WAV for audio, MP4 H.264/AAC for video). See `transcode.js`.

- `ffmpeg/`  @ffmpeg/ffmpeg 0.12.15 (ESM build), MIT license
- `core/`    @ffmpeg/core 0.12.10 (single-threaded ESM build), GPL-2.0-or-later (includes x264)

The single-threaded core works without SharedArrayBuffer / cross-origin isolation.
`ffmpeg-core.wasm` (~32 MB) is only downloaded the first time a file needs converting.

Source: https://github.com/ffmpegwasm/ffmpeg.wasm
