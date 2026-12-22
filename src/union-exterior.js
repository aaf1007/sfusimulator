// Stepped between the two levels of the Academic Quadrangle and the
// service drive. All coordinates are metres in the mall reference frame.
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { block, floor } from './space.js'
import {
  PI,
  box,
  beam, handrail,
  wall,
  slab,
  stair,
  sign,
  spot,
  cyl,
  group,
  night,
  noise,
  seedFor,
  pick,
} from './kit.js'
import { deciduous, bench, bin, benches } from './garden.js'
import { planter } from './mall-court.js'

const alloy = 0xb4b8b8,
  cap = 0xe1e1dc,
  grey = 0x8d9397,
  rib = 0x747d7d,
  seal = 0x2e4048
const x0 = -126.83,
  x1 = -97.57,
  front = 25.86,
  back = 68.059,
  centre = (x0 + x1) / 2
export let ballroomWindow
function curtain() {
  // The real upper wall picks up the glazing of Convocation Mall and
  // the columns across Freedom Square. The slight curvature of each
  // unit makes a straight reflected line break at the mullions.
  const shader = Reflector.ReflectorShader
  const glass = new Reflector(new T.PlaneGeometry(x1 - x0, 5.861), {
    textureWidth: 896,
    textureHeight: 640,
    multisample: 0,
    clipBias: 0.00012,
    shader: {
      ...shader,
      vertexShader: 'varying vec2 pane;\n' + shader.vertexShader.replace('vUv =', 'pane=uv;vUv ='),
      fragmentShader: `
      uniform sampler2D tDiffuse,uNoise;
      uniform float uNight;
      varying vec4 vUv;
      varying vec2 pane;
      void main(){
        vec2 tile=pane*vec2(18.,2.);
        vec3 t=texture2D(uNoise,(floor(tile)+.5)/256.).rgb;
        vec2 q=fract(tile)-.5;
        vec2 warped=q*(.0004+dot(q,q)*.0037)+(t.yz-.5)*.0014;
        vec3 mirror=texture2D(tDiffuse,vUv.xy/vUv.w+warped).rgb;
        vec3 coat=vec3(.027,.058,.098)*(.74+.65*t.x);
        float band=step(.704,pane.y)*step(pane.y,.757)*step(abs(q.x),.392);
        vec3 glow=vec3(1.,.788,.504)*(.076+.159*pane.y+.187*band)*(.7+.44*t.y);
        vec3 inside=mix(coat,glow,uNight);
        float edge=min(abs(q.x),abs(q.y));
        vec3 c=mirror*vec3(.48,.578,.653)*(.773+.359*t.g)+inside;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    },
  })
  glass.material.uniforms.uNoise = { value: noise }
  glass.material.uniforms.uNight = night
  glass.rotation.y = PI
  glass.position.set(centre, 5.025, front - 0.055)
  group('mall').add(glass)
  ballroomWindow = glass
}

function crown() {
  const depth = back - front,
    z = (back + front) * 0.5
  wall(centre, 5.01, z, x1 - x0, 5.947, depth, 0x475d6d, 'glass')
  curtain()
  for (const [y, h, t, c] of [
    [2.065, 0.217, 0.16, cap],
    [2.292, 0.041, 0.193, rib],
    [5.024, 0.072, 0.219, seal],
    [7.928, 0.095, 0.159, alloy],
    [8.054, 0.171, 0.284, cap],
  ]) {
    for (const v of [front, back]) box(centre, y, v, x1 - x0 + 0.11, h, t, c, 'plain')
    for (const u of [x0, x1]) box(u, y, z, t, h, depth + 0.17, c, 'plain')
  }
  for (let j = 0; j <= 18; j++) {
    const x = x0 + ((x1 - x0) * j) / 18
    for (const v of [front, back]) {
      box(x, 5.04, v, 0.071, 5.91, 0.191, seal, 'plain')
      box(x - 0.016, 5.04, v, 0.018, 5.905, 0.218, alloy, 'plain')
    }
  }
  for (let s of [-1, 1]) {
    const x = s > 0 ? x1 : x0
    const step = depth / 24
    for (let j = 0; j <= 24; j++) {
      const v = front + step * j
      box(x, 5.01, v, 0.201, 5.91, 0.086, seal, 'plain')
      if (!j || (s > 0 && v > 61.35 && v < 66.89)) continue
      box(x + s * 0.7, 5.216, v, 0.075, 6.288, 0.099, alloy, 'plain')
      box(x + s * 0.373, 5.163, v, 0.622, 6.005, 0.061, 0xd8af68, 'cedar', s * 0.056)
      for (let k = 0; k <= 3; k++)
        box(x + s * 0.392, 2.246 + k * 1.905, v, 0.736, 0.043, 0.145, alloy, 'plain')
    }
  }
  // Ballasted roof and the mechanical room on the east side.
  box(centre, 7.989, z, x1 - x0, 0.106, depth, 0xb3aaa0, 'aggregate')
  box(-104.227, 8.989, 55.233, 8.211, 2.024, 16.597, 0xb1afaa, 'plain')
  box(-104.227, 10.074, 55.233, 8.488, 0.184, 16.917, cap, 'plain')
  box(-104.227, 10.169, 55.233, 8.067, 0.067, 16.525, 0xa09c93, 'aggregate')
  for (let j = 0; j < 5; j++) {
    const u = -107.382 + j * 1.55
    box(u, 8.796, 44.122, 1.46, 1.598, 2.273, 0x757879, 'plain')
    for (let k = 0; k < 7; k++) box(u, 8.256 + k * 0.195, 42.977, 1.448, 0.047, 0.114, seal, 'plain')
    cyl(u, 9.653, 44.122, 0.577, 0.577, 0.099, 0x414749, 'plain', 16)
  }
  for (let i = 0; i < 2; i++) {
    const x = -114.43 - i * 2.83
    cyl(x, 8.422, 60.481, 0.293, 0.293, 0.867, 0x868683)
    cyl(x, 8.866, 60.481, 0.434, 0.394, 0.142, seal)
  }
  // The coloured bars run across the full width of the soffit. Three
  // dark expansion strips separate the four prefabricated sections.
  const palette = [
    0xe8c846, 0xd86e2d, 0xed9927, 0xd94e37, 0xf9d461, 0x7ba05f, 0x7f453b, 0xb5ad37, 0xcd3832, 0x45828a,
    0xdca345,
  ]
  box(centre, 1.971, 28.737, x1 - x0, 0.137, 5.651, 0x4d4441, 'plain')
  for (let j = 0; j < 56; j++) {
    const z = 25.984 + j * 0.096
    box(centre, 1.893, z, x1 - x0 - 0.211, 0.087, 0.088, pick(palette), 'plain')
  }
  for (let i = 0; i < 5; i++) {
    box(x0 + 0.034 + i * (x1 - x0 - 0.068) * 0.25, 1.882, 28.569, 0.061, 0.14, 5.353, seal, 'plain')
  }
}

function face(x, z, a, w, base, h, n, panels, blades = false) {
  const c = Math.cos(a),
    s = Math.sin(a),
    span = w / n
  function part(u, y, v, width, height, d, t, m = 'plain') {
    box(x + c * u + s * v, y, z - s * u + c * v, width, height, d, t, m, a)
  }
  if (blades) block(x + s * 0.23, base + h / 2, z + c * 0.23, w + 0.09, h, 0.52, a)
  wall(x + s * 0.172, base + h - 0.076, z + c * 0.172, w + 0.087, 0.164, 0.454, cap, 'plain', a)
  part(0, base + 0.064, 0.095, w, 0.114, 0.283, rib)
  part(0, base + 0.172, 0.157, w, 0.106, 0.317, alloy)
  for (let j = 0; j < n; j++) {
    const u = (j + 0.5 - n / 2) * span,
      opa = panels(j)
    if (opa) {
      part(u, base + h * 0.5, 0.067, span - 0.012, h - 0.116, 0.146, j % 3 ? 0xc5c7c7 : 0xbfc2c2)
      part(u - span * 0.5, base + h * 0.5, 0.132, 0.016, h - 0.118, 0.049, grey)
    } else {
      part(u, base + h * 0.5, 0.038, span, h - 0.139, 0.075, 0x46565b, 'glass')
      part(u, base + h - 0.798, 0.128, span, 0.048, 0.099, seal)
      for (const k of [-1, 1])
        part(u + span * k * 0.5, base + h * 0.5, 0.093, 0.078, h - 0.042, 0.146, seal)
    }
    if (blades && (j % 2 === 0 || !opa)) {
      part(u - span * 0.5, base + h * 0.5, 0.274, 0.092, h, 0.427, alloy)
      part(u - span * 0.5 - 0.044, base + h * 0.5, 0.464, 0.014, h, 0.053, cap)
    }
  }
}

function stack() {
  // The north façade is set back under the ballroom. Curtain walls of
  // successively longer floors step across the hillside to the road.
  for (const [y1, y2, left, right, start, end] of [
    [-18.35, -9.85, -134.537, -86.081, 61.552, 103.624],
    [-9.85, -6.059, -134.537, -86.081, 61.552, 103.624],
    [-6.059, -2.134, -129.924, -91.429, 58.093, 94.168],
    [-2.134, 1.986, -129.924, -94.114, 31.036, 81.969],
  ]) {
    const w = right - left,
      h = y2 - y1,
      d = end - start,
      x = (left + right) * 0.5,
      z = (start + end) * 0.5
    const low = y1 < -12,
      base = low ? -13.7 : y1
    wall(x, (y1 + y2) / 2, z, w, h, d, 0x8e969a, 'plain')
    const count = Math.round(w / 1.604)
    face(x, end, 0, w, base, y2 - base, count, (j) => {
      if (low)
        return j > 26 || (j > 21 && j < 24) || (j > 6 && j < 20 && j !== 12 && j !== 13) || j === 0
      return j < 2 || j > count - 3 || Math.abs(j - count * 0.5) < 1.877
    })
    if (!low) {
      for (let s of [-1, 1]) {
        const a = (s * PI) / 2,
          u = s === 1 ? right : left,
          n = Math.round(d / 1.538)
        face(u, z, a, d, y1, h, n, (j) => j % 8 === 4 || j % 8 === 3, true)
      }
      // Paved garden rim and the long clerestory strip on each roof.
      const gravelRight = y2 < -6 ? right - 5.429 : right
      const gravelStart = y2 < -6 ? end - 8.714 : start
      box(
        (left + gravelRight) / 2,
        y2 + 0.047,
        (end + gravelStart) / 2,
        gravelRight - left + 0.27,
        0.101,
        end - gravelStart + 0.197,
        0xaaa499,
        'aggregate',
      )
      box(x, y2 + 0.129, end - 1.62, w - 0.635, 0.159, 2.586, 0x88a3a4, 'glass')
      for (let j = 0; j <= count; j++)
        box(
          x + (j / count - 0.5) * (w - 0.631),
          y2 + 0.221,
          end - 1.62,
          0.055,
          0.114,
          2.675,
          seal,
          'plain',
        )
      for (let v of [end - 3.103, end - 0.133])
        box(x, y2 + 0.221, v, w + 0.423, 0.327, 0.293, cap, 'plain')
      for (let u of [left, right]) {
        if (u === right && y2 > 1) {
          for (const [a, b] of [
            [start, 61.494],
            [66.73, end],
          ])
            box(u, y2 + 0.194, (a + b) / 2, 0.321, 0.327, b - a, cap, 'plain')
        } else if (u !== right || y2 > -6) box(u, y2 + 0.194, z, 0.321, 0.327, d + 0.297, cap, 'plain')
      }
      if (y1 >= -6.1) {
        const length = y1 < -5 ? 8.517 : 9.408
        box(x, y2 + 0.157, end - 3.27 - length * 0.5, w - 5.446, 0.131, length, 0xc8c3ba, 'deckTile')
        box(x, y2 + 0.751, end - 3.492, w - 5.412, 1.041, 0.043, 0x98b2b2, 'clearRail')
        box(x, y2 + 1.289, end - 3.492, w - 5.412, 0.059, 0.075, rib, 'plain')
        for (let i = 0; i < 21; i++)
          box(
            x + (i / 20 - 0.5) * (w - 5.472),
            y2 + 0.722,
            end - 3.492,
            0.031,
            1.141,
            0.039,
            rib,
            'plain',
          )
        for (let u of [left + 3.12, right - 3.12]) {
          planter(u, end - 3.475 - length / 2, 1.376, length - 0.221, y2 + 0.179, y2 + 0.623)
          for (let i of [-1, 1])
            deciduous(u, y2 + 0.645, end - 3.475 - length / 2 + i * 2.266, 2.662, 0x928445, true)
        }
      }
    }
  }
  wall(-112.161, -9.997, 44.567, 35.53, 15.773, 27.134, 0x858a8e, 'plain')
  wall(-112.161, -3.949, 44.567, 35.533, 3.788, 27.134, 0x39515b, 'glass')
  face(-129.927, 44.589, -PI / 2, 27.184, -6, 3.997, 17, (j) => j < 5 || j > 12, true)
  face(-94.399, 44.589, PI / 2, 27.184, -6, 3.997, 17, (j) => j % 5 > 0)
  face(-112.162, 31.002, PI, 35.54, -6, 3.911, 22, (j) => j < 4 || j > 19)
  face(-112.068, 31.016, PI, 35.814, -2.093, 4.089, 22, (j) => j < 4 || j > 19)
}
function vestibule(entry) {
  // Silver entrance box, return windows and the little projecting café.
  wall(-107.554, -4.241, 29.348, 6.629, 3.528, 3.527, alloy, 'plain')
  box(-107.554, -2.355, 29.417, 6.917, 0.242, 3.956, cap, 'plain')
  for (let k = 0; k < 6; k++) {
    const x = -110.71 + k * 1.258
    box(x, -4.182, 27.554, 0.017, 3.337, 0.032, grey, 'plain')
  }
  entry('SUB-3000', 'Student Union Building', -107.534, -6, 27.487, PI, 2)
  for (let s of [-1, 1]) {
    const x = -107.534 + s * 2.768
    box(x, -4.428, 27.522, 1.014, 3.089, 0.145, 0x3f5059, 'glass')
    box(x, -4.443, 27.444, 0.044, 3.117, 0.047, alloy, 'plain')
  }
  for (let j = 0; j < 4; j++)
    box(-110.661 + j * 2.081, -4.459, 27.402, 0.061, 3.054, 0.064, cap, 'plain')
  box(-107.534, -5.989, 26.939, 4.872, 0.028, 1.377, 0x717073, 'plain')
  wall(-100.708, -4.137, 29.596, 6.646, 3.764, 2.911, 0x324342, 'glass')
  box(-100.665, -2.171, 29.597, 7.096, 0.193, 3.202, 0x5a605e, 'plain')
  for (let j = 0; j < 6; j++)
    box(-103.978 + j * 1.306, -4.097, 28.081, 0.076, 3.834, 0.172, 0x333d3b, 'plain')
  for (let j = 0; j <= 2; j++)
    box(-97.337, -4.097, 28.163 + j * 1.435, 0.161, 3.831, 0.076, 0x333d3b, 'plain')
  box(-100.717, -3.233, 28.059, 6.691, 0.041, 0.194, 0x212a2d, 'plain')
  sign('SFSS', -100.786, -3.863, 27.922, 1.493, 0.635, PI, null, '#f2f1e9')
  for (let j = 0; j <= 2; j++) {
    const x = -113.347 - j * 5.648
    box(x, -4.422, 30.728, 2.084, 3.193, 0.245, 0x788486, 'plain')
    for (let s of [-1, 1]) {
      wall(x + s * 0.488, -4.481, 30.565, 0.877, 2.821, 0.145, 0x465757, 'glass')
      box(x + s * 0.104, -4.782, 30.447, 0.034, 0.609, 0.049, cap, 'plain')
    }
  }
  // A glazed link at the west end beneath the entrance canopy.
  box(-127.696, -2.166, 24.598, 3.39, 0.101, 12.841, 0x85bdbd, 'skylight')
  for (let k = 0; k <= 8; k++)
    box(-127.694, -2.17, 18.296 + 1.562 * k, 3.439, 0.181, 0.086, rib, 'plain')
  for (let s of [-1, 1]) {
    box(-127.699 + s * 1.71, -2.123, 24.598, 0.153, 0.209, 12.983, alloy, 'plain')
    for (let z of [18.588, 24.847, 30.566])
      wall(-127.699 + s * 1.674, -4.119, z, 0.139, 3.761, 0.137, rib, 'plain')
  }
}

// The covered crossing is walked on the SUB 4000 plan. Its soffit
// limits the camera below without putting a third floor on the outdoor grid.
function coveredWalk() {
  const x = -85.28,
    z = 63.8,
    length = 17.8
  box(x, -2.183, z, length, 0.366, 4.06, 0xc1beb8, 'soffit')
  for (const side of [-1, 1]) {
    const edge = z + side * 1.93
    box(x, -2.024, edge, length, 0.727, 0.224, rib, 'plain')
    box(x, -1.063, edge, length, 0.07, 0.157, cap, 'plain')
    for (let j = 0; j < 11; j++) {
      const width = length / 11,
        u = x + (j - 5) * width
      const top = 2.286 - (u + 97.613) * (1.477 / 21.45) - 0.65
      box(u, (top - 1.67) / 2, edge, width - 0.024, top + 1.67, 0.06, 0x83a3a4, 'glass')
      box(u - width / 2, (top - 1.71) / 2, edge, 0.081, top + 1.71, 0.136, alloy, 'plain')
      box(u, top - 0.124, edge, width, 0.257, 0.161, rib, 'plain')
    }
  }
  for (const u of [-89.242, -81.477]) {
    box(u, -2.399, z, 0.134, 0.109, 4.047, rib, 'plain')
    box(u, -2.462, z, 0.096, 0.019, 1.995, 0xffefd4, 'lit')
  }
}

function bridge(entry) {
  coveredWalk()
  // The bridge changes elevation by one metre from the AQ edge. Keep
  // the same plane for the tiled top, glazing, and the walking surface.
  const a = -97.613,
    b = -76.163,
    z = 64.098,
    span = b - a,
    x = (a + b) / 2
  const h1 = 2.286,
    h2 = 0.809,
    slope = (h2 - h1) / span,
    r = Math.atan(slope)
  const y = (h1 + h2) / 2,
    length = Math.hypot(span, h2 - h1)
  const thickness = 0.67,
    capTop = 1.13 + 0.022 / 2
  floor(x, z, span, 4.912, y, slope, 0, thickness)
  box(x, y - 0.322, z, length, 0.623, 4.915, 0xb8babe, 'plain', 0, 0, r)
  box(x, y - 0.012, z, length, 0.031, 4.777, 0xd9d2c6, 'deckTile', 0, 0, r)
  box(x, y - 0.578, z, length, 0.183, 4.581, 0x746d66, 'soffit', 0, 0, r)
  for (const s of [-1, 1]) {
    const v = z + s * 2.412
    box(x, y + 0.094, v, length, 0.216, 0.165, alloy, 'plain', 0, 0, r)
    box(x, y - 0.337, v, length, 0.603, 0.167, cap, 'plain', 0, 0, r)
    box(x, y + 1.094, v, length, 0.061, 0.084, rib, 'plain', 0, 0, r)
    box(x, y + 1.13, v, length, 0.022, 0.091, cap, 'plain', 0, 0, r)
    // Give the camera the continuous top edge, even at panel joints.
    const railTop = (u) => h1 + (u - a) * slope + capTop
    const side = span / 14,
      height = capTop + thickness + side * Math.abs(slope)
    for (let j = 0; j < 14; j++) {
      const u = a + side * (j + 0.5)
      const h = h1 + (u - a) * slope
      block(u, h + (capTop - thickness) / 2, v, side, height, 0.159).glassTop = railTop
      box(u, h + 0.627, v, side - 0.019, 0.989, 0.034, 0x9cbcb6, 'clearRail', 0, 0, r)
      box(
        u,
        h - 0.288,
        v + s * 0.098,
        side - 0.011,
        0.624,
        0.029,
        j % 2 ? 0x9db1ad : 0xa3b8b2,
        'plain',
        0,
        0,
        r,
      )
      for (let k of [-1, 1]) {
        box(u + k * 0.477, h + 0.201 - k * 0.026, v, 0.089, 0.299, 0.11, 0x929694, 'plain')
      }
    }
  }
  for (let x of [-94.691, -89.242, -81.477]) {
    box(x, h1 + (x - a) * slope - 0.736, z, 0.167, 0.145, 4.78, rib, 'plain', 0, 0, r)
    box(x, h1 + (x - a) * slope - 0.811, z + 0.18, 0.112, 0.04, 2.147, 0xffedd1, 'lit', 0, 0, r)
  }
  for (let u of [-94.77, -81.445])
    for (let s of [-1, 1]) {
      const h = h1 + (u - a) * slope - 0.518
      wall(u, (h - 6) / 2, z + s * 1.702, 0.267, h + 6, 0.329, alloy, 'plain')
    }
  box(-97.307, 5.841, z, 0.931, 0.087, 4.57, cap, 'plain')
  entry('SUB-5000', 'SUB  /  5000', -97.296, 2.169, z, PI / 2, 1)
}

function deckSeat(x, z, w, d, turn = false) {
  const y = -6
  wall(x, y + 0.173, z, w - 0.144, 0.349, d - 0.144, 0x737375, 'plain')
  box(x, y + 0.346, z, w, 0.137, d, 0x6d4938, 'cedar')
  const n = Math.round(d / 0.107)
  for (let k = 0; k < n; k++) {
    box(
      x,
      y + 0.419,
      z + ((k + 0.5) / n - 0.5) * d,
      w,
      0.078,
      d / n - 0.007,
      k % 3 ? 0xb57a51 : 0xa86f45,
      'cedar',
    )
  }
  const count = Math.max(1, Math.floor((turn ? d : w) / 0.831))
  for (let i = 0; i < count; i++)
    for (let s of [-1, 1]) {
      const t = ((i + 0.5) / count - 0.5) * (turn ? d : w)
      benches.push({
        x: x + (turn ? s * (w * 0.5 - 0.242) : t),
        y: y + 1.19,
        z: z + (turn ? t : s * (d * 0.5 - 0.239)),
        angle: turn ? (-s * PI) / 2 : s > 0 ? PI : 0,
        outdoor: true,
      })
    }
  spot(x, y, z, w + 1.946, d + 1.837)
}
function eastCourt() {
  slab(-103.094, -6, 24.608, 54.178, 13.812, 0xcdc9c4, 'deckTile', 1.133)
  wall(-103.094, -9.649, 24.608, 54.178, 6.93, 13.812, 0x9b9b92, 'aggregate')
  slab(-85.181, -6, 45.692, 18.804, 29.275, 0xd5d0c6, 'deckTile', 0.629)
  slab(-83.56, -6, 69.386, 15.444, 18.853, 0xcac7bd, 'deckTile', 0.71)
  wall(-85.181, -9.226, 45.692, 18.808, 6.12, 29.275, 0xaba69b, 'aggregate')
  wall(-83.56, -10.392, 69.386, 15.445, 8.356, 18.855, 0xaba69b, 'aggregate')
  slab(-88.931, -6, 96.306, 5.452, 4.222, 0xcac3b9, 'deckTile', 0.278)
  wall(-93.435, -10.312, 59.856, 3.715, 8.348, 4.142, 0xb1b1a7, 'aggregate')
  // Paving at the base of the receding façade.
  slab(-88.313, -6, 62.307, 6.294, 8.312, 0xccc9be, 'deckTile', 0.314)
  slab(-88.685, -6, 80.673, 5.666, 27.688, 0xc6c2bb, 'deckTile', 0.517)
  for (let i = 0; i < 2; i++)
    box(-86.318 + i * 1.52, -5.992, 49.182, 0.174, 0.017, 32.439, 0xa49e96, 'plain')
  for (let j = 0; j < 2; j++) deckSeat(-92.765, 30.315 + j * 6.096, 2.976, 3.268)
  for (let j = 0; j < 5; j++) deckSeat(-85.845, 37.039 + j * 4.018, 1.511, 3.947, true)
  deckSeat(-85.859, 70.679, 1.504, 5.943, true)
  bin(-95.817, -6, 27.169)
  // Mixed planting screens the elevated concrete walk above it.
  planter(-79.711, 47.188, 5.167, 55.786, -6, -5.38)
  planter(-93.084, 48.52, 2.648, 17.217, -6, -5.32)
  for (let j = 0; j < 11; j++) {
    const v = 21.905 + j * 4.859
    if (Math.abs(v - 64.115) < 3.066) continue
    deciduous(-79.765, -5.316, v, 4.489 + 0.921 * (j % 3), j % 4 ? 0x6c843f : 0x998539, true)
  }
  for (let j = 0; j < 3; j++) deciduous(-92.912, -5.26, 42.061 + j * 5.881, 3.881, 0x799541, true)
  driveGuard(-85.979, -6, 91.17, 24.708)
  driveGuard(-81.388, -9.85, 91.209, 24.81)
  // Close the drop between the top of the stair rail and the Shrum wall.
  driveGuard(-80.345, -6, 78.79, 3.83, PI / 2)
}
function driveGuard(x, y, z, length, yaw = 0) {
  box(x, y + 1.08, z, 0.084, 0.075, length, alloy, 'plain', yaw)
  wall(x, y + 0.56, z, 0.034, 1.112, length, 0xaec3c3, 'clearRail', yaw)
  const bays = Math.round(length / 1.5)
  for (let i = 0; i <= bays; i++) {
    const offset = (length - 0.1) * (i / bays - 0.5)
    const u = x + Math.sin(yaw) * offset
    const v = z + Math.cos(yaw) * offset
    box(u, y + 0.554, v, 0.044, 1.105, 0.063, rib, 'plain', yaw)
  }
}
function gradedSteps(x, z, axis) {
  const high = axis === 'x' ? -9.85 : -6,
    low = high - 3.85,
    n = 24,
    L = 8.753,
    w = 3.368
  // Two short returns with a level slip between the runs.
  const point = (u, h, v) => (axis === 'x' ? [x - u, h, z + v] : [x + v, h, z + u])
  const t = (L - 1.451) / n
  for (let i = 0; i < 2; i++) {
    const a = (L - t * 12) * (i - 0.5)
    const [u, , v] = point(a, 0, 0)
    const y1 = high - i * 1.925,
      y2 = y1 - 1.925
    stair(
      u,
      v,
      axis === 'x' ? y2 : y1,
      axis === 'x' ? y1 : y2,
      t * 12,
      w,
      axis,
      12,
      0xcfc8bf,
      'stepStone',
    )
    for (const s of [-1, 1]) {
      const k = s * (w / 2 - 0.082)
      const start = a - t * 6,
        end = a + t * 6
      handrail(point(start, y1 + 1.001, k), point(end, y2 + 1.001, k), 0.036, alloy)
      beam(point(start, y1 + 0.588, k), point(end, y2 + 0.588, k), 0.036, alloy)
      for (let j = 0; j <= 4; j++) {
        const [a, b, c] = point(start + j * t * 3, y1 - 0.48125 * j, k)
        wall(a, b + 0.5, c, 0.053, 1.015, 0.056, rib, 'plain')
      }
    }
  }
  slab(x, high - 1.925, z, axis === 'x' ? 1.453 : w, axis === 'x' ? w : 1.453, 0xc0bbb6, 'deckTile')
  for (const s of [-1, 1]) {
    const k = s * (w / 2 - 0.082)
    const landing = high - 1.925
    handrail(point(-0.726, landing + 1.001, k), point(0.726, landing + 1.001, k), 0.036, alloy)
    beam(point(-0.726, landing + 0.588, k), point(0.726, landing + 0.588, k), 0.036, alloy)
  }
}
function southDrive(entry) {
  slab(-120.626, -13.7, 105.511, 47.552, 3.977, 0xcac3b9, 'deckTile', 0.52)
  slab(-120.804, -13.802, 111.248, 47.317, 7.502, 0x747274, 'aggregate', 0.293)
  // The east stairs come up to the garden and join the bridge underpass.
  gradedSteps(-83.861, 83.148, 'z')
  gradedSteps(-92.498, 105.482, 'x')
  slab(-82.132, -9.85, 98.764, 7.983, 22.519, 0xd0c9bf, 'deckTile', 0.472)
  slab(-86.102, -9.85, 105.478, 4.062, 3.433, 0xc4bdb4, 'deckTile', 0.523)
  wall(-86.102, -12.35, 105.477, 4.062, 4.901, 3.432, 0x909491, 'aggregate')
  wall(-83.882, -11.974, 104.832, 6.041, 3.547, 6.675, 0x969893, 'aggregate')
  box(-83.875, -10.227, 82.849, 3.398, 0.509, 10.329, 0x938d85, 'aggregate')
  for (let k = 0; k < 4; k++) {
    const x = -111.63 + 3.045 * k
    box(x, -13.788, 112.058, 0.07, 0.022, 5.14, 0xdfdcd0, 'plain')
    box(x + 1.523, -13.721, 114.323, 1.827, 0.158, 0.256, 0x9e9a92, 'aggregate')
  }
  for (let i = 0; i < 6; i++)
    box(-101.07 + i * 0.677, -13.787, 108.589, 0.072, 0.021, 2.48, 0xf5c066, 'plain', 0.601)
  box(-99.38, -13.787, 109.603, 4.827, 0.021, 0.082, 0xf5c066, 'plain')
  for (let j = 0; j < 2; j++) bench(-121.127 + j * 3.97, -13.7, 104.584, 0, 3.926, true)
  entry('SUB-1000', 'SUB  /  1000', -102.671, -13.7, 103.869, 0, 1)
  box(-102.689, -13.693, 105.099, 3.735, 0.018, 1.793, 0x595858, 'plain')
  for (const x of [-132.022, -130.19, -128.358]) {
    box(x, -12.23, 103.841, 1.784, 2.997, 0.116, 0x384144, 'plain')
    for (let s of [-1, 1]) {
      wall(x + s * 0.44, -12.281, 103.928, 0.829, 2.661, 0.137, 0x71918e, 'glass')
      box(x + s * 0.122, -12.641, 104.029, 0.026, 0.742, 0.061, cap, 'plain')
    }
  }
  for (let j = 0; j < 2; j++) {
    const x = -105.751 + j * 6.151
    cyl(x, -13.183, 104.881, 0.102, 0.104, 1.039, alloy)
    block(x, -13.171, 104.881, 0.195, 1.056, 0.19)
    cyl(x, -12.734, 104.881, 0.109, 0.109, 0.089, 0xc6bc89, 'plain', 12)
  }
}
export function studentUnionExterior(entry) {
  seedFor('Student Union Building')
  stack()
  crown()
  vestibule(entry)
  eastCourt()
  bridge(entry)
  southDrive(entry)
}
