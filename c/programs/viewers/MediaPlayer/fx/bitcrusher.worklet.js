// "8-bit Mode": fewer bits, lower sample rate. Runs on the audio thread.
class BitCrusher extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "bits", defaultValue: 6, minValue: 1, maxValue: 16 },
      { name: "hold", defaultValue: 6, minValue: 1, maxValue: 64 }, // keep every Nth sample
    ]
  }

  constructor() {
    super()
    this.held = []
    this.count = 0
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0]
    const output = outputs[0]
    if (!input.length) return true
    const bits = parameters.bits[0]
    const hold = Math.max(1, Math.round(parameters.hold[0]))
    const step = 2 / 2 ** bits
    for (let ch = 0; ch < output.length; ch++) {
      const inp = input[ch] ?? input[0]
      const out = output[ch]
      let held = this.held[ch] ?? 0
      let count = this.count
      for (let i = 0; i < out.length; i++) {
        if (count % hold === 0) held = step * Math.round(inp[i] / step)
        count++
        out[i] = held
      }
      this.held[ch] = held
      if (ch === output.length - 1) this.count = count
    }
    return true
  }
}

registerProcessor("w93-bitcrusher", BitCrusher)
