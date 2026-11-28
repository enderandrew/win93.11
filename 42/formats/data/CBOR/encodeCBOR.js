/* eslint-disable complexity */

// @src https://github.com/paroga/cbor-js
//! Copyright (c) 2018 Patrick Gansterer <paroga@paroga.com>. MIT License.

const POW_2_32 = 4_294_967_296
const POW_2_53 = 9_007_199_254_740_992

const BUF_NEG_ZERO = [0xf9, 0x80, 0x00]

const textEncoder = new TextEncoder()

export function encodeCBOR(value) {
  let data = new ArrayBuffer(256)
  let dataView = new DataView(data)
  let lastLength
  let offset = 0

  function prepareWrite(length) {
    let newByteLength = data.byteLength
    const requiredLength = offset + length
    // (doubling with "<<= 1" overflowed past 1 GB and looped forever)
    while (newByteLength < requiredLength) newByteLength *= 2

    if (newByteLength !== data.byteLength) {
      const old = data
      data = new ArrayBuffer(newByteLength)
      dataView = new DataView(data)
      new Uint8Array(data).set(new Uint8Array(old, 0, offset))
    }

    lastLength = length
    return dataView
  }

  function commitWrite() {
    offset += lastLength
  }

  function writeFloat64(value) {
    prepareWrite(8).setFloat64(offset, value)
    commitWrite()
  }

  function writeUint8(value) {
    prepareWrite(1).setUint8(offset, value)
    commitWrite()
  }

  function writeUint16(value) {
    prepareWrite(2).setUint16(offset, value)
    commitWrite()
  }

  function writeUint32(value) {
    prepareWrite(4).setUint32(offset, value)
    commitWrite()
  }

  function writeUint64(value) {
    const low = value % POW_2_32
    const high = (value - low) / POW_2_32
    const dataView = prepareWrite(8)
    dataView.setUint32(offset, high)
    dataView.setUint32(offset + 4, low)
    commitWrite()
  }

  function writeUint8Array(value) {
    prepareWrite(value.length)
    new Uint8Array(data).set(value, offset)
    commitWrite()
  }

  function writeTypeAndLength(type, length) {
    if (length < 24) {
      writeUint8((type << 5) | length)
    } else if (length < 0x1_00) {
      writeUint8((type << 5) | 24)
      writeUint8(length)
    } else if (length < 0x1_00_00) {
      writeUint8((type << 5) | 25)
      writeUint16(length)
    } else if (length < 0x1_00_00_00_00) {
      writeUint8((type << 5) | 26)
      writeUint32(length)
    } else {
      writeUint8((type << 5) | 27)
      writeUint64(length)
    }
  }

  function encodeItem(value) {
    let i

    if (value === false) return writeUint8(0xf4)
    if (value === true) return writeUint8(0xf5)
    if (value === null) return writeUint8(0xf6)
    if (value === undefined) return writeUint8(0xf7)

    switch (typeof value) {
      case "number": {
        if (Object.is(value, -0)) return writeUint8Array(BUF_NEG_ZERO)

        if (Math.floor(value) === value) {
          if (value >= 0 && value <= POW_2_53) {
            return writeTypeAndLength(0, value)
          }

          if (-POW_2_53 <= value && value < 0) {
            return writeTypeAndLength(1, -(value + 1))
          }
        }

        writeUint8(0xfb)
        return writeFloat64(value)
      }

      case "string": {
        // TextEncoder: correct UTF-8, including lone surrogates (-> U+FFFD)
        const utf8data = textEncoder.encode(value)
        writeTypeAndLength(3, utf8data.length)
        return writeUint8Array(utf8data)
      }

      case "bigint": {
        // RFC 8949 bignums: tag 2 (positive) / tag 3 (negative, -1 - n)
        const negative = value < 0n
        let n = negative ? -1n - value : value
        const bytes = []
        while (n > 0n) {
          bytes.unshift(Number(n & 0xffn))
          n >>= 8n
        }
        writeTypeAndLength(6, negative ? 3 : 2)
        writeTypeAndLength(2, bytes.length)
        return writeUint8Array(bytes)
      }

      default: {
        if (Array.isArray(value)) {
          const { length } = value
          writeTypeAndLength(4, length)
          for (i = 0; i < length; ++i) encodeItem(value[i])
        } else if (value instanceof Uint8Array) {
          writeTypeAndLength(2, value.length)
          writeUint8Array(value)
        } else {
          const keys = Object.keys(value)
          const { length } = keys
          writeTypeAndLength(5, length)
          for (i = 0; i < length; ++i) {
            const key = keys[i]
            encodeItem(key)
            encodeItem(value[key])
          }
        }
      }
    }
  }

  encodeItem(value)

  if ("slice" in data) {
    return data.slice(0, offset)
  }

  const ret = new ArrayBuffer(offset)
  const retView = new DataView(ret)
  for (let i = 0; i < offset; ++i) {
    retView.setUint8(i, dataView.getUint8(i))
  }

  return ret
}
