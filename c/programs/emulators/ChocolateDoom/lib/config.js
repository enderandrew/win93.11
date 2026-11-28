// Chocolate Doom config files. Keys are DOS scancodes, as Doom stores them.
//
// Controls (browser-safe: no Ctrl or Alt, so Ctrl+W can't close the tab):
//   Arrows or WASD move, A/D strafe, mouse turns
//   Space or left click fire, E or right click open doors
//   Shift run, Esc menu, Tab map, 1-7 weapons

export const DEFAULT_CFG = {
  mouse_sensitivity: 5,
  sfx_volume: 8,
  music_volume: 8,
  show_messages: 1,
  key_right: 77, // right arrow
  key_left: 75, // left arrow
  key_up: 72, // up arrow
  key_down: 80, // down arrow
  key_strafeleft: 30, // A
  key_straferight: 32, // D
  key_fire: 57, // space
  key_use: 18, // E
  key_strafe: 46, // C
  key_speed: 42, // left shift
  use_mouse: 1,
  mouseb_fire: 0,
  mouseb_strafe: -1,
  mouseb_forward: -1,
  use_joystick: 0,
  joyb_fire: 0,
  joyb_strafe: 1,
  joyb_use: 3,
  joyb_speed: 2,
  screenblocks: 10,
  detaillevel: 0,
  snd_channels: 8,
  snd_musicdevice: 3,
  snd_sfxdevice: 3,
  snd_sbport: 0,
  snd_sbirq: 0,
  snd_sbdma: 0,
  snd_mport: 0,
  usegamma: 0,
}

export const EXTRA_CFG = {
  video_driver: '""',
  window_position: '""',
  fullscreen: 0,
  video_display: 0,
  aspect_ratio_correct: 1,
  integer_scaling: 0,
  vga_porch_flash: 0,
  window_width: 640,
  window_height: 480,
  fullscreen_width: 0,
  fullscreen_height: 0,
  force_software_renderer: 0,
  max_scaling_buffer_pixels: 16000000,
  startup_delay: 0,
  show_endoom: 0,
  show_diskicon: 1,
  png_screenshots: 1,
  snd_samplerate: 44100,
  snd_cachesize: 67108864,
  snd_maxslicetime_ms: 28,
  snd_pitchshift: 0,
  snd_musiccmd: '""',
  snd_dmxoption: '"-opl3"',
  opl_io_port: "0x388",
  use_libsamplerate: 0,
  libsamplerate_scale: "0.650000",
  music_pack_path: '""',
  timidity_cfg_path: '""',
  gus_patch_path: '""',
  gus_ram_kb: 1024,
  vanilla_savegame_limit: 1,
  vanilla_demo_limit: 1,
  vanilla_keyboard_mapping: 1,
  player_name: '"Windows93Marine"',
  grabmouse: 1,
  novert: 1,
  mouse_acceleration: "2.000000",
  mouse_threshold: 10,
  mouseb_strafeleft: -1,
  mouseb_straferight: -1,
  mouseb_use: 2, // right button
  mouseb_backward: -1,
  mouseb_prevweapon: 4,
  mouseb_nextweapon: 3,
  dclick_use: 0,
  key_pause: 69,
  key_menu_activate: 1,
  key_menu_up: 72,
  key_menu_down: 80,
  key_menu_left: 75,
  key_menu_right: 77,
  key_menu_back: 14,
  key_menu_forward: 28,
  key_menu_confirm: 21,
  key_menu_abort: 49,
  key_menu_help: 59,
  key_menu_save: 60,
  key_menu_load: 61,
  key_menu_volume: 62,
  key_menu_detail: 63,
  key_menu_qsave: 64,
  key_menu_endgame: 65,
  key_menu_messages: 66,
  key_menu_qload: 67,
  key_menu_quit: 68,
  key_menu_gamma: 87,
  key_spy: 88,
  key_menu_incscreen: 13,
  key_menu_decscreen: 12,
  key_menu_screenshot: 0,
  key_map_toggle: 15,
  key_map_north: 72,
  key_map_south: 80,
  key_map_east: 77,
  key_map_west: 75,
  key_map_zoomin: 13,
  key_map_zoomout: 12,
  key_map_maxzoom: 11,
  key_map_follow: 33,
  key_map_grid: 34,
  key_map_mark: 50,
  key_map_clearmark: 46,
  key_weapon1: 2,
  key_weapon2: 3,
  key_weapon3: 4,
  key_weapon4: 5,
  key_weapon5: 6,
  key_weapon6: 7,
  key_weapon7: 8,
  key_weapon8: 9,
  key_prevweapon: 16, // Q
  key_nextweapon: 19, // R
  key_message_refresh: 28,
  key_demo_quit: 16,
  key_multi_msg: 20,
  key_alt_up: 17, // W
  key_alt_down: 31, // S
  key_alt_strafeleft: 0,
  key_alt_straferight: 0,
}

const serialize = (obj) =>
  Object.entries(obj)
    .map(([k, v]) => `${k.padEnd(30)}${v}`)
    .join("\n") + "\n"

/** Set `key value` in a Chocolate Doom config text, adding it if missing. */
export function setCfg(text, key, value) {
  const re = new RegExp(`^${key}\\s+.*$`, "m")
  const line = `${key.padEnd(30)}${value}`
  return re.test(text) ? text.replace(re, line) : `${text.trimEnd()}\n${line}\n`
}

export const defaultCfgText = () => serialize(DEFAULT_CFG)
export const extraCfgText = () => serialize(EXTRA_CFG)
