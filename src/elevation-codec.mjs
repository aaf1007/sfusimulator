// Both terrain rasters are signed 16-bit samples. A continuation of the
// previous row's slope usually predicts the next sample to within a few
// centimetres. Store the signed error with its high bytes in a separate plane
// so runs of zeros compress well. All arithmetic wraps at 16 bits.
export const elevationWidths = { 'height.bin': 671, 'region.bin': 1024 }
export function packHeights(samples, width) {
  const out = new Uint8Array(samples.length * 2)
  for (let i = 0; i < samples.length; i++) {
    const slope = i >= width + 1 ? samples[i - width] - samples[i - width - 1] : 0
    const residual = ((samples[i] - (i ? samples[i - 1] : 0) - slope) << 16) >> 16
    const code = (residual << 1) ^ (residual >> 15)
    out[i] = code & 255
    out[i + samples.length] = code >> 8
  }
  return out
}

export function unpackHeights(bytes, width) {
  if (!bytes.length || bytes.length % (width * 2)) throw Error('Invalid terrain dimensions')
  const samples = new Int16Array(bytes.length / 2)
  for (let i = 0; i < samples.length; i++) {
    const code = bytes[i] | (bytes[i + samples.length] << 8)
    const residual = (code >>> 1) ^ -(code & 1)
    const slope = i >= width + 1 ? samples[i - width] - samples[i - width - 1] : 0
    samples[i] = (i ? samples[i - 1] : 0) + slope + residual
  }
  return samples.buffer
}
