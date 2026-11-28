/* eslint-disable max-depth */
/* eslint-disable complexity */
import { MIDIEvents } from "../../../../../42/formats/midi/MIDIFile.js"
import "./helpers.js"

/**
 * The MIDIFilePlayer is the engine that parses MIDI file data, and fires
 * appropriate methods on a MIDI softsynth (noteOn, noteOff, etc.) or forwards
 * MIDI messages to Web MIDI devices.
 *
 * A lot of complexity was introduced in the MIDIFilePlayer in an effort to
 * play nicely with hardware MIDI devices. Behaviors that are deterministic
 * in a softsynth can be nondeterministic on a hardware device, such as
 * skipping silence at the beginning of a MIDI file, or seeking through the
 * file. Non-note events must be replayed in these cases, and throttled for
 * hardware devices, especially in the case of sysex commands that might make
 * the hardware busy for 0.5 seconds, such as a GM reset command sent to a
 * Roland SC-55. The time allowed for these events is a best-guess - so your
 * mileage may vary.
 */

const BUFFER_AHEAD = 33
const DELAY_MS_PER_CC_EVENT = 2
// const DELAY_MS_PER_SYSEX_EVENT = 15;
const DELAY_MS_PER_SYSEX_BYTE = 0.5
const DELAY_MS_PER_XG_SYSTEM_EVENT = 500

const CC_SUSTAIN_PEDAL = 64
const CC_ALL_SOUND_OFF = 120
const CC_RESET_ALL_CONTROLLERS = 121
const CC_ALL_NOTES_OFF = 123
const SYSEX_GM_RESET = [0x7e, 0x7f, 0x09, 0x01, 0xf7]

// Live-testable controllers -- unlike CC72 (Release Time, tried and
// removed: FluidLite/SF2.01's default-modulator table doesn't wire it to
// anything, and Ableton didn't react to it either) these are all part of
// the SF2.01 spec's actual default modulator set (section 8.4) or basic
// channel-voice messages every synth/DAW is expected to honor. Volume
// (CC7) and Aftertouch were also tried and removed: Volume just overwrote
// a file's own per-channel balance for no real benefit, and Aftertouch
// turned out to hit the exact same default modulator (Vibrato LFO Pitch
// Depth) as Mod Wheel -- redundant.
const CC_MODWHEEL = 1
const LIVE_CONTROLLER_DEFAULTS = {
  modwheel: 0,
  pitchbend: 8192, // 14-bit, 0-16383, 8192 = center/no bend
}
// Universal Realtime SysEx, Device Control > Master Volume (14-bit, LSB first).
// Broadcast device ID (0x7f) so it reaches the connected synth regardless of
// its own MIDI channel/device ID setting.
const sysexMasterVolume = (lsb, msb) => [0x7f, 0x7f, 0x04, 0x01, lsb, msb, 0xf7]
// Humanize's ceiling at full (1) intensity -- only ever applied to actual
// Note On events, never Off/CC/etc, so the effect stays contained.
const HUMANIZE_MAX_TIMING_MS = 40
const SEQUENCED_CONTROLLERS = new Set([6, 38, 96, 97, 98, 99, 100, 101])
// Same scale set as Nimoloop's scaleList (c/programs/audio/sequencers/
// Nimoloop/js/script.js), converted from note names to semitone offsets
// from the root (0 = root itself). Chromatic contains every semitone, so
// it's a no-op for quantization purposes -- matches Nimoloop's own default.
export const SCALES = {
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  Ionian: [0, 2, 4, 5, 7, 9, 11],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Phrygian: [0, 1, 3, 5, 7, 8, 10],
  Lydian: [0, 2, 4, 6, 7, 9, 11],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10],
  Aeolian: [0, 2, 3, 5, 7, 8, 10],
  Locrian: [0, 1, 3, 5, 6, 8, 10],
  "Major Blues": [0, 2, 3, 4, 7, 9],
  "Minor Blues": [0, 3, 5, 6, 7, 10],
  Diminish: [0, 2, 3, 6, 8, 9],
  "Combination Diminish": [0, 3, 4, 6, 7, 9, 10],
  "Major Pentatonic": [0, 2, 4, 7, 9],
  "Minor Pentatonic": [0, 3, 5, 7, 10],
  "Raga Bhairav": [0, 2, 4, 5, 7, 9, 10],
  "Raga Gamanasrama": [0, 2, 3, 5, 7, 8, 10],
  "Raga Todi": [0, 1, 3, 5, 7, 9, 10],
  "Spanish Scale": [0, 1, 3, 4, 5, 7, 8, 10],
  "Gypsy Scale": [0, 2, 3, 6, 7, 9, 10],
  "Arabian Scale": [0, 2, 3, 5, 7, 9, 10],
  "Egyptian Scale": [0, 2, 5, 7, 9, 10],
  "Hawaiian Scale": [0, 2, 4, 7, 9],
  "Bali Island Pelog": [0, 1, 2, 5, 7],
  "Japanese Miyakobushi": [0, 2, 4, 7, 9],
  "Ryukyu Scale": [0, 2, 4, 7, 9, 11],
  Wholetone: [0, 2, 4, 6, 8, 10],
  "minor 3rd Interval": [0, 3],
  "3rd Interval": [0, 4],
  "4th Interval": [0, 5],
  "5th Interval": [0, 7],
  "Octave Interval": [0],
}
const META_LABELS = {
  [MIDIEvents.EVENT_META_TEXT]: "Text",
  [MIDIEvents.EVENT_META_COPYRIGHT_NOTICE]: "Copyright",
  [MIDIEvents.EVENT_META_TRACK_NAME]: "Track",
  [MIDIEvents.EVENT_META_INSTRUMENT_NAME]: "Instrument",
  [MIDIEvents.EVENT_META_LYRICS]: "Lyrics",
  [MIDIEvents.EVENT_META_MARKER]: "Marker",
  [MIDIEvents.EVENT_META_CUE_POINT]: "Cue point",
}

