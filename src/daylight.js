import * as T from 'three'
import { probeLayout } from './probe-layout.js'

export const daylightUniforms = {
  uOutside: { value: true },
  uFine: { value: null },
  uWide: { value: null },
}
const fields = [daylightUniforms.uFine, daylightUniforms.uWide]
export async function installDaylight(buffer, renderer, stride = 1) {
  const layout = probeLayout.map(({ size: [width, height, depth] }) => [
    width / stride,
    height,
    depth / stride,
  ])
  const gl = renderer.getContext()
  const limit = gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)
  let bytes
  if (buffer) {
    const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
    bytes = new Uint8Array(await new Response(stream).arrayBuffer())
    if (bytes.length !== layout.reduce((s, [w, h, d]) => s + w * h * d, 0))
      throw Error('Daylight volume size mismatch')
  }
  let cursor = 0
  for (const [i, [width, height, depth]] of layout.entries()) {
    let source,
      w = width,
      d = depth,
      h = height
    if (bytes) {
      source = bytes.subarray(cursor, cursor + width * height * depth)
      cursor += source.length
      for (let layer = 0; layer < height; layer++) {
        const start = layer * width * depth,
          end = start + width * depth
        for (let j = start + width; j < end; j++) source[j] += source[j - width]
      }
      if (Math.max(width, depth) > limit) {
        // The WebGL 2 minimum for a 3-D texture is smaller than the
        // main volume. Preserve world bounds on smaller devices.
        w = Math.min(width, limit)
        d = Math.min(depth, limit)
        const resized = new Uint8Array(w * d * h)
        let k = 0
        for (let y = 0; y < h; y++)
          for (let z = 0; z < d; z++) {
            const offset = (depth * y + Math.floor(((z + 0.5) * depth) / d)) * width
            for (let x = 0; x < w; x++)
              resized[k++] = source[offset + Math.floor(((x + 0.5) * width) / w)]
          }
        source = resized
      }
    } else {
      source = new Uint8Array([0])
      w = h = d = 1
    }
    const texture = new T.Data3DTexture(source, w, d, h)
    texture.format = T.RedFormat
    texture.type = T.UnsignedByteType
    texture.minFilter = texture.magFilter = T.LinearFilter
    texture.generateMipmaps = false
    texture.needsUpdate = true
    fields[i].value?.dispose()
    fields[i].value = texture
  }
}

const vector = (a) => 'vec3(' + a.map((n) => Number(n).toFixed(3)).join(',') + ')'
const bounds = probeLayout.map(({ origin, step, size }) => [
  vector(origin),
  vector(size.map((n, i) => n * step[i])),
])
export const sampleSky = `
uniform highp sampler3D uFine,uWide;
uniform bool uOutside;
float volumeBlend(vec3 p,vec3 dimensions){
  vec3 border=(.5-abs(p-.5))*dimensions;
  return smoothstep(.05,3.3,min(min(border.x,border.y),border.z));
}
float skyLoss(vec3 p,vec3 n){
  if(!uOutside)return 0.;
  vec3 a=(p+n*.372-${bounds[0][0]})/${bounds[0][1]};
  float core=volumeBlend(a,${bounds[0][1]});
  float nearValue=textureLod(uFine,a.xzy,0.).r;
  if(core>.999)return nearValue;
  vec3 b=(p+n*1.135-${bounds[1][0]})/${bounds[1][1]};
  float exterior=volumeBlend(b,${bounds[1][1]});
  return mix(textureLod(uWide,b.xzy,0.).r*exterior,nearValue,core);
}
`

// Meter the exposure at the eye, independent of what fills the frame.
// Facing a bright piece of sky should not dim a shaded corridor.
function sample(point, grid, texture) {
  const { width: w, height: d, depth: h, data } = texture.image
  const {
    origin: [x, y, z],
    step,
    size,
  } = grid
  const width = step[0] * size[0],
    height = step[1] * size[1],
    depth = step[2] * size[2]
  const px = point.x - x,
    py = point.y - y,
    pz = point.z - z
  const edge = Math.min(px, py, pz, width - px, height - py, depth - pz)
  if (edge < 0.05) return [0, 0]
  const axes = (v, count) => Math.max(0, Math.min(count - 1.001, v * count - 0.5))
  const u = axes(px / width, w),
    v = axes(pz / depth, d),
    t = axes(py / height, h)
  const a = Math.floor(u),
    b = Math.floor(v),
    c = Math.floor(t)
  let value = 0
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 2; k++) {
        const at = a + i + w * (b + j + d * (c + k))
        value +=
          data[at] * (1 - Math.abs(a + i - u)) * (1 - Math.abs(b + j - v)) * (1 - Math.abs(c + k - t))
      }
  return [value / 255, Math.min(1, edge / 3.3)]
}
export function cameraShelter(point) {
  if (!fields[0].value || fields[0].value.image.width === 1) return 0
  const [detail, mix] = sample(point, probeLayout[0], fields[0].value)
  if (mix >= 1) return detail
  const [hill, fade] = sample(point, probeLayout[1], fields[1].value)
  return mix * detail + (1 - mix) * hill * fade
}
