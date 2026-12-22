import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PI, box, group, noise, time, night, sunDir } from './kit.js'
import { conditions } from './weather.js'
import { block, inPolygon } from './space.js'

// Wheels cannot climb back over the coping. Test the surface at the
// rider's feet, leaving islands and higher walkways available.
const pools = []
export function inGardenWater({ x, y, z }) {
  return pools.some(({ level, basin }) => y <= level && y > level - 0.4 && inPolygon(x, z, basin))
}

// Basins at one elevation share a reflection pass, including disjoint
// ponds and planted islands. Clip the water to the mapped perimeter.
export const gardenMirrors = []
export function gardenWater(rings, x, y, z, curb = true) {
  const points = (ring) => ring.map(([u, v]) => new T.Vector2(u - x, z - v))
  const shapes = []
  for (const basin of rings) {
    if (curb) pools.push({ level: y, basin })
    const [rim, ...holes] = basin
    const shape = new T.Shape(points(rim))
    shape.holes = holes.map((r) => new T.Path(points(r)))
    shapes.push(shape)
    if (!curb) continue
    for (const ring of [rim, ...holes]) {
      for (let j = 0; j < ring.length; j++) {
        const [a, b] = ring[j],
          [c, d] = ring[(j + 1) % ring.length]
        const cx = (a + c) * 0.5,
          cz = (b + d) * 0.5,
          w = Math.hypot(c - a, d - b),
          yaw = Math.atan2(b - d, c - a)
        box(cx, y - 0.097, cz, w + 0.117, 0.604, 0.212, 0x928976, 'aggregate', yaw)
        box(cx, y + 0.188, cz, w + 0.127, 0.079, 0.246, 0xccc1aa, 'aggregate', yaw)
        const edge = block(cx, y + 0.047, cz, w + 0.107, 0.356, 0.217, yaw)
        edge.basin = basin
      }
    }
  }
  const shader = Reflector.ReflectorShader
  const mirror = new Reflector(new T.ShapeGeometry(shapes), {
    textureWidth: 573,
    textureHeight: 364,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      ...shader,
      vertexShader:
        'varying vec2 pool;\n' + shader.vertexShader.replace('vUv =', 'pool=position.xy;vUv ='),
      fragmentShader: `
        uniform sampler2D tDiffuse,grain;
        uniform vec3 origin,weather,sun;
        uniform float elapsed,dark;
        varying vec4 vUv;
        varying vec2 pool;
        void main(){
          vec2 p=pool*.052;
          vec3 film=texture2D(grain,p*.064+elapsed*vec2(.003,.001)).rgb;
          vec2 a=texture2D(grain,p*.431+elapsed*vec2(.008,.004)).rg-.5;
          vec2 b=texture2D(grain,p*.124-elapsed*vec2(.004,.002)).br-.5;
          vec2 wave=a*.00135+b*.00244;
          vec2 pt=pool*2.12,loc=fract(pt)-.5;
          float tick=fract(elapsed*1.91+texture2D(grain,(floor(pt)+.5)/256.).g);
          float phase=length(loc)-tick*.447;
          wave+=weather.y*.032*loc*cos(66.*phase)*exp(-414.*phase*phase)*(1.-tick);
          vec3 view=normalize(origin+vec3(pool.x,0.,-pool.y)-cameraPosition);
          vec3 sky=texture2D(tDiffuse,vUv.xy/vUv.w+wave).rgb;
          vec3 normal=normalize(vec3(wave.x*26.,1.,wave.y*26.));
          float glow=pow(max(0.,dot(reflect(view,normal),sun)),180.);
          float fres=pow(1.-clamp(dot(-view,normal),0.,1.),2.6);
          vec3 teal=mix(vec3(.014,.062,.058),vec3(.057,.118,.079),film.b);
          vec3 base=(.598+.743*film.g+.064*b.g)*teal*(1.-dark*.831);
          float visible=1.-smoothstep(34.,49.,distance(cameraPosition,origin));
          vec3 c=mix(base,sky*vec3(.711,.778,.776),(.288+fres*.687)*visible);
          gl_FragColor=vec4(c+vec3(1.,.875,.64)*glow*(1.-dark)*.692,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  })
  mirror.position.set(x, y, z)
  mirror.rotation.x = -PI / 2
  mirror.name = 'Garden ponds'
  mirror.userData.range = 49
  Object.assign(mirror.material.uniforms, {
    origin: { value: mirror.position },
    grain: { value: noise },
    elapsed: time,
    dark: night,
    sun: sunDir,
    weather: conditions,
  })
  group('out').add(mirror)
  gardenMirrors.push(mirror)
}