export class MIDIFilePlayer {
  constructor(options = {}) {
    this.output = options.output || null // Web MIDI output device (has a .send() method)
    this.synth = options.synth || null // MIDI synth (has .noteOn(), .noteOff(), render()...)
    this.programChangeCb = options.programChangeCb
    this.speed = 1
    this.skipSilence = options.skipSilence || false // skip silence at beginning of file
    this.lastProcessPlayTimestamp = 0
    this.lastSendTimestamp = 0
    this.events = []
    this.transpose = 0
    this.paused = true
    this.useWebMIDI = false
    // libADLMIDI (OPL) has no exposed native polyphony control the way
    // FluidSynth does (_tp_set_polyphony) -- when true, processPlaySynth()
    // applies the same JS-level voice-stealing used for Web MIDI output
    // instead. Never true at the same time as useWebMIDI (set by
    // MIDIPlayer.js's synthengine switch, mutually exclusive engines).
    this.useOplPolyphonyLimit = false
    this.masterVolume = 1
    // Global (not per-channel) voice budget, mirroring FluidSynth's own
    // single synth-wide polyphony count. Shared between the Web MIDI and
    // OPL voice-stealing paths -- they're never active at once, so one
    // budget/tracking list is enough. Unlimited until explicitly set via
    // the Polyphony slider -- see stealVoiceIfNeeded()/stealSynthVoiceIfNeeded().
    this.polyphonyLimit = Infinity
    this.activeNotes = []
    // 0 = off (default). Subtle random timing/velocity variation on Note On
    // events, to counteract a sequenced file's perfectly mechanical feel --
    // see humanizeTimingOffset()/humanizeVelocity().
    this.humanizeAmount = 0
    // Quantizing is always on now -- there's no separate enable toggle any
    // more (removed: it was redundant with just picking Chromatic, which
    // matches every semitone and is therefore already a no-op). scaleRoot
    // is a MIDI pitch class (0-11, 0 = C) regardless of how it's labeled in
    // the UI. quantizedNoteMap remembers what a Note On actually played,
    // keyed by "channel:originalNote", so its matching Note Off always
    // targets the same (possibly shifted) pitch -- see
    // transformNoteOn()/transformNoteOff().
    this.scaleName = "Chromatic"
    this.scaleRoot = 9 // A, matching the UI's default
    // 0-100, chance per Note On that it plays a random wrong pitch instead
    // (see transformNoteOn()). 0 = off (default).
    this.drunkAmount = 0
    // 1 = notes last exactly as written. Below that, every note is released
    // early, in proportion to its own written length -- see
    // pairNoteEvents()/flushNoteCuts(). `pendingCuts` holds releases the
    // softsynth path still owes; `cutOffEvents` holds the file's own Note
    // Off events that must therefore be skipped when they come round.
    this.noteLength = 1
    this.pendingCuts = []
    this.cutOffEvents = new Set()
    // Live-testable MIDI controllers, sent on all 16 channels -- see
    // LIVE_CONTROLLER_DEFAULTS/setLiveController()/reapplyLiveControllers().
    this.liveControllers = { ...LIVE_CONTROLLER_DEFAULTS }
    this.sequencedModwheel = new Array(16)
    this.sequencedPitchbend = new Array(16)
    this.resetSequencedLiveControllers()
    this.quantizedNoteMap = new Map()
    this.sampleRate = options.sampleRate || 44_100

    this.channelsInUse = []
    this.channelMask = []
    this.channelProgramNums = []
    this.textInfo = []

    // globalThis.addEventListener?.("unload", () => this.stop())
    globalThis.addEventListener?.("pagehide", () => this.stop())
  }

  // Parsing all tracks and add their events in a single event queue
  load(midiFile, useTrackLoops = false) {
    this.stop()
    this.position = 0
    this.elapsedTime = 0
    const tracks = midiFile.tracks.map((_, i) => midiFile.getTrackEvents(i))
    if (useTrackLoops) {
      this.events = midiFile.getLoopedEvents(tracks, 2)
    } else {
      this.events = midiFile.getEvents()
    }
    // Freshly parsed events are untransposed -- reapply the current
    // transpose (sticks across track changes, like speed does).
    if (this.transpose !== 0) {
      for (const event of this.events) this.transposeEvent(event, this.transpose)
    }
    // Unlike transpose, live controllers aren't baked into `this.events` --
    // they're per-channel synth/device state, which a fresh track doesn't
    // inherit on its own. Resend whichever aren't at their default so they
    // stick across track changes the same way transpose does.
    this.pairNoteEvents()
    this.resetSequencedLiveControllers()
    this.reapplyLiveControllers()
    this.summarizeMidiEvents()
  }

  // Each Note On gets a direct reference to the Note Off that ends it, so
  // Note Length can know a note's written duration the moment it starts
  // rather than having to look ahead through the event list every time.
  // FIFO per channel+pitch, matching how overlapping same-pitch notes are
  // conventionally paired. Done once per load: the link is by object
  // reference, so a later transpose (which rewrites param1) can't break it.
  pairNoteEvents() {
    const open = new Map()
    for (const event of this.events) {
      const isOn =
        event.subtype === MIDIEvents.EVENT_MIDI_NOTE_ON && event.param2 > 0
      const isOff =
        event.subtype === MIDIEvents.EVENT_MIDI_NOTE_OFF ||
        (event.subtype === MIDIEvents.EVENT_MIDI_NOTE_ON && event.param2 === 0)
      if (!isOn && !isOff) continue
      const key = (event.channel << 8) | event.param1
      if (isOn) {
        event.noteOffEvent = null
        let stack = open.get(key)
        if (!stack) open.set(key, (stack = []))
        stack.push(event)
      } else {
        const onEvent = open.get(key)?.shift()
        if (onEvent) onEvent.noteOffEvent = event
      }
    }
  }

