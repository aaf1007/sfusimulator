import { pondGarden } from './pond-garden.js'
import { conditions } from './weather.js'
import { arcades } from './arcades.js'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { courtArt } from './aq-art.js'
import { terraces, courtGround, galleryHeight as H } from './terraces.js'
import { fallen } from './botany.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  shape,
  leaves,
  box,
  wall,
  beam,
  cyl,
  blob,
  stair,
  sign,
  slab,
  scene,
  metal,
  stone,
  lightStone,
  glass,
  PI,
  TAU,
  spot,
  tint,
  pick,
  rand,
  time,
  noise,
  night,
  polygon,
  layer,
} from './kit.js'
import { block, floor } from './space.js'
import { bench, bin, hedge, deciduous, flowers } from './garden.js'
export let water
const lawn = 0x829b49
function pool(data) {
  const shader = Reflector.ReflectorShader
  water = new Reflector(new T.PlaneGeometry(17.53, 72.04), {
    textureWidth: 1024,
    textureHeight: 768,
    clipBias: 0.0002,
    multisample: 0,
    shader: {
      ...shader,
      fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D uNoise;
      uniform float uTime,uNight;
      uniform vec3 uWeather;
      varying vec4 vUv;
      varying vec3 vPoint;
      void main(){
        vec2 pos=vPoint.xy;
        vec2 a=texture2D(uNoise,pos*vec2(.013,.073)+uTime*vec2(.002,.009)).rg-.5;
        vec2 b=texture2D(uNoise,pos*vec2(.004,.011)-uTime*vec2(.002,.003)).rg-.5;
        float ring=sin(11.36*distance(pos,vec2(3.27,17.95))-uTime*2.74);
        float spread=length(pos-vec2(3.27,17.95));
        vec2 ripple=(a*.00086+b*.00197+ring*.00118*exp(-.43*spread))*smoothstep(.0,1.,abs(vUv.w));
        if(uWeather.y>.01){
          vec2 grid=pos*2.16;
          vec2 id=floor(grid);
          vec3 seeds=texture2D(uNoise,(id+.5)/256.).rgb;
          float age=fract(uTime*1.7+seeds.x);
          vec2 q=fract(grid)-.5-(seeds.yz-.5)*.401;
          float phase=(length(q)-age*.373);
          float wave=cos(phase*74.)*exp(-phase*phase*559.)*(1.-age);
          ripple+=uWeather.y*(a*.0062+q*wave*.055);
        }
        vec3 c=texture2D(tDiffuse,vUv.xy/vUv.w+ripple).rgb;
        float sparkle=smoothstep(.76,.93,a.x+b.x);
        float edge=min(8.77-abs(pos.x),36.-abs(pos.y));
        float fade=clamp(edge*.64,0.,1.);
        vec3 surface=vec3(pos.x-30.64,-.07,-pos.y-.59);
        vec3 ray=normalize(surface-cameraPosition);
        float fresnel=pow(1.-abs(ray.y),2.126);
        vec3 poolColor=vec3(.018,.043,.031)*(.71+.293*b.x)*(1.-.91*uNight);
        vec3 neutral=vec3(dot(c,vec3(.24,.69,.07)));
        c=mix(c,neutral,.156)*vec3(.623,.683,.636)*(.306+.694*fresnel)+poolColor;
        c+=sparkle*vec3(.49,.63,.52)*(1.-uNight);
        float opacity=clamp(.324+.921*fresnel+.16*(1.-fade),.293,.995);
        gl_FragColor=vec4(c*(.572+.428*fade),opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      vertexShader:
        'varying vec3 vPoint;\n' + shader.vertexShader.replace('vUv =', 'vPoint=position; vUv ='),
    },
  })
  Object.assign(water.material.uniforms, {
    uWeather: conditions,
    uTime: time,
    uNoise: { value: noise },
    uNight: night,
  })
  water.userData.crop = true
  water.material.transparent = true
  water.material.depthWrite = false
  water.renderOrder = -2
  water.position.set(-30.64, -0.07, -0.59)
  water.rotation.x = -PI / 2
  scene.add(water)
  for (let side of [-1, 1]) {
    box(-30.64 + side * 9.19, -0.087, -0.59, 0.89, 0.245, 73.86, 0xa5a398, 'aggregate')
    box(-30.64, -0.087, -0.59 + side * 36.44, 17.59, 0.245, 0.9, 0xa5a398, 'aggregate')
  }
  // Carry the stone coping under the thin gap to the last bridge slab.
  floor(-30.64, -0.59, 18.12, 72.86, 0.02)
  pondGarden()
  // Alternating slabs follow the two survey edges of the zigzag crossing.
  const ring = data[639911013][0],
    xs = [...new Set(ring.map((v) => v[0]))].sort((a, b) => a - b)
  for (let i = 0; i < xs.length - 1; i++) {
    const x = (xs[i] + xs[i + 1]) / 2
    const zs = []
    for (let j = 0; j < ring.length; j++) {
      const [u, v] = ring[j],
        [a, b] = ring[(j + 1) % ring.length]
      if (u < x !== a < x) zs.push(v + ((b - v) * (x - u)) / (a - u))
    }
    let lo = Math.min(...zs),
      hi = Math.max(...zs)
    if (!zs.length) continue
    const w = xs[i + 1] - xs[i]
    box(x, -0.035, (lo + hi) / 2, w + 0.002, 0.25, hi - lo, tint(0xc5beb0, rand(0.911, 1.069)))
    if (w > 0.48) {
      box(x, -0.23, (lo + hi) / 2, w * 0.58, 0.42, (hi - lo) * 0.69, 0x676055)
      box(x - w / 2, 0.091, (lo + hi) / 2, 0.024, 0.008, hi - lo, 0x867968, 'plain')
    }
    floor(x, (lo + hi) / 2, w + 0.012, hi - lo, 0.09)
    // Low containment keeps the character on the crossing.
    for (const [z, d] of [
      [(lo - 36.6) / 2, lo + 36.6],
      [(hi + 35.43) / 2, 35.43 - hi],
    ])
      block(x, 0.25, z, w, 0.6, d)
  }
  const facets = [
    [-0.32, 0.889, -0.115],
    [0.149, 0.732, -0.341],
    [0.224, 0.802, 0.154],
    [-0.22, 0.663, 0.388],
    [-0.696, 0.304, 0.139],
    [-0.562, 0.395, -0.307],
    [-0.291, 0.285, -0.601],
    [0.276, 0.281, -0.547],
    [0.495, 0.595, -0.134],
    [0.623, 0.341, 0.252],
    [0.521, 0.207, 0.471],
    [0.072, 0.217, 0.614],
    [-0.425, 0.129, 0.527],
    [-0.637, -0.213, -0.414],
    [-0.403, -0.247, -0.65],
    [0.681, -0.263, -0.182],
    [0.657, -0.133, 0.517],
    [0.023, -0.24, 0.748],
    [-0.588, -0.237, 0.379],
  ]
  const rock = new ConvexGeometry(facets.map((a) => new T.Vector3(...a)))
  shape(rock, -27.365, -0.027, -18.514, 1.192, 1.165, 1.286, 0xb2b1a3, 'granite', -0.453)
}
export function quad(data) {
  layer('quad')
  terraces(data)
  box(-30.64, -0.321, -0.59, 17.62, 0.054, 72.18, 0x29392a, 'basin')
  for (let s of [-1, 1]) {
    slab(0, H, s * 60.3, 136, 16.2, 0xccc9c1, 'walkStone')
    if (s > 0) slab(60.7, H, 0, 15.4, 104.4, 0xccc9c1, 'walkStone')
    else {
      slab(-59.227, H, 0, 12.454, 104.4, 0xccc9c1, 'walkStone')
      for (const side of [-1, 1]) {
        const edge = side > 0 ? 7.437 : 8.543
        slab(-66.923, H, (side * (edge + 52.2)) / 2, 2.939, 52.2 - edge, 0xccc9c1, 'walkStone')
      }
    }
    for (let x of [-1, 1]) {
      box(0, H + 0.008, s * 60.3 + x * 5.15, 133.8, 0.018, 1.35, 0xab9680, 'walkStone')
      if (s === -1 && x === -1) {
        for (const end of [-1, 1])
          box(-65.8, H + 0.008, end * 30.54, 1.35, 0.018, 43.32, 0xab9680, 'walkStone')
      } else box(s * 60.7 + x * 5.1, H + 0.008, 0, 1.35, 0.018, 104.4, 0xab9680, 'walkStone')
    }
    // Parapets on the open, elevated edges. East and west remain connected.
    for (let q of [-1, 1]) {
      wall(q * 39, H + 0.48, s * 68, 58, 0.96, 0.52, 0xb1ac9f)

      box(q * 39, H + 1.01, s * 68, 58, 0.1, 0.62, lightStone)
      if (s === 1 && q === 1) {
        wall(68, H + 0.45, 40, 0.52, 0.9, 55.9, 0xb1ac9f)
        box(68, H + 0.95, 40, 0.62, 0.1, 55.9, lightStone)
      }
      if (s === -1 && q === 1) {
        // Leave the west steps down to the SUB footbridge open.
        wall(-68, H + 0.45, 67.202, 0.52, 0.9, 0.871, 0xb1ac9f)
        box(-68, H + 0.95, 67.202, 0.62, 0.1, 0.882, lightStone)
      }
    }
  }
  pool(data)
  arcades()
  for (let [x, z, w, d, h] of [
    [-13.885, -20.993, 4.144, 31.054, 2.763],
    [-8.565, -29.678, 3.053, 25.311, 2.237],
    [-11.217, 30.264, 3.751, 19.919, 2.979],
    [-4.424, 16.877, 4.584, 27.018, 4.537],
  ])
    hedge(x, z, w, d, h, Math.min(0.733, courtGround(x, z) - 0.047))
  flowers(-17.38, 0, 23.5, 4.947, 31.8, 461, courtGround)
  // The square grove and its inner terrace.
  slab(28.77, 0.882, -30, 16, 14.5, 0xbdb29c)
  for (let a of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      const x = 28.7 + i * 3.72,
        z = -30 + a * 10.69
      for (let [u, v] of [[x, z], ...(Math.abs(i) < 3 ? [[28.7 + a * 11.38, -30 + i * 3.6]] : [])]) {
        const angle = i * 2.4 + a * 1.1,
          trunk = 0x705441
        const color = pick([0x72913c, 0xa2a938, 0xbcb13a, 0x7f9c2a, 0x9cae2c])
        beam([u, 0.775, v], [u + 0.036, 3.3, v + 0.017], 0.157, trunk, 'bark', 0.088, 9)
        block(u, 1.8, v, 0.32, 2, 0.32)
        for (let k = 0; k < 6; k++) {
          const t = angle + k * 2.4,
            s = Math.sin(t),
            c = Math.cos(t)
          const len = rand(0.95, 1.52),
            h = rand(3.68, 5.22),
            w = rand(1.16, 1.72)
          const x = u + len * s,
            z = v + len * c
          beam([u, 2.06 + 0.126 * k, v], [x, h, z], 0.073, trunk, 'bark', 0.02, 6)
          blob(x, h, z, w, 0.73 * w, w * 0.81, tint(color, rand(0.53, 0.963)), 'leaf', 1, t, k * 0.21)
          for (let j = 0; j < 18; j++) {
            const a = t + j * 2.399,
              b = rand(0.69, 1.12) * w
            const ox = x + b * Math.sin(a),
              oz = z + b * Math.cos(a),
              oy = h + rand(-0.58, 0.62) * w
            if (j % 4 === 0) beam([x, h, z], [ox, oy, oz], 0.019, trunk, 'bark', 0.006, 4)
            leaves(
              ox,
              oy,
              oz,
              w * rand(0.98, 1.47),
              w * rand(0.92, 1.43),
              tint(color, rand(0.63, 1.51)),
              a,
              rand(-0.86, 0.76),
              rand(-0.85, 0.92),
            )
          }
        }
        spot(u, 0.813, v, 6, 6)
      }
    }
  for (let i of [-1, 1]) bench(28.7 + i * 7.36, 0.882, -30, PI / 2, 11)
  courtArt()
  for (let [x, z, h, c] of [
    [-3.84, -33.74, 9, 0xd8a238],
    [2.8, -40.33, 5.9, 0x9eac37],
    [-3.92, -25.32, 6, 0xdb8542],
    [4.51, -30.92, 5.5, 0xb4b744],
    [3.01, -23.35, 5.28, 0xc49029],
    [10.25, -25.21, 5.67, 0xa29839],
    [12.83, -18.95, 7.47, 0x92a33b],
    [13.98, -14.11, 6.39, 0xc03b22],
    [21, 13.42, 3.07, 0x93873c],
  ])
    deciduous(x, courtGround(x, z), z, h, c)
  for (let [x, z, h, c] of [
    [40, 39, 16, 0xc74223],
    [35.6, 28, 12, 0xe28a26],
    [29, 39, 12, 0xdd9529],
    [42, 21, 10, 0xac3827],
    [23, 29, 7, 0xb03528],
    [36, 34, 11, 0x95a738],
    [5, -13, 6, 0xe9b735],
  ])
    deciduous(x, courtGround(x, z), z, h, c)
  fallen()
  layer('out')
}
