import { airUniforms } from './air.js'
import { region } from './region.js'
import { cloudUniforms, cloudShader, sunThroughClouds } from './clouds.js'
import { daylightUniforms } from './daylight.js'
import { conditions, cover } from './weather.js'
import * as T from 'three'
import { scene, noise, sunDir, haze, time, night, C, V, addMesh } from './kit.js'
import { mix } from './space.js'
export const sun = new T.DirectionalLight(0xffe6c1, 3),
  hemi = new T.HemisphereLight()
const zenith = { value: C(0x408cdb) },
  horizon = { value: C(0xfaf5db) },
  glow = { value: C(0xffcf84) }
scene.fog = new T.FogExp2(0xffeaca, 0.0024)
const uniforms = {
  ...airUniforms,
  ...cloudUniforms,
  uCover: cover,
  uWeather: conditions,
  uSun: sunDir,
  uTime: time,
  uNoise: { value: noise },
  uNight: night,
  uZenith: zenith,
  uHorizon: horizon,
  uGlow: glow,
  uHaze: haze,
}
const common = `
uniform vec3 uSun,uZenith,uHorizon,uGlow,uHaze;
uniform float uTime,uNight,uCover;
uniform vec3 uWeather;
uniform sampler2D uNoise;
varying vec3 vDir;
${cloudShader}
float n(vec2 uv){return texture2D(uNoise,uv/256.).r;}
float field(vec2 p){
  return .49*n(p)+.26*n(p*2.2+10.)+.15*n(p*4.4-71.)+.07*n(p*9.)+.03*n(p*20.);
}
`
export function sky(elevations, landClasses) {
  scene.add(sun, hemi, sun.target)
  sun.castShadow = true
  const sh = sun.shadow
  sh.mapSize.set(2048, 2048)
  sh.bias = -0.00017
  sh.normalBias = 0.047
  sh.radius = 2
  Object.assign(sh.camera, { left: -79, right: 79, bottom: -79, top: 79, near: 0.5, far: 340 })
  sh.camera.updateProjectionMatrix()
  const skyDome = addMesh(
    new T.SphereGeometry(1570, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 vDir;
      void main(){vDir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position.z=gl_Position.w;}`,
      fragmentShader:
        common +
        `
      void main(){
        vec3 rd=normalize(vDir);float h=max(rd.y,0.);
        vec3 sky=mix(uHorizon,uZenith,1.-exp(-3.7*pow(h,.84)));
        float cosA=clamp(dot(rd,uSun),0.,1.);
        float sunD=length(rd-uSun);
        sky+=uGlow*(.56*pow(cosA,6.)+1.1*pow(cosA,58.)+2.7*pow(cosA,640.));
        sky+=vec3(6.,5.,3.8)*(1.-smoothstep(.014,.016,sunD));
        float moon=smoothstep(.47,1.,uNight);
        sky+=moon*vec3(.63,.81,1.06)*(.56*exp(-sunD*9.2)+.085*exp(-sunD*2.17));
        vec4 cloudMap=cumulus(rd,1.);
        float cloud=cloudMap.a;
        vec2 high=rd.xz/(h+.16)*vec2(2.54,5.86)+vec2(-uTime*.005,4.);
        float veil=smoothstep(.564,.867,field(high))*smoothstep(.08,.48,h);
        sky=mix(sky,uHaze+.22*uGlow,veil*.273);
        sky=sky*(1.-.958*cloud)+cloudMap.rgb*.958;
        vec2 starUV=rd.xz/(.98+h)*500.;
        vec2 cell=floor(starUV);
        float star=texture2D(uNoise,(cell+.5)/256.).g;
        sky+=uNight*smoothstep(.994,.999,star)*smoothstep(.28,.02,length(fract(starUV)-.5))*smoothstep(.04,.3,h)*(1.-cloud);
        if(uCover>.003){
          vec2 drift=rd.xz/(h+.135)*vec2(1.31,1.96)+vec2(uTime*.019,6.);
          float ceiling=field(drift)+.27*field(drift*2.54+vec2(uTime*.023,-8.));
          vec3 storm=mix(uHaze,uHaze*(.55+.544*ceiling),smoothstep(.015,.68,h));
          storm+=vec3(.274,.245,.22)*pow(cosA,4.)*uGlow*(.61+.7*ceiling);
          float opaque=min(.999,uCover*1.096+uWeather.x*.164);
          sky=mix(sky,storm,opaque);
        }
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    scene,
    false,
    false,
  )
  skyDome.frustumCulled = false
  skyDome.renderOrder = 5
  return region(elevations, landClasses, uniforms)
}
export const times = ['Morning', 'Noon', 'Golden hour', 'Twilight', 'Night']
// Direction, sunlight, direct strength, skylight, bounce, ambient strength, sky, horizon, radiance, haze, night factor.
const profiles = [
  [
    [0.93, 0.52, -0.24],
    0xffe4ba,
    3.05,
    0xc9deff,
    0xc9b59f,
    1.28,
    0x3582ce,
    0xffedce,
    0xffde94,
    0xc6dce6,
    0,
  ],
  [
    [0.32, 0.91, 0.52],
    0xfff2da,
    3.15,
    0xd4e7ff,
    0xd5c8ab,
    1.62,
    0x216bc3,
    0xb7e4f6,
    0xfff3cc,
    0xbcdcec,
    0,
  ],
  [
    [-0.87, 0.47, 0.35],
    0xffd496,
    3.76,
    0xc8dcff,
    0xd1b6a5,
    1.13,
    0x1e6fbd,
    0xffdfad,
    0xffb250,
    0xffdfba,
    0,
  ],
  [
    [-0.98, 0.126, 0.15],
    0xff9960,
    1.63,
    0xbac7ff,
    0xde9fa8,
    1.1,
    0x3c4887,
    0xff9374,
    0xff6f3c,
    0xb99ca7,
    0.46,
  ],
  [
    [0.48, 0.65, -0.57],
    0xbbd8ff,
    0.44,
    0x829fea,
    0x927f91,
    0.67,
    0x0e1e40,
    0x413e64,
    0x526291,
    0x454e70,
    1,
  ],
]
export function lighting(t, inside = false) {
  daylightUniforms.uOutside.value = !inside
  const a = profiles[Math.floor(t) % 5],
    b = profiles[(Math.floor(t) + 1) % 5],
    f = t % 1
  const col = (i) => C(a[i]).lerp(C(b[i]), f)
  sunDir.value
    .set(...a[0])
    .lerp(new V(...b[0]), f)
    .normalize()
  sun.color.copy(col(1))
  sun.intensity = mix(a[2], b[2], f)
  hemi.color.copy(col(3))
  hemi.groundColor.copy(col(4))
  hemi.intensity = mix(a[5], b[5], f)
  zenith.value.copy(col(6))
  horizon.value.copy(col(7))
  glow.value.copy(col(8))
  haze.value.copy(col(9))
  night.value = mix(a[10], b[10], f)
  const c = inside ? 0 : cover.value
  const { x: mist, y: rain, z: snow } = conditions.value
  const dusk = night.value
  sun.intensity *= 1 - 0.872 * c
  hemi.intensity *= 1 + 0.163 * c
  hemi.color.lerp(C(0xc9daf1), c * (1 - 0.77 * dusk))
  hemi.groundColor.lerp(C(0xaab5bb), c * (1 - 0.86 * dusk))
  glow.value.multiplyScalar(1 - 0.723 * c)
  haze.value.lerp(C(0xa5b2c1).multiplyScalar((1 + 0.219 * snow) * (1 - dusk * 0.941)), c)
  sunThroughClouds(t, glow.value, cover.value)
  scene.fog.color.copy(haze.value)
  airUniforms.uAirGlow.value.copy(glow.value)
  airUniforms.uAirMist.value = inside ? 0 : 0.0147 * mist + 0.0034 * rain + 0.0056 * snow
  scene.fog.density = 0.00152 + 0.00055 * dusk + airUniforms.uAirMist.value
}
export function shadowFocus(x, y, z) {
  sun.target.position.set(Math.round(x / 3) * 3, Math.round(y), Math.round(z / 3) * 3)
  sun.position.copy(sun.target.position).addScaledVector(sunDir.value, 160)
}