  setNoteLength(value) {
    this.noteLength = value
    // Back to full length: drop the releases we hadn't sent yet, so held
    // notes recover immediately. Safe because the softsynth path only marks
    // a file Note Off as skippable once the early release has actually gone
    // out -- anything still pending here will get its real Note Off.
    if (value >= 1) this.pendingCuts.length = 0
  }

  // Releases whatever the softsynth path owes by `now` (in playTime ms).
  // Called once per 64-sample batch, so ~0.7ms resolution at 44.1kHz.
  flushNoteCuts(now, synth) {
    for (let i = this.pendingCuts.length - 1; i >= 0; i--) {
      const cut = this.pendingCuts[i]
      if (cut.at > now) continue
      this.pendingCuts.splice(i, 1)
      const note = this.transformNoteOff(cut.channel, cut.note)
      synth.noteOff(cut.channel, note)
      if (this.useOplPolyphonyLimit) this.forgetActiveNote(cut.channel, note)
      this.cutOffEvents.add(cut.offEvent)
    }
  }

  scheduleNoteCut(event) {
    if (this.noteLength >= 1 || !event.noteOffEvent) return
    const held = (event.noteOffEvent.playTime - event.playTime) * this.noteLength
    if (held <= 0) return
    this.pendingCuts.push({
      at: event.playTime + held,
      channel: event.channel,
      note: event.param1,
      offEvent: event.noteOffEvent,
    })
  }

  // Channel 9 (10 in 1-indexed MIDI) is drums: the note number selects
  // which drum sound plays, not a pitch, so it's excluded from transpose.
  transposeEvent(event, delta) {
    if (event.channel === 9) return
    if (
      event.subtype === MIDIEvents.EVENT_MIDI_NOTE_ON ||
      event.subtype === MIDIEvents.EVENT_MIDI_NOTE_OFF ||
      event.subtype === MIDIEvents.EVENT_MIDI_NOTE_AFTERTOUCH
    ) {
      event.param1 = Math.min(127, Math.max(0, event.param1 + delta))
    }
  }

  getTranspose() {
    return this.transpose
  }

  // Shifts only the delta from the previous transpose value, so notes that
  // already played aren't retroactively affected -- matches how a live key
  // change on real hardware behaves.
  setTranspose(semitones) {
    const delta = semitones - this.transpose
    this.transpose = semitones
    if (delta !== 0) {
      for (const event of this.events) this.transposeEvent(event, delta)
      // Any note already sounding at the OLD pitch loses its matching
      // note-off event -- that event just got retuned to the NEW pitch
      // along with everything else, so it'll never come back around to
      // release the note that's actually ringing. Release everything now
      // rather than leave it stuck.
      this.allNotesOff()
    }
  }

  allNotesOff() {
    for (let ch = 0; ch < 16; ch++) {
      if (this.useWebMIDI) {
        this.send([
          (MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch,
          CC_ALL_NOTES_OFF,
          0,
        ])
      } else {
        this.synth.panicChannel(ch)
      }
    }
  }

  // Matches upstream (chip-player-js) exactly: no skip-silence for Web
  // MIDI at all. The accelerated-replay version this used to have here
  // (throttled resend of every pre-first-note CC/sysex event, then
  // shifting lastProcessPlayTimestamp to make the first note play
  // instantly) has no upstream equivalent -- it's specific to this fork --
  // and its shift math assumes the real time spent sending that replay
  // batch (firstNoteDelay) is always less than the first note's own
  // position in the track (firstNote.playTime). For a file with
  // substantial GM/XG init sysex before the first note -- exactly what
  // real hardware like a Roland SC-88 expects -- that assumption breaks:
  // firstNoteDelay can exceed firstNote.playTime, which pushes
  // lastProcessPlayTimestamp into the future instead of the past. The next
  // processPlay() then sees a negative deltaTime, elapsedTime stalls, and
  // nothing plays until real wall-clock time catches up -- which can take
  // minutes for a busy intro -- at which point the whole backlog fires at
  // once. Simply not doing this for Web MIDI, like upstream, avoids the
  // failure mode entirely rather than trying to fix its arithmetic.
  doSkipSilence() {
    if (this.useWebMIDI) return

    const firstNote = this.events.find(
      (e) => e.subtype === MIDIEvents.EVENT_MIDI_NOTE_ON,
    )
    if (firstNote && firstNote.playTime > 50) {
      this.setPosition(firstNote.playTime - 50)
    }
  }

  play(endCallback) {
    if (this.position === 0) {
      this.endCallback = endCallback
      this.reset()

      this.lastProcessPlayTimestamp = performance.now()
      if (this.skipSilence) {
        this.doSkipSilence()
      }

      this.resume()
      return 1
    }
    return 0
  }

  processPlaySynth(buffer, bufferSize) {
    this.lastProcessPlayTimestamp = performance.now()
    const bufferStart = buffer
    let bytesWritten = 0
    let batchSize = 64
    let event = null
    const { synth } = this
    const msPerBatch = (this.speed * 1000 * (batchSize / this.sampleRate)) / 2

    for (
      let samplesRemaining = bufferSize * 2;
      samplesRemaining > 0;
      samplesRemaining -= batchSize
    ) {
      if (batchSize > samplesRemaining) batchSize = samplesRemaining

      if (!this.paused) {
        let pos = this.position
        for (
          this.elapsedTime += msPerBatch;
          this.events[pos] && this.elapsedTime >= this.events[pos].playTime;
          pos++
        ) {
          event = this.events[pos]
          switch (event.subtype) {
            case MIDIEvents.EVENT_MIDI_NOTE_ON:
              if (!this.channelMask[event.channel]) break
              if (event.param2 === 0) {
                // velocity
                if (this.cutOffEvents.delete(event)) break
                const offNote = this.transformNoteOff(
                  event.channel,
                  event.param1,
                )
                synth.noteOff(event.channel, offNote)
                if (this.useOplPolyphonyLimit) {
                  this.forgetActiveNote(event.channel, offNote)
                }
              } else {
                const onNote = this.transformNoteOn(event.channel, event.param1)
                if (this.useOplPolyphonyLimit) {
                  this.stealSynthVoiceIfNeeded(event.channel, onNote)
                }
                // No per-event timestamp to offset here (unlike the Web
                // MIDI path), so only velocity is humanized for the direct
                // softsynth path, not timing.
                synth.noteOn(
                  event.channel,
                  onNote,
                  this.humanizeVelocity(event.param2),
                )
                this.scheduleNoteCut(event)
              }
              break
            case MIDIEvents.EVENT_MIDI_NOTE_OFF: {
              if (this.cutOffEvents.delete(event)) break
              const note = this.transformNoteOff(event.channel, event.param1)
              synth.noteOff(event.channel, note)
              if (this.useOplPolyphonyLimit) {
                this.forgetActiveNote(event.channel, note)
              }
              break
            }
            case MIDIEvents.EVENT_MIDI_PROGRAM_CHANGE:
              this.handleProgramChange(event.channel, event.param1)
              synth.programChange(event.channel, event.param1)
              break
            case MIDIEvents.EVENT_MIDI_PITCH_BEND:
              this.sequencedPitchbend[event.channel] =
                (event.param2 << 7) + event.param1
              synth.pitchBend(
                event.channel,
                this.biasedLiveValue("pitchbend", event.channel),
              )
              break
            case MIDIEvents.EVENT_MIDI_CONTROLLER:
              if (event.param1 === CC_MODWHEEL) {
                this.sequencedModwheel[event.channel] = event.param2
                synth.controlChange(
                  event.channel,
                  CC_MODWHEEL,
                  this.biasedLiveValue("modwheel", event.channel),
                )
              } else {
                synth.controlChange(event.channel, event.param1, event.param2)
                if (event.param1 === CC_RESET_ALL_CONTROLLERS) {
                  this.restoreLiveControllersOn(event.channel)
                }
              }
              break
            // case MIDIEvents.EVENT_MIDI_CHANNEL_AFTERTOUCH:
            //   synth.channelAftertouch(event.channel, event.param1);
            //   break;
            // case MIDIEvents.EVENT_MIDI_NOTE_AFTERTOUCH:
            //   synth.noteAftertouch(event.channel, event.param1, event.param2);
            //   break;
            default:
              break
          }
        }
        this.position = pos
        if (this.pendingCuts.length > 0) {
          this.flushNoteCuts(this.elapsedTime, synth)
        }
      }

      // Render the block of audio samples in float format
      synth.render(buffer, batchSize)
      buffer += batchSize * 4 // sizeof(float)
      bytesWritten += batchSize
    }

    if (this.position >= this.events.length) {
      // Last MIDI event has been processed.
      // Continue synthesis until silence is detected.
      // This allows voices with a long release tail to complete.
      // Fast method: when entire buffer is below threshold, consider it silence.
      let synthStillActive = 0
      const threshold = 0.001
      for (let i = 0; i < bufferSize; i += 8) {
        if (synth.getValue(bufferStart + i, "float") > threshold) {
          // Check left channel only
          synthStillActive = 1 // Exit early
          break
        }
      }
      if (synthStillActive === 0) {
        this.position = 0
        this.paused = true
        return 0
      }
    }

    return bytesWritten
  }

  processPlay() {
    const now = performance.now()
    const deltaTime = (now - this.lastProcessPlayTimestamp) * this.speed
    this.lastProcessPlayTimestamp = now

    if (this.paused) return

    let throttleDelayMs = 0
    let delay = 0
    let message = null

    this.elapsedTime += deltaTime
    let event = this.events[this.position]
    while (
      this.events[this.position] &&
      event.playTime < this.elapsedTime + BUFFER_AHEAD
    ) {
      message = null
      delay = 0
      if (
        event.type === MIDIEvents.EVENT_SYSEX ||
        event.type === MIDIEvents.EVENT_DIVSYSEX
      ) {
        // Spread out scheduling of sysex messages. Example: Predator (XG).mid
        message = [event.type, ...event.data]
        delay =
          event.data && event.data[3] === 0 && event.data[4] === 0
            ? 50
            : event.data.length / 2
      } else {
        switch (event.subtype) {
          case MIDIEvents.EVENT_MIDI_PROGRAM_CHANGE:
            this.handleProgramChange(event.channel, event.param1)
            message = [(event.subtype << 4) + event.channel, event.param1]
            break
          case MIDIEvents.EVENT_MIDI_CHANNEL_AFTERTOUCH:
            message = [(event.subtype << 4) + event.channel, event.param1]
            break
          case MIDIEvents.EVENT_MIDI_CONTROLLER: {
            if (!this.channelMask[event.channel]) break
            let value = event.param2 || 0x00
            if (event.param1 === CC_MODWHEEL) {
              this.sequencedModwheel[event.channel] = value
              value = this.biasedLiveValue("modwheel", event.channel)
            }
            message = [
              (event.subtype << 4) + event.channel,
              event.param1,
              value,
            ]
            break
          }
          case MIDIEvents.EVENT_MIDI_PITCH_BEND: {
            if (!this.channelMask[event.channel]) break
            this.sequencedPitchbend[event.channel] =
              ((event.param2 || 0) << 7) + (event.param1 || 0)
            const bend = this.biasedLiveValue("pitchbend", event.channel)
            message = [
              (event.subtype << 4) + event.channel,
              bend & 0x7f,
              (bend >> 7) & 0x7f,
            ]
            break
          }
          case MIDIEvents.EVENT_MIDI_NOTE_OFF:
          case MIDIEvents.EVENT_MIDI_NOTE_ON:
          case MIDIEvents.EVENT_MIDI_NOTE_AFTERTOUCH:
            if (!this.channelMask[event.channel]) break
            if (this.cutOffEvents.delete(event)) break
            message = [
              (event.subtype << 4) + event.channel,
              event.param1,
              event.param2 || 0x00,
            ]
            break
          default:
        }
      }
      if (message) {
        const scaledPlayTime =
          (event.playTime - this.elapsedTime) / this.speed +
          this.lastProcessPlayTimestamp
        let timestamp = scaledPlayTime + throttleDelayMs
        const isNoteOn =
          event.subtype === MIDIEvents.EVENT_MIDI_NOTE_ON && event.param2 > 0
        const isNoteOff =
          event.subtype === MIDIEvents.EVENT_MIDI_NOTE_OFF ||
          (event.subtype === MIDIEvents.EVENT_MIDI_NOTE_ON &&
            event.param2 === 0)
        // Transform (Drunk, then Scale Quantize) the actual note byte
        // first, before anything downstream (voice-stealing tracking, the
        // sent message itself) uses it -- a Note Off must always target
        // whatever pitch its Note On actually played, never the original,
        // or the transformed note is left stuck ringing.
        if (isNoteOn) {
          message[1] = this.transformNoteOn(event.channel, message[1])
        } else if (isNoteOff) {
          message[1] = this.transformNoteOff(event.channel, message[1])
        }
        if (isNoteOn && this.humanizeAmount > 0) {
          timestamp += this.humanizeTimingOffset()
          message[2] = this.humanizeVelocity(message[2])
        }
        if (this.useWebMIDI) {
          if (isNoteOn) {
            this.stealVoiceIfNeeded(event.channel, message[1], timestamp)
          } else if (isNoteOff) {
            this.forgetActiveNote(event.channel, message[1])
          }
        }
        this.send(message, timestamp)
        // Note Length, Web MIDI side: the early release is just another
        // scheduled message, so it goes out now with its own future
        // timestamp -- no pending list to drain, unlike the softsynth path.
        if (isNoteOn && this.noteLength < 1 && event.noteOffEvent) {
          const held =
            (event.noteOffEvent.playTime - event.playTime) * this.noteLength
          if (held > 0) {
            this.send(
              [
                (MIDIEvents.EVENT_MIDI_NOTE_OFF << 4) + event.channel,
                message[1],
                0,
              ],
              timestamp + held / this.speed,
            )
            this.cutOffEvents.add(event.noteOffEvent)
            if (this.useWebMIDI) this.forgetActiveNote(event.channel, message[1])
          }
        }
        if (
          event.subtype === MIDIEvents.EVENT_MIDI_CONTROLLER &&
          event.param1 === CC_RESET_ALL_CONTROLLERS
        ) {
          this.restoreLiveControllersOn(event.channel, timestamp)
        }
        throttleDelayMs += delay
        this.lastSendTimestamp = scaledPlayTime
      }
      this.position++
      event = this.events[this.position]
    }

    if (this.position >= this.events.length) {
      setTimeout(this.endCallback, BUFFER_AHEAD + 100)
      this.position = 0
      this.paused = true
    }
  }

  handleProgramChange(channel, program) {
    this.channelProgramNums[channel] = program
    this.programChangeCb()
  }

  togglePause() {
    if (this.paused) {
      this.resume()
    } else {
      this.paused = true
      this.panic()
    }
    return this.paused
  }

  resume() {
    this.paused = false
    this.resetSequencedLiveControllers()
    this.reapplyLiveControllers()
  }

  stop() {
    this.paused = true
    this.panic()
  }

  send(message, timestamp) {
    try {
      this.output.send(message, timestamp)
    } catch (err) {
      console.warn(err)
      console.warn(message)
    }
  }

  // Emulates FluidSynth's own voice-stealing: once `polyphonyLimit` notes
  // are already ringing, cut the oldest one to make room for the new one,
  // rather than just letting the device itself decide (or silently drop the
  // note) once its own hardware polyphony is exceeded. FIFO across all
  // channels, not per-channel, matching FluidSynth's single synth-wide
  // voice budget.
  stealVoiceIfNeeded(channel, note, timestamp) {
    if (!Number.isFinite(this.polyphonyLimit)) return
    if (this.activeNotes.length >= this.polyphonyLimit) {
      const oldest = this.activeNotes.shift()
      this.send(
        [(MIDIEvents.EVENT_MIDI_NOTE_OFF << 4) + oldest.channel, oldest.note, 0],
        timestamp,
      )
    }
    this.activeNotes.push({ channel, note })
  }

  // Same idea as stealVoiceIfNeeded(), for the direct-softsynth path
  // (OPL/libADLMIDI) instead of Web MIDI's byte-message send().
  stealSynthVoiceIfNeeded(channel, note) {
    if (!Number.isFinite(this.polyphonyLimit)) return
    if (this.activeNotes.length >= this.polyphonyLimit) {
      const oldest = this.activeNotes.shift()
      this.synth.noteOff(oldest.channel, oldest.note)
    }
    this.activeNotes.push({ channel, note })
  }

  forgetActiveNote(channel, note) {
    const i = this.activeNotes.findIndex(
      (n) => n.channel === channel && n.note === note,
    )
    if (i !== -1) this.activeNotes.splice(i, 1)
  }

  setPolyphonyLimit(value) {
    this.polyphonyLimit = value
  }

  setUseOplPolyphonyLimit(value) {
    this.useOplPolyphonyLimit = value
  }

  setHumanize(value) {
    this.humanizeAmount = value
  }

  // Random offset (ms, can be negative) to nudge a Note On's schedule time
  // off the grid. Only meaningful for the Web MIDI path (processPlay()) --
  // processPlaySynth() has no per-event timestamp to offset.
  humanizeTimingOffset() {
    return (Math.random() * 2 - 1) * HUMANIZE_MAX_TIMING_MS * this.humanizeAmount
  }

  // Blends a Note On's velocity toward a fully independent random one, by
  // `humanizeAmount` -- 0 leaves it untouched, 1 replaces it outright (a
  // fixed +/- jitter around the original stayed too subtle to hear whenever
  // a file's velocities were already clustered close together). Used on
  // both the Web MIDI and softsynth paths.
  humanizeVelocity(velocity) {
    if (this.humanizeAmount <= 0) return velocity
    const randomVelocity = 1 + Math.floor(Math.random() * 127)
    const result = Math.round(
      velocity + (randomVelocity - velocity) * this.humanizeAmount,
    )
    return Math.max(1, Math.min(127, result))
  }

  setScaleName(value) {
    this.scaleName = value
  }

  setScaleRoot(value) {
    this.scaleRoot = value
  }

  // Shifts `note` to the nearest tone in the current scale, searching the
  // scale's tones in the note's own octave and both neighbors so it always
  // finds the true nearest one across an octave boundary (e.g. a note just
  // above the highest in-scale tone snaps up to next octave's root, not
  // down across the whole scale). Chromatic contains every semitone, so
  // nothing ever needs shifting for it.
  quantizeToScale(note) {
    const offsets = SCALES[this.scaleName] ?? SCALES.Chromatic
    if (offsets.length >= 12) return note
    const pitchClass = (((note - this.scaleRoot) % 12) + 12) % 12
    let bestShift = 0
    let bestDist = Infinity
    for (const offset of offsets) {
      for (const candidate of [offset, offset - 12, offset + 12]) {
        const shift = candidate - pitchClass
        const dist = Math.abs(shift)
        if (dist < bestDist) {
          bestDist = dist
          bestShift = shift
        }
      }
    }
    return Math.max(0, Math.min(127, note + bestShift))
  }

  setDrunk(value) {
    this.drunkAmount = value
  }

  // Live-testable MIDI controllers (Mod Wheel, Volume, Pan, Expression,
  // Reverb/Chorus Send, Aftertouch, Pitch Bend) -- unlike humanize/drunk
  // these aren't JS-side note transforms, they're real MIDI messages both
  // FluidSynth (SF2.01's actual default modulator table, section 8.4 --
  // verified in FluidLite's own source) and real hardware/DAWs understand
  // natively. `id` matches LIVE_CONTROLLER_DEFAULTS' keys. Sent immediately
  // on all 16 channels; for CC-based ones, only affects notes started (or,
  // depending on the receiving synth, still sustaining) after this call --
  // same as touching a real MIDI controller.
  setLiveController(id, value) {
    this.liveControllers[id] = value
    this.sendLiveController(id)
  }

  // The slider is an offset on top of whatever the file's own sequence last
  // set on that channel, not a replacement for it: a file that automates
  // CC1 (most karaoke/commercial .kar and .mid do, often right after a
  // Reset All Controllers at t=0) keeps its own expression curve, and the
  // slider shifts the whole curve instead of being wiped by it.
  biasedLiveValue(id, channel) {
    if (id === "modwheel") {
      return Math.max(
        0,
        Math.min(
          127,
          this.sequencedModwheel[channel] + this.liveControllers.modwheel,
        ),
      )
    }
    return Math.max(
      0,
      Math.min(
        16_383,
        this.sequencedPitchbend[channel] +
          this.liveControllers.pitchbend -
          LIVE_CONTROLLER_DEFAULTS.pitchbend,
      ),
    )
  }

  resetSequencedLiveControllers(channel) {
    const from = channel ?? 0
    const to = channel ?? 15
    for (let ch = from; ch <= to; ch++) {
      this.sequencedModwheel[ch] = LIVE_CONTROLLER_DEFAULTS.modwheel
      this.sequencedPitchbend[ch] = LIVE_CONTROLLER_DEFAULTS.pitchbend
    }
  }

  sendLiveController(id, timestamp) {
    switch (id) {
      case "modwheel":
        for (let ch = 0; ch < 16; ch++) {
          this.sendControlChangeOn(
            ch,
            CC_MODWHEEL,
            this.biasedLiveValue(id, ch),
            timestamp,
          )
        }
        break
      case "pitchbend":
        for (let ch = 0; ch < 16; ch++) {
          this.sendPitchBendOn(ch, this.biasedLiveValue(id, ch), timestamp)
        }
        break
      default:
        console.warn('MIDIFilePlayer has no live controller "%s".', id)
    }
  }

  // A fresh track's channels don't inherit these on their own (unlike
  // transpose, they're not baked into `this.events`) -- resend whichever
  // aren't at their default so they stick across track changes.
  reapplyLiveControllers() {
    for (const [id, value] of Object.entries(this.liveControllers)) {
      if (value !== LIVE_CONTROLLER_DEFAULTS[id]) this.sendLiveController(id)
    }
  }

  // A Reset All Controllers in the file (or our own panic()/reset()) puts
  // the device's CC1/bend back to default, which silently cancels the
  // slider mid-track -- the measured cause of "Mod Wheel doesn't stick",
  // since karaoke files send CC121 + CC1=0 on every channel at t=0.
  restoreLiveControllersOn(channel, timestamp) {
    this.resetSequencedLiveControllers(channel)
    for (const [id, value] of Object.entries(this.liveControllers)) {
      if (value === LIVE_CONTROLLER_DEFAULTS[id]) continue
      if (id === "modwheel") {
        this.sendControlChangeOn(channel, CC_MODWHEEL, value, timestamp)
      } else {
        this.sendPitchBendOn(channel, value, timestamp)
      }
    }
  }

  sendControlChangeOn(channel, cc, value, timestamp) {
    if (this.useWebMIDI) {
      this.send(
        [(MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + channel, cc, value],
        timestamp,
      )
    } else {
      this.synth.controlChange(channel, cc, value)
    }
  }

  sendControlChangeAll(cc, value, timestamp) {
    for (let ch = 0; ch < 16; ch++) {
      this.sendControlChangeOn(ch, cc, value, timestamp)
    }
  }

  // Pitch Bend is 14-bit (0-16383, 8192 = center), wire format [status,
  // LSB, MSB] -- see the EVENT_MIDI_PITCH_BEND case in processPlay() for
  // the matching decode direction.
  sendPitchBendOn(channel, value, timestamp) {
    if (this.useWebMIDI) {
      this.send(
        [
          (MIDIEvents.EVENT_MIDI_PITCH_BEND << 4) + channel,
          value & 0x7f,
          (value >> 7) & 0x7f,
        ],
        timestamp,
      )
    } else {
      this.synth.pitchBend(channel, value)
    }
  }

  sendPitchBendAll(value, timestamp) {
    for (let ch = 0; ch < 16; ch++) {
      this.sendPitchBendOn(ch, value, timestamp)
    }
  }

  // A Note Off must always target whatever pitch its Note On actually
  // played -- transformNoteOn()/transformNoteOff() remember that mapping
  // (keyed by channel+original note, since the same note number can ring on
  // multiple channels at once), so Drunk/Scale Quantize can shift on and
  // off in step even if their settings change mid-note, and so turning them
  // off mid-note doesn't strand a note (transformNoteOff() still finds and
  // releases it correctly).
  //
  // Drunk applies first, then Scale Quantize -- so with both on, a "wrong"
  // drunk note still gets snapped into the chosen scale rather than landing
  // fully dissonant. Neither applies to GM channel 10 (0-indexed 9),
  // always percussion regardless of which kit is loaded on it: note
  // numbers there select a specific drum/percussion sound, not a pitch, so
  // shifting them (to fit a scale, or at random) just plays the wrong drum
  // or nothing at all (most GM kits only define sounds for a narrow note
  // range).
  transformNoteOn(channel, note) {
    if (channel === 9) return note
    let result = note
    if (this.drunkAmount > 0 && Math.random() * 100 < this.drunkAmount) {
      result += Math.floor(Math.random() * 25) - 12 // -12..+12 inclusive
    }
    result = this.quantizeToScale(result)
    result = Math.max(0, Math.min(127, result))
    if (result !== note) {
      this.quantizedNoteMap.set(`${channel}:${note}`, result)
    }
    return result
  }

  transformNoteOff(channel, note) {
    const key = `${channel}:${note}`
    const mapped = this.quantizedNoteMap.get(key)
    if (mapped == null) return note
    this.quantizedNoteMap.delete(key)
    return mapped
  }

  // TODO: fix confusion between reset and panic
  //
  // No timestamp parameter any more (was accepted but only ever used for
  // the WebMIDI sends below): every one of this method's 3 external
  // callers passed `lastSendTimestamp + 10`, stale as soon as the file had
  // been paused for a moment, silently dropping every cleanup message that
  // deadline covered. Panic has no legitimate reason to wait; it always
  // sends now.
  panic() {
    this.activeNotes = []
    this.quantizedNoteMap.clear()
    this.pendingCuts.length = 0
    this.cutOffEvents.clear()
    if (this.useWebMIDI) {
      const sendCleanup = () => {
        for (let ch = 0; ch < 16; ch++) {
          this.send([(MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch, CC_SUSTAIN_PEDAL, 0])
          this.send([(MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch, CC_ALL_SOUND_OFF, 0])
          this.send([
            (MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch,
            CC_RESET_ALL_CONTROLLERS,
            0,
          ])
        }
      }
      sendCleanup()
      // A note already handed to output.send() with a near-future
      // timestamp (from a processPlay() tick moments before this panic(),
      // up to BUFFER_AHEAD=33ms ahead) can't be recalled -- the Web MIDI
      // API has no cancel. It still sounds at its own scheduled time,
      // right after this cleanup already went out. A second, cheap CC
      // sweep (3 messages/channel, not the old 128-note brute-force one)
      // once that window has passed catches it.
      setTimeout(sendCleanup, 50)
    } else {
      // Release sustain pedal on all channels
      for (let ch = 0; ch < 16; ch++) {
        this.synth.controlChange(ch, CC_SUSTAIN_PEDAL, 0)
      }
      this.synth.panic()
    }
  }

  // Same reasoning as panic() above -- no timestamp parameter, always
  // sends immediately.
  reset() {
    if (this.useWebMIDI) {
      this.send([MIDIEvents.EVENT_SYSEX, ...SYSEX_GM_RESET])
      for (let ch = 0; ch < 16; ch++) {
        this.send([(MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch, CC_SUSTAIN_PEDAL, 0])
        this.send([(MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch, CC_ALL_SOUND_OFF, 0])
        this.send([
          (MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch,
          CC_RESET_ALL_CONTROLLERS,
          0,
        ])
      }
    } else {
      this.synth.reset()
    }
    this.resetSequencedLiveControllers()
    this.reapplyLiveControllers()
  }

  // --- Chip Player JS support ---
  getDuration() {
    if (this.events && this.events.length > 0) {
      return this.events[this.events.length - 1].playTime
    }
    return 0
  }

  getPosition() {
    return this.elapsedTime
  }

  setOutput(output) {
    this.panic()
    this.output = output
    // Trigger replay of all program change events
    this.setPosition(this.getPosition() - 10)
    this.sendMasterVolume()
  }

  // A Universal SysEx doesn't compete with the song's own per-channel CC7
  // (volume) automation the way writing CC7 directly would, and applies
  // instantly rather than waiting on the next scheduled event.
  setMasterVolume(value) {
    this.masterVolume = Math.max(0, Math.min(1, value))
    this.sendMasterVolume()
  }

  sendMasterVolume() {
    if (!this.useWebMIDI) return
    const level = Math.round(this.masterVolume * 0x3fff)
    this.send([
      MIDIEvents.EVENT_SYSEX,
      ...sysexMasterVolume(level & 0x7f, level >> 7),
    ])
  }

  getSpeed() {
    return this.speed
  }
  setSpeed(speed) {
    this.speed = Math.max(0.1, Math.min(10, speed))
  }

  setPositionSynth(eventList) {
    const { synth } = this
    eventList.forEach((event) => {
      switch (event.subtype) {
        case MIDIEvents.EVENT_MIDI_PROGRAM_CHANGE:
          // handleProgramChange() is called in setPosition()
          synth.programChange(event.channel, event.param1)
          break
        // case MIDIEvents.EVENT_MIDI_CONTROLLER:
        default:
          synth.controlChange(event.channel, event.param1, event.param2)
          break
      }
    })
  }

  setPositionWebMidi(ms, eventList) {
    const wasPaused = this.paused
    this.paused = true

    let message
    eventList.forEach((event, i) => {
      if (event.subtype === MIDIEvents.EVENT_MIDI_PROGRAM_CHANGE) {
        // handleProgramChange() is called in setPosition()
        message = [(event.subtype << 4) + event.channel, event.param1]
      } else if (event.subtype === MIDIEvents.EVENT_MIDI_CONTROLLER) {
        message = [
          (event.subtype << 4) + event.channel,
          event.param1,
          event.param2,
        ]
      }
      this.send(
        message,
        this.lastSendTimestamp + 20 + i * DELAY_MS_PER_CC_EVENT,
      )
    })

    const numEvents = eventList.length
    const messageDelay = numEvents * DELAY_MS_PER_CC_EVENT
    if (!wasPaused) {
      // Bare `this.resume` loses its binding once called back -- resume()
      // is a real class method, whose body runs in strict mode regardless
      // of the caller, so an unbound call throws instead of silently
      // resuming on the wrong `this`.
      setTimeout(() => this.resume(), messageDelay)
    }
  }

  setPosition(ms) {
    if (ms < 0 || ms > this.getDuration()) return

    this.lastProcessPlayTimestamp = performance.now()
    this.panic()
    const eventMap = {}
    let eventList = []
    let pos = this.position

    if (ms < this.elapsedTime) {
      pos = 0
    }

    while (this.events[pos] && this.events[pos].playTime < ms) {
      const event = this.events[pos]
      if (event.subtype === MIDIEvents.EVENT_MIDI_PROGRAM_CHANGE) {
        this.handleProgramChange(event.channel, event.param1)
        eventMap[`${event.subtype}-${event.channel}`] = event
      } else if (event.subtype === MIDIEvents.EVENT_MIDI_CONTROLLER) {
        // These controllers (RPN, NRPN, Data Entry) must be sequenced in order
        if (SEQUENCED_CONTROLLERS.has(event.param1)) {
          // console.log('Sequenced event: ch %d -- %d - %d -- %d ms', event.channel, event.param1, event.param2, event.playTime);
          eventList.push(event)
        } else {
          // All others, we only care about the last event
          eventMap[`${event.subtype}-${event.channel}-${event.param1}`] = event
        }
      }
      pos++
    }

    eventList = Object.values(eventMap).concat(eventList)

    if (this.useWebMIDI) {
      this.setPositionWebMidi(ms, eventList)
    } else {
      this.setPositionSynth(eventList)
    }

    this.elapsedTime = ms
    this.position = pos
  }

  getChannelInUse(ch) {
    return Boolean(this.channelsInUse[ch])
  }

  getChannelProgramNum(ch) {
    return this.channelProgramNums[ch]
  }

  summarizeMidiEvents() {
    this.textInfo = []
    const { channelsInUse } = this
    const { channelProgramNums } = this
    const { channelMask } = this
    for (let i = 0; i < 16; i++) {
      channelsInUse[i] = 0
      channelProgramNums[i] = 0
      channelMask[i] = true
    }

    for (let j = 0; j < this.events.length; j++) {
      const event = this.events[j]
      switch (event.subtype) {
        case MIDIEvents.EVENT_MIDI_NOTE_ON:
          channelsInUse[event.channel] = 1
          break
        case MIDIEvents.EVENT_MIDI_PROGRAM_CHANGE:
          if (!channelProgramNums[event.channel]) {
            this.handleProgramChange(event.channel, event.param1)
          }
          break
        // case MIDIEvents.EVENT_META_INSTRUMENT_NAME:
        case MIDIEvents.EVENT_META_TEXT:
        case MIDIEvents.EVENT_META_COPYRIGHT_NOTICE:
        case MIDIEvents.EVENT_META_TRACK_NAME:
        case MIDIEvents.EVENT_META_LYRICS:
        case MIDIEvents.EVENT_META_MARKER:
        case MIDIEvents.EVENT_META_CUE_POINT: {
          const text = event.data
            .map((c) => String.fromCharCode(c))
            .join("")
            .trim()
          if (text && !text.match(/nstd/i)) {
            this.textInfo.push(`${META_LABELS[event.subtype]}: ${text}`)
          }
          break
        }
        default:
          break
      }
    }
  }

  setChannelMute(ch, isMuted) {
    this.channelMask[ch] = !isMuted
    if (isMuted) {
      if (this.useWebMIDI) {
        // No timestamp -- sent immediately. The previous `lastSendTimestamp
        // + 10` here looked like "very soon" but wasn't: lastSendTimestamp
        // only advances while a track is actively playing, so after any
        // pause it's stale. Mute/unmute has no legitimate reason to wait
        // for a scheduled deadline at all; it should always take effect
        // the instant it's clicked.
        const sendCleanup = () => {
          this.send([(MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch, CC_SUSTAIN_PEDAL, 0])
          this.send([(MIDIEvents.EVENT_MIDI_CONTROLLER << 4) + ch, CC_ALL_SOUND_OFF, 0])
        }
        sendCleanup()
        // Same reasoning as panic()'s own second sweep: a note already
        // handed to output.send() with a near-future timestamp can't be
        // recalled, so it still sounds right after this mute takes effect.
        setTimeout(sendCleanup, 50)
      } else {
        // synth.panicChannel() is a synchronous native (WASM) call -- it's
        // only meaningful for the local softsynth. Calling it unconditionally
        // (as upstream's own "TODO separate synth from webMidi" flagged)
        // meant every mute during Web MIDI playback did a pointless
        // synchronous WASM call on the audio thread, right when a CC message
        // also needed to go out -- a plausible source of the brief glitch on
        // mute/unmute.
        this.synth.panicChannel(ch)
      }
    }
  }

  setUseWebMIDI(useWebMIDI) {
    this.useWebMIDI = useWebMIDI
    // Trigger replay of all program change events
    this.setPosition(this.getPosition() - 10)
    this.sendMasterVolume()
  }
}
