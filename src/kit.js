import { airUniforms, airShader } from './air.js'
import { cloudUniforms, cloudShader } from './clouds.js'
import { daylightUniforms, sampleSky } from './daylight.js'
import { fixture } from './lamps.js'
import { addLight, indoorUniforms, irradiance } from './illumination.js'
import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import earcut from 'earcut'
import { block, floor, floorAt, overhang, lowCeiling, walkSurface, railBarrier } from './space.js'

export const TAU = Math.PI * 2,
  PI = Math.PI
export const V = T.Vector3
export const C = (hex) => new T.Color(hex)
let seed = 1965
export function seedFor(name) {
  seed = 1965
  for (let i = 0; i < name.length; i++) seed = Math.imul(seed ^ name.charCodeAt(i), 16777619) >>> 0
}
export const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const rand = (a, b) => a + random() * (b - a)
export const pick = (a) => a[Math.floor(random() * a.length)]
export const tint = (color, scale) => C(color).multiplyScalar(scale)
export const scene = new T.Scene()
export const climate = { value: new V() },
  followDistance = { value: 0 },
  breeze = { value: 0 },
  time = { value: 0 },
  night = { value: 0 },
  sunDir = { value: new V() },
  haze = { value: new T.Color() }
const mats = {},
  geos = {},
  groups = new Map()
const cube = new T.BoxGeometry(),
  transform = new T.Object3D()
export const stone = 0xc9bdae,
  lightStone = 0xe1d5c1,
  metal = 0x393e41,
  glass = 0x36505b,
  timber = 0x986044
export function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export const noise = canvasMap(256, 256, (ctx, w, h) => {
  const img = ctx.createImageData(w, h)
  for (let i = 0; i < img.data.length; i += 4) {
    for (let j = 0; j < 3; j++) img.data[i + j] = random() * 255
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
})
noise.wrapS = noise.wrapT = T.RepeatWrapping
noise.colorSpace = T.NoColorSpace
// Open a tapered sightline through foreground plants, from the lens to
// the player's silhouette. Dither its edges so leaves still write depth.
const thinFoliage = `
  if (uFollowDistance > 0. && vViewPosition.z < uFollowDistance + .25) {
    float t = min(vViewPosition.z / uFollowDistance, 1.);
    vec2 radii = mix(vec2(.38),vec2(1.25,1.69),t);
    vec2 offset = vViewPosition.xy - vec2(0.,.31*t);
    float keep = smoothstep(.81,1.3,length(offset/radii));
    keep = max(keep,smoothstep(.03,.25,vViewPosition.z-uFollowDistance));
    float pattern = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if (pattern >= keep) discard;
  }
`

// Material detail is evaluated in metres so adjacent pieces share the same grain.
function finish(type, code, params = {}) {
  const room = [
    'inside',
    'plaster',
    'oak',
    'carpet',
    'fabric',
    'parquet',
    'vinyl',
    'acoustic',
    'curtain',
    'chalk',
    'terrazzo',
    'quarry',
    'aqTile',
    'cast',
    'veneer',
    'frosted',
    'upholstery',
    'shell',
    'birch',
    'polymer',
    'washWall',
    'boardEnamel',
    'screed',
  ].includes(type)
  const field =
    !room && !['lit', 'inside', 'display', 'clearRail', 'blocks', 'mallGlass', 'skylight'].includes(type)
  const organic = ['shrub', 'spray', 'petal', 'leaf', 'drift'].includes(type)
  const foliage = (organic && type !== 'drift') || type === 'bark'
  const mat = new T.MeshLambertMaterial(params)
  mat.name = type
  mat.customProgramCacheKey = () => type
  mat.onBeforeCompile = (s) => {
    if (room) Object.assign(s.uniforms, indoorUniforms)
    if (type === 'glass') Object.assign(s.uniforms, cloudUniforms)
    if (type === 'auto') s.uniforms.uOvercast = cloudUniforms.uOvercast
    if (field) Object.assign(s.uniforms, daylightUniforms, airUniforms)
    if (organic) s.uniforms.uClimate = climate
    if (foliage) s.uniforms.uFollowDistance = followDistance
    Object.assign(s.uniforms, {
      uNoise: { value: noise },
      uTime: time,
      uNight: night,
      uSun: sunDir,
      uHaze: haze,
    })
    s.vertexShader =
      'varying vec3 vSite; varying vec3 vAxis;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 siteP=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        siteP=instanceMatrix*siteP;
      #endif
      vSite=(modelMatrix*siteP).xyz;
      vAxis=inverseTransformDirection(transformedNormal,viewMatrix);
      #include <project_vertex>`,
      )
    if (type === 'washWall') {
      s.vertexShader =
        'varying vec2 vLampOffset;\n' +
        s.vertexShader.replace(
          'vSite=(modelMatrix*siteP).xyz;',
          `
        vSite=(modelMatrix*siteP).xyz;
        vLampOffset=vec2(position.x*length(instanceMatrix[0].xyz),(.5-position.y)*length(instanceMatrix[1].xyz));`,
        )
      s.fragmentShader = 'varying vec2 vLampOffset;\n' + s.fragmentShader
    }
    s.fragmentShader =
      `${organic ? 'uniform vec3 uClimate;' : ''}
    ${room ? 'uniform sampler2D uPlan, uRoom;uniform vec4 uExtent, uPane, uFrame, uDayBeam;uniform vec2 uBars;' : ''}
uniform sampler2D uNoise;uniform float uTime,uNight;uniform vec3 uSun,uHaze;
    varying vec3 vSite; varying vec3 vAxis;
    ${foliage ? 'uniform float uFollowDistance;' : ''}
    ${field ? sampleSky + airShader : ''}
    ${type === 'glass' ? cloudShader : type === 'auto' ? 'uniform float uOvercast;' : ''}
    float gridline(vec2 p,float px){
      vec2 fw=max(fwidth(p),vec2(.0001));
      vec2 edge=abs(fract(p+.5)-.5);
      vec2 v=(1.-smoothstep(vec2(px*.35),vec2(px)+fw,edge))*clamp(vec2(px*2.)/fw,0.,1.);
      return max(v.x,v.y);
    }
    ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      ${foliage ? thinFoliage : ''}
      vec3 P=vSite; vec3 N=normalize(vAxis); vec3 A=abs(N);
      vec2 uvM=A.y>.7?P.xz:vec2(A.x>A.z?P.z:P.x,P.y);
      ${
        field
          ? `
      vec3 surfaceNormal=gl_FrontFacing?N:-N;
      float shelter=skyLoss(P,surfaceNormal);
      float blocked=shelter*(.551+.223*max(0.,surfaceNormal.y))*(1.-.447*uNight);
      outgoingLight-=reflectedLight.indirectDiffuse*blocked*vec3(.903,.974,1.042);
      `
          : ''
      }
      ${code}
      ${field && ['glass', 'doorGlass', 'soffit', 'shrub', 'leaf', 'elevation'].includes(type) ? 'outgoingLight*=1.-.393*shelter*(1.-uNight*.84);' : ''}
      ${
        organic
          ? `
        if(uClimate.z>.001){
          float clump=texture2D(uNoise,P.xz*.047+P.y*.038).r;
          float load=smoothstep(.271,.94,N.y*.416+clump*.524+.312);
          vec3 snow=vec3(.508,.593,.643)*(.643+.444*clump+.21*N.y)*(1.-uNight*.847);
          outgoingLight=mix(outgoingLight,snow,uClimate.z*load*.917);
        }
      `
          : ''
      }
      ${room ? irradiance(type) : ''}
      #include <opaque_fragment>`,
      )
    if (field)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <fog_fragment>',
        'gl_FragColor.rgb=aerial(gl_FragColor.rgb,vSite);',
      )
  }
  mats[type] = mat
  return mat
}
finish('plain', '')
finish('seat', '')
finish(
  'auto',
  `
  vec3 Vref=normalize(P-cameraPosition);
  float fres=pow(1.-abs(dot(Vref,N)),3.);
  vec3 ray=reflect(Vref,N);
  outgoingLight+=vec3(.26,.3,.35)*(fres*.39+.12)*smoothstep(.07,.45,ray.y)*(1.-uNight);
  outgoingLight+=vec3(.984,.833,.659)*pow(max(0.,dot(ray,uSun)),86.)*(1.-uNight)*(1.-uOvercast);
`,
)
finish('trim', '')
finish('clearRail', `outgoingLight=diffuseColor.rgb*.78+outgoingLight*.283;`, {
  transparent: true,
  opacity: 0.233,
  depthWrite: false,
})
finish(
  'basin',
  `
  vec2 drift=P.xz*vec2(.029,.032);
  vec2 ripples=texture2D(uNoise,drift*.31+vec2(.002,-.001)*uTime).rg-.5;
  float s=texture2D(uNoise,drift*.49+ripples*.017).g;
  float t=texture2D(uNoise,drift*.39-ripples*.019).b;
  float caustic=1.-smoothstep(.005,.069,abs(s-t));
  outgoingLight*=.799+.125*s+.271*caustic*(1.-uNight);
`,
)
finish(
  'blocks',
  `
  vec2 pane=uvM*vec2(2.89,2.89);
  float a=texture2D(uNoise,(floor(pane)+.5)/256.).b;
  float t=gridline(pane,.023);
  float sky=smoothstep(2.,9.64,P.y);
  outgoingLight=mix(diffuseColor.rgb*vec3(.88,.976,1.04),vec3(1.42,1.448,1.62),sky)*(.76+.368*a-.45*t);
`,
)
finish(
  'soffit',
  `
  vec2 p=P.xz*vec2(1.58,.0324);
  float grain=texture2D(uNoise,p).g+texture2D(uNoise,p*.232).r;
  outgoingLight=diffuseColor.rgb*(.435+.204*grain)*(1.-uNight*.73);
`,
)
finish(
  'stone',
  `
  vec3 grit=texture2D(uNoise,uvM*.39).rgb-.5;
  float mottling=texture2D(uNoise,uvM*vec2(.012,.002)).r-.5;
  float seam=gridline(uvM/vec2(2.45,1.22),.0025);
  outgoingLight*=1.+dot(grit,vec3(.16,.10,.09))+.092*mottling-.16*seam;
`,
)
finish(
  'aggregate',
  `
  vec3 grit=texture2D(uNoise,uvM*.402).rgb-.5;
  vec3 band=texture2D(uNoise,uvM*vec2(.04,.0019)).rgb-.5;
  float seam=gridline(uvM/vec2(3.048,1.202),.0016);
  outgoingLight*=.986+dot(grit,vec3(.294,.227,.152))+.101*band.r+.083*band.b-.151*seam;
  outgoingLight*=1.-.075*smoothstep(.0,.21,max(.0,.21-abs(P.y-2.08)));
`,
)
finish(
  'siding',
  `
  float t=P.y*15.67;
  float profile=1.-smoothstep(.16,.92,fwidth(t));
  float flute=cos(6.28318*t);
  outgoingLight*=vec3(.973+profile*(.086*flute-.106*smoothstep(.55,.97,-flute)));
  outgoingLight*=.956+.084*texture2D(uNoise,P.xz*.076).r;
`,
)
finish(
  'granite',
  `
  vec2 uv=vec2(P.x+P.y*.519,P.z*.724+P.y*1.16);
  vec3 grain=texture2D(uNoise,uv*.362).rgb-.5;
  float streak=texture2D(uNoise,uv*.045).g;
  float base=smoothstep(-.05,.19+.18*grain.g,P.y);
  outgoingLight*=.907+dot(grain,vec3(.57,.34,.166))+.341*(streak-.26);
  outgoingLight*=mix(vec3(.23,.27,.184),vec3(1.),base);
`,
)
finish(
  'tile',
  `
  vec2 uv=uvM*vec2(1.6,1.6);
  float variation=texture2D(uNoise,(floor(uv)+.5)/256.).g-.5;
  outgoingLight*=1.+.16*variation-.32*gridline(uv,.01)+.1*(texture2D(uNoise,uvM*.64).r-.5);
`,
)
finish(
  'sedum',
  `
  vec2 q=P.xz;
  vec3 field=texture2D(uNoise,q*.00143).rgb;
  vec3 clump=texture2D(uNoise,q*.0082).bgr;
  vec3 leaf=texture2D(uNoise,q*.0607).rgb;
  float sunburn=smoothstep(.35,.77,dot(field,vec3(.32,.18,.34))+.24*clump.r);
  vec3 pigment=mix(vec3(.789,1.181,.607),vec3(1.18,.745,.563),sunburn);
  float stone=smoothstep(.616,.819,clump.r*.58+leaf.b*.32+field.g*.21);
  outgoingLight*=mix(pigment,vec3(1.62,1.536,1.43),stone)*(.424+.31*field.r+.407*clump.g+.401*leaf.r);
`,
)
finish(
  'lawn',
  `
  // Treat neutral pavement separately from the colour of the turf.
  float grass=smoothstep(.014,.073,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
  vec3 rough=texture2D(uNoise,uvM*vec2(.306,.695)).rgb-.5;
  vec3 fleck=texture2D(uNoise,uvM*.042).rgb-.5;
  vec3 sodNoise=texture2D(uNoise,uvM*.00116).rgb-.5;
  vec3 broad=texture2D(uNoise,uvM*.00025).rgb-.5;
  float stripe=sin((uvM.x+.079*uvM.y+.182*broad.x)*2.151);
  float straw=smoothstep(.091,.393,.66*sodNoise.g+.36*fleck.r+.384*rough.r+.241*broad.r);
  vec3 pigment=mix(vec3(.916,.962,1.066),vec3(1.294,1.037,.898),straw);
  float cut=.919+.217*broad.g+.159*sodNoise.g+.231*fleck.r+dot(rough,vec3(.376,.328,.201));
  vec3 view=normalize(cameraPosition-P);
  float rim=pow(1.-clamp(dot(N,view),0.,1.),3.);
  float grain=(smoothstep(-.36,.36,stripe)-.5)*.062;
  vec3 turf=pigment*max(.27,cut+grain);
  outgoingLight*=mix(vec3(1.),turf,grass);
  outgoingLight+=diffuseColor.rgb*rim*(.086+.071*fleck.g+.048*stripe)*grass*(1.-uNight);
`,
)
finish(
  'skylight',
  `
  float fade=1.-abs(dot(normalize(P-cameraPosition),N));
  outgoingLight=mix(diffuseColor.rgb*.78*uHaze,outgoingLight,.28)*(1.-uNight*.51);
  diffuseColor.a=clamp(.21+.24*fade,.18,.5);
`,
  { transparent: true, opacity: 0.282, depthWrite: false },
)
finish(
  'cedar',
  `
  vec2 side=vec2(A.x>A.z?P.z:P.x,P.y);
  float grain=texture2D(uNoise,side*vec2(.044,.689)).b;
  outgoingLight*=.794+.34*grain;
`,
)
finish(
  'plaza',
  `
  vec2 uv=uvM/vec2(.31,.619);
  vec3 v=texture2D(uNoise,(floor(uv)+.5)/256.).rgb;
  float strip=gridline((uvM-vec2(.4,0.))/vec2(6.23,5.73),.027);
  float accent=smoothstep(.859,.891,v.b);
  float variation=mix(.79+.34*v.r,.47+.227*v.g,accent);
  outgoingLight*=mix(variation,.704,strip)*(1.-.32*gridline(uv,.013))*(.94+.12*texture2D(uNoise,uvM*.5).r);
`,
)
finish(
  'doorGlass',
  `
  vec3 view=normalize(P-cameraPosition);
  vec3 ray=reflect(view,N);
  float fres=pow(1.-abs(dot(view,N)),3.);
  vec3 glassColor=mix(vec3(.024,.047,.063),uHaze*vec3(.142,.217,.295),smoothstep(-.34,.57,ray.y));
  outgoingLight=outgoingLight*.163+glassColor*(.715+fres*.45)*(1.-uNight*.78)+vec3(.124,.094,.061)*uNight;
`,
)
finish(
  'glass',
  `
  vec3 view=normalize(P-cameraPosition);
  vec3 ray=reflect(view,N);
  vec2 pane=uvM*vec2(.56,.285)+vec2(0.,.027);
  vec2 panel=floor(pane);
  vec3 n=texture2D(uNoise,(panel+.5)/256.).rgb;
  float fres=pow(1.-abs(dot(view,N)),3.);
  float sky=smoothstep(-.185,.47,ray.y+.064*n.r);
  vec4 billows=cumulus(ray,2.8);
  vec3 clear=uHaze*mix(vec3(.478,.575,.681),vec3(.117,.331,.768),smoothstep(.01,.56,ray.y));
  vec3 windowSky=clear*(1.-billows.a)+billows.rgb*.706;
  windowSky=mix(windowSky,uHaze*.476,uOvercast);
  vec3 reflected=mix(vec3(.031,.064,.098),windowSky,sky);
  reflected*=.197+.239*n.g+fres*.321;
  vec2 inner=fract(pane+vec2(.22*dot(view,vec3(N.z,0.,-N.x)),view.y*.21));
  float shutter=step(.7,n.b)*step(.47+n.g*.38,inner.y);
  float edge=1.-.38*gridline(pane,.009);
  float blind=1.-.25*gridline(vec2(uvM.y*14.,.5),.12);
  vec3 room=mix(vec3(.032,.056,.069),vec3(.215,.233,.223)*blind,shutter);
  float hall=smoothstep(.46,.59,n.r);
  float ceiling=step(.717,inner.y)*step(inner.y,.753)*step(abs(inner.x-.5),.294);
  float lit=hall*(.174+.45*inner.y+.23*ceiling)*(.58+.5*n.g);
  vec3 tone=mix(vec3(1.,.592,.239),vec3(1.,.901,.74),n.b);
  outgoingLight=(outgoingLight*.197+(reflected+.318*room)*(1.-uNight*.846)+tone*uNight*lit*blind)*edge;
  outgoingLight+=vec3(1.9,1.12,.61)*pow(max(dot(ray,uSun),0.),156.)*(1.-uNight)*(1.-uOvercast*.927)*(1.-billows.a*.832);
`,
)
finish('inside', `outgoingLight=diffuseColor.rgb*.81+outgoingLight*.26;`)
finish('lit', `outgoingLight=diffuseColor.rgb*(1.5+2.*uNight);`)
finish(
  'shrub',
  `
  vec3 grain=texture2D(uNoise,uvM*.426).rgb-.5;
  float shade=texture2D(uNoise,uvM*.0123).g;
  outgoingLight+=diffuseColor.rgb*(.12+.188*shade)*(1.-.928*uNight);
  outgoingLight*=.95+dot(grain,vec3(.713,.33,.281))+.119*N.y;
`,
)
finish('bark', `outgoingLight*=.82+.36*texture2D(uNoise,uvM*vec2(.29,.033)).r;`)
finish(
  'leaf',
  `outgoingLight+=diffuseColor.rgb*(.13+.09*max(dot(uSun,normalize(P-cameraPosition)),0.))*(1.-uNight);`,
  { flatShading: true },
)
export const mat = (name) => mats[name]
export function addMesh(geo, material, parent = scene, cast = true, receive = true) {
  const m = new T.Mesh(geo, material)
  m.castShadow = cast
  m.receiveShadow = receive
  parent.add(m)
  return m
}
let region = 'out'
export function layer(s) {
  region = s
}
export const layers = new Map()
let scope = null
export function bindRoom(node) {
  scope = node
}
export function group(s) {
  if (scope && s === 'indoors') return scope
  if (!layers.has(s)) {
    let g = new T.Group()
    g.name = s
    scene.add(g)
    layers.set(s, g)
  }
  return layers.get(s)
}
// Keep tiny geometry local. Omitting ground litter half a kilometre
// away also culls it from reflection and shadow passes.
const rangeGroups = [],
  shrubGroups = [],
  buildingGroups = [],
  signRanges = [],
  eye = new T.Vector3()
const cutoffs = {
  trim: 78,
  auto: 316,
  seat: 139,
  petal: 72,
  drift: 36,
  spray: 149,
  bark: 215,
  shade: 174,
  leaf: 315,
}
let rangeQuality
export function detailRange(x, y, z, quality) {
  if (rangeQuality === quality && (eye.x - x) ** 2 + (eye.y - y) ** 2 + (eye.z - z) ** 2 < 0.25) return
  rangeQuality = quality
  const factor = quality === 'Performance' ? 0.71 : quality === 'High' ? 1.32 : 1
  eye.set(x, y, z)
  // Most lettering is too small to read at distance. Big signs and field
  // markings remain visible longer than labels above a single doorway.
  for (const { mesh, range } of signRanges)
    mesh.visible = mesh.position.distanceToSquared(eye) < (range * factor) ** 2
  for (const { mesh, base, middle, full } of buildingGroups) {
    // Use the nearest point of the block, including its roof when flying.
    // Vary only the number of instances drawn, never their GPU buffers.
    const distance = mesh.boundingBox.distanceToPoint(eye)
    mesh.count = distance < 96 * factor ? full : distance < 225 * factor ? middle : base
    mesh.visible = mesh.count > 0
  }
  // Small hedge sprays fall below a few screen pixels in distant views.
  // Keep the clipped hedge itself at full detail at every distance.
  for (const [m, near, far] of shrubGroups) {
    const { center: p, radius } = m.boundingSphere
    const low = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 > (39 * factor + radius) ** 2
    m.geometry = low ? far : near
  }
  for (const [m, r] of rangeGroups) {
    const { center: p, radius } = m.boundingSphere
    m.visible = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < (r * factor + radius) ** 2
  }
}
// Keep exterior walls and glass in the first section of a batch. Ledges
// and mullions come next, followed by narrow rails, vents and joinery.
// The second-largest dimension distinguishes a thin wall from a thin rod.
function detailTier(geo, material) {
  if (region === 'indoors' || region === 'guide' || material !== 'plain') return 0
  const { x, y, z } = transform.scale
  if (geo === cube) {
    const width = Math.max(Math.min(x, y), Math.min(x, z), Math.min(y, z))
    if (width < 0.19) return 2
    if (width < 0.34) return 1
  } else if (geo.type === 'CylinderGeometry') {
    // Long supports under flags and light fixtures belong to the silhouette.
    if (y > 4.5) return 0
    if (x < 0.052) return 2
    if (x < 0.105) return 1
  }
  return 0
}

function batch(geo, material, color, tier = detailTier(geo, material)) {
  let { x, z } = transform.position
  if (material === 'lit' && region !== 'indoors' && region !== 'guide') {
    const { x: w, z: d } = transform.scale
    fixture(x, transform.position.y, z, Math.max(w, d))
  }
  if (region === 'indoors' && material === 'lit' && transform.position.y > 2.32) {
    const { x: w, z: d } = transform.scale
    const bulb = w < 0.156 && d < 0.156
    addLight(
      x,
      z,
      2.23 + w * 0.53,
      2.23 + d * 0.53,
      bulb ? 0.574 : w * d > 0.21 ? 1.04 : 0.621,
      transform.rotation.y,
      1,
      w,
      d,
    )
  }
  const grid = scope
    ? 0
    : region === 'indoors'
      ? 36
      : material === 'petal' || material === 'drift' || material === 'shrub'
        ? 32
        : cutoffs[material]
          ? 80
          : geo === cube && (material === 'plain' || material === 'stone') && region !== 'guide'
            ? 112
            : region === 'out'
              ? 168
              : 0
  const offset = region === 'indoors' ? 8 : grid / 2
  const tile = grid ? Math.floor((x + offset) / grid) + ':' + Math.floor((z + offset) / grid) : ''
  const id = region + ':' + (scope ? scope.uuid : tile) + ':' + geo.id + ':' + material
  if (!groups.has(id)) groups.set(id, { geo, material, region, scope, tiers: [] })
  const bucket = groups.get(id)
  if (material === 'bark' && transform.scale.x > 0.042) bucket.hasTrunks = true
  const data = (bucket.tiers[tier] ??= { values: [], colors: [] })
  transform.updateMatrix()
  data.values.push(...transform.matrix.elements)
  const c = color?.isColor ? color : C(color)
  data.colors.push(c.r, c.g, c.b)
}
export function flush() {
  rangeQuality = undefined
  for (const { geo, material, region, scope: owner, tiers, hasTrunks } of groups.values()) {
    const base = (tiers[0]?.values.length ?? 0) / 16
    const middle = base + (tiers[1]?.values.length ?? 0) / 16
    const full = middle + (tiers[2]?.values.length ?? 0) / 16
    const m = new T.InstancedMesh(geo, mat(material), full)
    // These exterior batches already store world transforms per instance.
    // Their container meshes stay at the origin throughout the walk.
    if (!owner && region !== 'indoors' && region !== 'guide') {
      m.matrixAutoUpdate = false
      m.matrixWorldAutoUpdate = false
    }
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(full * 3), 3)
    let start = 0
    for (const tier of tiers) {
      if (!tier) continue
      m.instanceMatrix.array.set(tier.values, start * 16)
      m.instanceColor.array.set(tier.colors, start * 3)
      start += tier.values.length / 16
    }
    if (full > base) {
      m.computeBoundingBox()
      buildingGroups.push({ mesh: m, base, middle, full })
    }
    m.castShadow =
      material !== 'lit' && material !== 'inside' && material !== 'skylight' && material !== 'shade'
    m.receiveShadow = material !== 'lit'
    if (material === 'petal' || material === 'drift') m.castShadow = false
    m.computeBoundingSphere()
    ;(owner || group(region)).add(m)
    if (material === 'shrub' && geo.type === 'IcosahedronGeometry' && geo.parameters.detail === 1) {
      const distant = (geos.coarseHedge ??= new T.IcosahedronGeometry(1.097, 0))
      shrubGroups.push([m, geo, distant])
    }
    if (region !== 'indoors' && cutoffs[material]) {
      // Keep trunks under distant crowns after the small twigs disappear.
      const twigs = material === 'bark' && !hasTrunks
      rangeGroups.push([m, twigs ? 84 : cutoffs[material]])
    }
  }
  groups.clear()
}
export function shape(
  geo,
  x,
  y,
  z,
  w,
  h,
  d,
  color,
  material = 'plain',
  yaw = 0,
  pitch = 0,
  roll = 0,
  tier,
) {
  transform.position.set(x, y, z)
  transform.scale.set(w, h, d)
  transform.rotation.set(pitch, yaw, roll, 'YXZ')
  batch(geo, material, color, tier)
}
// The underlying building shell already includes its windows and roof.
export function facadeTrim(x, y, z, w, h, d, color, material, yaw) {
  shape(cube, x, y, z, w, h, d, color, material, yaw, 0, 0, 1)
}
export function box(x, y, z, w, h, d, color = stone, material = 'stone', yaw = 0, pitch = 0, roll = 0) {
  shape(cube, x, y, z, w, h, d, color, material, yaw, pitch, roll)
  // Broad horizontal panels in the outdoor architecture include the
  // underside of arcades, entrance canopies and raised corridors.
  const overhead = w >= 1 && d >= 1 && w * d >= 4 && h >= 0.025
  if (overhead && region !== 'indoors' && !scope && !pitch && !roll) overhang(x, y, z, w, h, d, yaw)
}
export function wall(x, y, z, w, h, d, color = stone, material = 'stone', yaw = 0) {
  shape(cube, x, y, z, w, h, d, color, material, yaw)
  block(x, y, z, w, h, d, yaw)
}
export function slab(x, y, z, w, d, color = stone, material = 'tile', thick = 0.24, options) {
  shape(cube, x, y - thick / 2, z, w, thick, d, color, material)
  floor(x, z, w, d, y, 0, 0, thick, options)
}
// Sloping slabs share their end heights with the walking surface.
export function incline(x1, x2, z, y1, y2, depth, color, material = 'stone') {
  const x = (x1 + x2) / 2,
    w = x2 - x1,
    y = (y1 + y2) / 2,
    angle = Math.atan2(y2 - y1, w)
  floor(x, z, w, depth, y, (y2 - y1) / w, 0, 0.26)
  box(x, y - 0.13, z, w / Math.cos(angle), 0.26, depth, color, material, 0, 0, angle)
}
export function cyl(x, y, z, rt, rb, h, c, m = 'plain', n = 10, yaw = 0, pitch = 0, roll = 0) {
  const s = Math.max(rt, rb),
    a = rt / s,
    b = rb / s,
    id = 'c' + [a, b, n].join(':')
  shape((geos[id] ??= new T.CylinderGeometry(a, b, 1, n)), x, y, z, s, h, s, c, m, yaw, pitch, roll)
}
export function beam(a, b, r, c = metal, m = 'plain', r2 = r, n = 7) {
  const v = new V(...b).sub(new V(...a)),
    s = Math.max(r, r2)
  // Avoid a new geometry for every twig produced by floating point ratios.
  const a0 = Math.round((r2 / s) * 128) / 128,
    b0 = Math.round((r / s) * 128) / 128
  const id = 'c' + [a0, b0, n].join(':')
  transform.position.set(...a).addScaledVector(v, 0.5)
  transform.scale.set(s, v.length(), s)
  transform.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize())
  batch((geos[id] ??= new T.CylinderGeometry(a0, b0, 1, n)), m, c)
}
export function handrail(a, b, radius, color = metal) {
  beam(a, b, radius, color)
  railBarrier(a, b, 2 * radius)
}
export function guardrail(points, color, cap = metal) {
  for (let j = 1; j < points.length; j++) {
    const [x, y, z] = points[j - 1]
    const [u, end, v] = points[j]
    const n = Math.ceil(Math.hypot(u - x, v - z) / 1.45)
    for (let i = j === 1 ? 0 : 1; i <= n; i++) {
      const t = i / n
      const a = x + (u - x) * t,
        b = z + (v - z) * t
      // The ground can dip below a straight run of fence.
      const base = y + (end - y) * t
      const height = 1.08 + Math.max(0, base - floorAt(a, b))
      cyl(a, base + 1.06 - height / 2, b, 0.033, 0.033, height, color)
    }
    handrail([x, y + 1.06, z], [u, end + 1.06, v], 0.04, cap)
    for (const rise of [0.19, 0.48, 0.77]) beam([x, y + rise, z], [u, end + rise, v], 0.024, color)
  }
}
export function blob(x, y, z, w, h, d, c, m = 'leaf', detail = 0, yaw = 0, pitch = 0, roll = 0) {
  if (!geos['b' + detail]) {
    const g = new T.IcosahedronGeometry(1, detail)
    // The smooth polyhedra share normals. Reuse their vertices on the GPU.
    geos['b' + detail] = detail ? mergeVertices(g) : g
  }
  shape(geos['b' + detail], x, y, z, w, h, d, c, m, yaw, pitch, roll)
}
export function geometry(points, idx, colors, uv) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  if (idx) g.setIndex(idx)
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
export function polygon(rings, y, c, m = 'plain', height = 0) {
  const coords = rings.flat(),
    holes = []
  let count = 0
  for (const ring of rings.slice(0, -1)) {
    count += ring.length
    holes.push(count)
  }
  const idx = earcut(coords.flat(), holes, 2),
    pos = coords.flatMap(([x, z]) => [x, typeof y === 'function' ? y(x, z) : y, z])
  if (height) {
    let i = 0
    for (const ring of rings) {
      for (let k = 0; k < ring.length; k++) {
        const [x, z] = ring[k],
          [a, b] = ring[(k + 1) % ring.length],
          j = pos.length / 3
        const start = pos[3 * (i + k) + 1],
          end = pos[3 * (i + ((k + 1) % ring.length)) + 1]
        pos.push(x, start, z, a, end, b, x, start - height, z, a, end - height, b)
        idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
      }
      i += ring.length
    }
  }
  return surfaceMesh(pos, idx, c, m)
}

// A floor switch replaces the geometry, but the plaster, carpet and
// other finishes stay the same. Keep one program per finish and carry
// each room's colour on its vertices.
const surfaceMaterials = new Map()
export function surfaceMesh(pos, idx, color, finish) {
  const base = mat(finish)
  if (!surfaceMaterials.has(base)) {
    const material = base.clone()
    material.onBeforeCompile = base.onBeforeCompile
    material.customProgramCacheKey = base.customProgramCacheKey
    material.side = T.DoubleSide
    material.vertexColors = true
    material.userData.shared = true
    surfaceMaterials.set(base, material)
  }
  const tint = C(color)
  const colors = new Float32Array(pos.length)
  for (let i = 0; i < pos.length; i += 3) tint.toArray(colors, i)
  const g = geometry(pos, idx)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return addMesh(g, surfaceMaterials.get(base), group(region))
}
const outsideSigns = new Map(),
  floorSigns = new Map()
export function sign(
  text,
  x,
  y,
  z,
  w,
  h,
  yaw = 0,
  bg = '#273036',
  fg = '#fff',
  font = 'bold',
  lit = true,
) {
  const local = region === 'indoors'
  const signs = local ? floorSigns : outsideSigns
  const id = [text, w / h, bg, fg, font, lit].join('|')
  if (!signs.has(id)) {
    const width = Math.min(local ? 768 : 1536, Math.max(160, Math.round(((local ? 85 : 156) * w) / h)))
    const map = canvasMap(width, Math.round((width * h) / w), (ctx, a, b) => {
      if (bg) {
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, a, b)
      }
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = fg
      ctx.font = font + ' ' + Math.round(b * 0.66) + 'px Arial, sans-serif'
      ctx.fillText(text, a / 2, b * 0.54, a * 0.9)
    })
    const material = new (lit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({
      map,
      transparent: !bg,
      alphaTest: 0.08,
    })
    material.userData.shared = true
    signs.set(id, material)
  }
  const mesh = addMesh(new T.PlaneGeometry(w, h), signs.get(id), group(region), false, !lit)
  mesh.rotation.y = yaw
  mesh.position.set(x, y, z)
  if (!local && region !== 'guide') signRanges.push({ mesh, range: Math.max(65, w * 65, h * 120) })
  return mesh
}
const shadeMat = new T.MeshBasicMaterial({
  map: canvasMap(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    g.addColorStop(0, '#16111caa')
    g.addColorStop(0.6, '#16111c55')
    g.addColorStop(1, '#16111c00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }),
  transparent: true,
  depthWrite: false,
  opacity: 0.72,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
})
mats.shade = shadeMat
const flat = new T.PlaneGeometry()
const groundPlane = flat.clone().rotateX(-PI / 2)
export function spot(x, y, z, w, d, yaw = 0, pitch = 0, roll = 0) {
  shape(groundPlane, x, y + 0.014, z, w, 1, d, 0xffffff, 'shade', yaw, pitch, roll)
}
export function stair(
  x,
  z,
  y1,
  y2,
  length,
  width,
  axis = 'x',
  n = Math.ceil(Math.abs(y2 - y1) / 0.16),
  color = stone,
  finish = 'stone',
  yaw = 0,
) {
  const along = axis === 'x',
    dx = along ? Math.cos(yaw) : Math.sin(yaw),
    dz = along ? -Math.sin(yaw) : Math.cos(yaw),
    step = length / n,
    rise = (y2 - y1) / n,
    w = along ? step : width,
    d = along ? width : step,
    h = Math.abs(rise) + 0.22
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * step - length / 2,
      top = y1 + rise * i + Math.max(rise, 0),
      cx = x + u * dx,
      cy = top - h / 2,
      cz = z + u * dz
    shape(cube, cx, cy, cz, w, h, d, color, finish, yaw)
    // Each tread is too narrow for the automatic canopy check. Stop a
    // jump and the trailing camera at its underside when walking below.
    lowCeiling(cx, cy, cz, w, h, d, yaw)
    box(cx, top - 0.042, cz, w + (along ? 0.005 : 0), 0.039, d + (along ? 0 : 0.005), 0x71685e, 'plain', yaw)
  }
  // Use the actual rotated tread footprint, including at diagonal
  // landings where the bounding rectangle extends onto the lawn.
  const spanX = Math.abs(dx) * length + Math.abs(dz) * width
  const spanZ = Math.abs(dz) * length + Math.abs(dx) * width
  walkSurface(x, z, spanX, spanZ, (a, b) => {
    const distance = (a - x) * dx + (b - z) * dz + length / 2
    if (yaw && (Math.abs((a - x) * dz - (b - z) * dx) > width / 2 + 0.001 || distance < -0.001 || distance > length + 0.001))
      return -Infinity
    const i = Math.min(n - 1, Math.max(0, Math.floor(distance / step)))
    return y1 + i * rise + Math.max(rise, 0)
  })
}

const foliage = canvasMap(256, 256, (ctx, w, h) => {
  function sprig(x, y, angle, length, tier) {
    const a = x + Math.sin(angle) * length,
      b = y - Math.cos(angle) * length
    ctx.strokeStyle = '#908276'
    ctx.lineWidth = tier * 0.62 + 0.75
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(a, b)
    ctx.stroke()
    if (tier > 0) {
      for (let i = -1; i <= 1; i++)
        sprig(a, b, angle + i * rand(0.49, 1.08), length * rand(0.56, 0.82), tier - 1)
    }
    if (tier <= 1)
      for (let k = 0; k < 12; k++) {
        const t = rand(0.28, 1.28),
          l = rand(4.5, 12)
        ctx.save()
        ctx.translate(mixLocal(x, a, t) + rand(-12, 12), mixLocal(y, b, t) + rand(-9, 9))
        ctx.rotate(rand(0, TAU))
        const light = rand(65, 100)
        ctx.fillStyle = 'hsl(55, 15%, ' + light + '%)'
        ctx.beginPath()
        ctx.moveTo(0, l)
        ctx.lineTo(l * 0.69, 0)
        ctx.lineTo(l * 0.2, -l)
        ctx.lineTo(-l * 0.61, -l * 0.04)
        ctx.fill()
        ctx.restore()
      }
  }
  function mixLocal(a, b, t) {
    return a + (b - a) * t
  }
  for (let i = -1; i <= 1; i++) sprig(128, 248, i * 0.44, 56, 4)
})
foliage.anisotropy = 2
finish(
  'spray',
  `
  float glow=max(dot(normalize(P-cameraPosition),uSun),0.);
  outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.48+glow*.73)*(1.-uNight*.86),.48);
`,
  { map: foliage, side: T.DoubleSide, alphaTest: 0.34, alphaToCoverage: true },
)
// Keep each sprig attached to its branch. The displacement grows at the
// tips, with a common gust and a smaller, faster flutter on the leaves.
const sprayMaterial = mats.spray
const compileSpray = sprayMaterial.onBeforeCompile
sprayMaterial.onBeforeCompile = (s) => {
  compileSpray(s)
  s.uniforms.uBreeze = breeze
  s.vertexShader =
    'uniform float uBreeze;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    #ifdef USE_INSTANCING
      vec3 anchor=instanceMatrix[3].xyz;
      float phase=anchor.x*.648+anchor.z*.278;
      float gust=sin(phase+uBreeze*1.71)+.48*sin(phase*4.199+uBreeze*3.74);
      float tip=uv.y*uv.y*smoothstep(.1,3.71,anchor.y);
      transformed.x+=gust*.041*tip;
      transformed.z+=tip*(.082*gust+.044*sin(uBreeze*4.2+anchor.y));
    #endif
  `,
    )
}
export function leaves(x, y, z, w, h, c, yaw, pitch, roll) {
  shape(flat, x, y, z, w, h, 1, c, 'spray', yaw, pitch, roll)
}

finish(
  'plaster',
  `
  float up=smoothstep(.1,2.9,P.y);
  float light=.78+.12*up+.023*cos(P.x*1.6)*cos(P.z*1.6);
  if(A.y>.7)light-=.125*gridline(P.xz/vec2(1.22,.61),.006);
  float textureGrain=texture2D(uNoise,uvM*.48).r-.5;
  outgoingLight=diffuseColor.rgb*vec3(1.,.94,.88)*(light+.05*textureGrain)*(.84+.16*abs(N.z));
`,
)
finish(
  'carpet',
  `
  vec2 q=P.xz;
  float fibres=texture2D(uNoise,q*.4).g-.5;
  float spread=.81+.055*cos(q.x*1.1)*cos(q.y*1.1);
  outgoingLight=diffuseColor.rgb*(spread+.13*fibres-.19*gridline(q*1.2,.006));
`,
)
finish(
  'boardEnamel',
  `
  vec3 view=normalize(cameraPosition-P);
  vec3 ray=reflect(-view,N);
  float glint=pow(max(0.,dot(ray,normalize(vec3(.3,.418,.762)))),55.);
  vec2 grain=texture2D(uNoise,uvM*vec2(.014,.167)).rg;
  float smudge=texture2D(uNoise,uvM*.023).g;
  outgoingLight=diffuseColor.rgb*(.706+.023*grain.r+.023*grain.g+.04*smudge)+vec3(.221*glint);
`,
)
finish(
  'washWall',
  `
  float dist=max(.001,vLampOffset.y);
  float pool=max(0.,1.-pow(abs(vLampOffset.x)/(.083+.383*dist),2.));
  float beam=pool*pool*exp(-.588*dist)*smoothstep(.16,.72,dist);
  float felt=texture2D(uNoise,uvM*.91).b;
  outgoingLight=diffuseColor.rgb*(.442+.094*felt)+vec3(.863,.895,.855)*beam;
`,
)
finish(
  'polymer',
  `
  vec3 view=normalize(cameraPosition-P);
  vec3 ray=reflect(-view,N);
  float shine=pow(abs(ray.y),5.);
  float grazing=pow(1.-clamp(abs(dot(view,N)),0.,1.),3.9);
  float lamp=pow(max(0.,dot(ray,vec3(.49,.84,.229))),78.)+.45*pow(max(0.,dot(ray,vec3(-.301,.72,-.626))),64.);
  outgoingLight=diffuseColor.rgb*(.714+.34*max(0.,N.y)) + vec3(1.,.946,.856)*(.081*shine+.136*grazing+.317*lamp);
`,
)
finish(
  'birch',
  `
  vec2 q=uvM*vec2(.041,.886);
  float streak=texture2D(uNoise,q).r+texture2D(uNoise,q*vec2(.51,.171)).g;
  float shade=.568+.179*streak+.113*max(.0,N.y)+.106*N.z;
  outgoingLight=diffuseColor.rgb*shade;
`,
)
finish(
  'oak',
  `
  vec2 q=uvM*vec2(.4,.016);
  float grain=texture2D(uNoise,q).r+texture2D(uNoise,q*vec2(.19,.25)).g;
  outgoingLight=diffuseColor.rgb*(.37+.19*grain+.21*abs(N.y)+.085*N.z);
`,
)
// Nap of the fabric lifts toward grazing angles. Polypropylene backs catch
// a broader overhead reflection and a narrower highlight from the aisle.
finish(
  'upholstery',
  `
  vec3 view=normalize(cameraPosition-P);
  float rim=pow(1.-clamp(abs(dot(view,N)),0.,1.),3.);
  float fuzz=texture2D(uNoise,uvM*.991).g;
  float sparkle=.021*pow(max(0.,dot(reflect(-view,N),vec3(.35,.893,.29))),8.);
  outgoingLight=diffuseColor.rgb*(.891+.351*max(N.y,0.)+.13*abs(N.z)+.24*fuzz)+vec3(.054,.044,.048)*rim+sparkle;
`,
)
finish(
  'shell',
  `
  vec3 view=normalize(cameraPosition-P);
  vec3 lightRay=reflect(-view,N);
  float rim=pow(1.-clamp(abs(dot(view,N)),0.,1.),4.);
  float spec=pow(max(0.,lightRay.y),3.)*.077+.075*rim;
  outgoingLight=diffuseColor.rgb*(.764+.36*N.y+.18*abs(N.z))+vec3(1.,.95,.9)*spec;
`,
)
finish(
  'fabric',
  `
  float fuzz=texture2D(uNoise,uvM*.73).g;
  float val=.57+.37*max(N.y,0.)+.09*abs(N.z)+.13*fuzz+.113*max(0.,N.x);
  outgoingLight=diffuseColor.rgb*val;
`,
)
export function dropGroup(key) {
  const root = layers.get(key)
  if (!root) return
  root.traverse((m) => {
    if (m.userData.release) {
      m.userData.release()
      m.geometry.dispose()
    } else if (m.isInstancedMesh) m.dispose()
    else if (m.isMesh) {
      m.geometry.dispose()
      if (!m.material.userData.shared) {
        if (m.material.userData.ownsMap) m.material.map?.dispose()
        m.material.dispose()
      }
    }
  })
  if (key === 'indoors') {
    for (const m of floorSigns.values()) {
      m.map.dispose()
      m.dispose()
    }
    floorSigns.clear()
  }
  scene.remove(root)
  layers.delete(key)
}
// Repeating facade modules use local facade metres, plus a surveyed roof elevation.
export const facadeStyle = { siding: 3, punched: 4, spandrel: 5, louvres: 6, panels: 7, metal: 8, tower: 9, cladding: 10 }
export const elevationMaterial = finish(
  'elevation',
  `
  vec2 p=vModule.xy;
  float style=vModule.z;
  float u=fract(p.x),v=fract(p.y);
  vec2 cell=floor(p);
  vec3 nr=texture2D(uNoise,(cell+floor(P.xz*.01)+.5)/256.).rgb;
  int family=int(style+.5);
  bool siding=family==${facadeStyle.siding};
  bool punched=family==${facadeStyle.punched};
  bool spandrel=family==${facadeStyle.spandrel};
  bool louvres=family==${facadeStyle.louvres};
  bool tower=family==${facadeStyle.tower};
  bool cladding=family==${facadeStyle.cladding};
  bool closed=family==${facadeStyle.panels}||family==${facadeStyle.metal};
  float glassTop=family==2?.985:spandrel?.94:louvres?.66:tower?.91:cladding?.88:.78;
  float bot=family==2?.045:spandrel?.26:louvres?.30:tower?.13:cladding?.15:.21;
  float side=family==0?.19:family==1?.036:siding?.108:punched?.225:spandrel?.27:tower?.052:cladding?.314:.017;
  float fw=min(.12,max(fwidth(p.x),fwidth(p.y))*.62+.002);
  float win=smoothstep(side-fw,side+fw,min(u,1.-u))*smoothstep(bot-fw,bot+fw,v)*(1.-smoothstep(glassTop-fw,glassTop+fw,v));
  vec3 reflected=reflect(normalize(P-cameraPosition),N);
  vec3 sky=mix(vec3(.024,.06,.085),uHaze*.37,smoothstep(-.16,.35,reflected.y+nr.g*.14));
  vec3 pane=sky*(.42+nr.r*.58)*(1.-.86*uNight);
  pane+=mix(vec3(1.,.643,.32),vec3(.94,.85,.77),nr.g)*uNight*smoothstep(.51,.55,nr.b)*(.14+.39*v)*(.42+.68*nr.r);
  pane+=vec3(1.5,.85,.46)*pow(max(0.,dot(uSun,reflected)),122.)*(1.-uNight);
  float bar=(1.-smoothstep(.006,.015+fw,abs(u-.5)))*min(1.,.016/fw);
  float rail=(1.-smoothstep(.004,.009+fw,abs(v-.602)))*min(1.,.012/fw);
  if(tower) pane=mix(pane,vec3(.078,.15,.19)*(1.-uNight),.18);
  pane=mix(pane,outgoingLight*.29,cladding?rail:max(bar,rail));
  win*=smoothstep(.31,.41,vModule.w);
  vec3 concrete=outgoingLight*(.77+.22*smoothstep(.03,.6,v)+.09*nr.r);
  concrete*=1.-.28*gridline(p,.009);
  if(siding||louvres||cladding) concrete*=1.-.29*gridline(vec2(.5,p.y*17.),.056);
  if(family==${facadeStyle.metal}) concrete*=1.-.43*gridline(vec2(p.x*14.,.5),.09);
  if(spandrel&&v<bot&&abs(u-.5)<.23) concrete*=vec3(.75,.27,.074)*(.72+.45*nr.g);
  if(siding||punched||spandrel||louvres||cladding) {
    vec3 trim=spandrel?outgoingLight*.063:louvres?outgoingLight*vec3(1.5,.94,.19):
      siding?vec3(.55,.57,.56)*(.18+.82*max(0.,dot(N,uSun)))*(1.-.88*uNight):outgoingLight*1.1;
    float inset=min(min(u,1.-u)-side,min(v-bot,glassTop-v));
    float edge=1.-smoothstep(.012-fw,.023+fw,abs(inset));
    concrete=mix(concrete,trim,edge);
    pane=mix(pane,trim,max(max(bar,rail),edge));
  }
  outgoingLight=closed?concrete:mix(concrete,pane,win);
`,
  { vertexColors: true, side: T.DoubleSide },
)
const initBuilding = elevationMaterial.onBeforeCompile
elevationMaterial.onBeforeCompile = (s) => {
  initBuilding(s)
  s.vertexShader =
    'attribute vec4 moduleInfo; varying vec4 vModule;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vModule=moduleInfo;')
  s.fragmentShader = 'varying vec4 vModule;\n' + s.fragmentShader
}

finish(
  'acoustic',
  `
  float m=texture2D(uNoise,uvM*.414).g;
  float seam=gridline(uvM/vec2(1.22,.61),.005);
  outgoingLight=diffuseColor.rgb*(.764+.113*m-.2*seam);
`,
)
finish(
  'curtain',
  `
  float fabric=texture2D(uNoise,uvM*vec2(.36,.033)).r;
  float a=uvM.x*28.7+sin(P.y*.411)*.43;
  outgoingLight=diffuseColor.rgb*(.49+.29*sin(a)+.095*cos(a*2.7)+.142*fabric);
`,
)
finish(
  'chalk',
  `
  vec2 p=uvM*vec2(.018,.064);
  float grain=texture2D(uNoise,p).b+texture2D(uNoise,p*3.).b;
  outgoingLight=diffuseColor.rgb*(.64+.26*grain);
`,
)
finish(
  'soil',
  `
  outgoingLight*=.68+.63*texture2D(uNoise,uvM*.22).r;
`,
)
finish(
  'petal',
  `
  outgoingLight=.69*outgoingLight+diffuseColor.rgb*.36*(1.-uNight*.89);
`,
  { vertexColors: true, side: T.DoubleSide, flatShading: true },
)
finish(
  'drift',
  `
  outgoingLight=outgoingLight*.69+diffuseColor.rgb*.391*(1.-uNight*.91);
`,
  { side: T.DoubleSide },
)

// A shared lock screen for lab workstations. Its texture is local and reused on every floor.
const desktop = canvasMap(432, 252, (ctx, w, h) => {
  const sky = ctx.createLinearGradient(0, 0, w, h)
  sky.addColorStop(0, '#20384c')
  sky.addColorStop(1, '#628599')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = ['#8da7b0', '#617e89', '#365063', '#243441'][row]
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w + 8; x += 7) {
      const y = 138 + row * 24 + 21 * Math.sin(x * 0.026 + row * 3) + 6 * Math.sin(0.117 * x)
      ctx.lineTo(x, y)
    }
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = '#b9193e'
  ctx.fillRect(184, 63, 64, 38)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.font = 'bold 24px Arial'
  ctx.fillText('SFU', 216, 91)
  ctx.font = '13px Arial'
  ctx.fillText('Simon Fraser University', 216, 122)
  ctx.fillStyle = '#f5f0f6'
  ctx.fillRect(164, 136, 104, 13)
})
finish('display', `outgoingLight=diffuseColor.rgb*.74;`, { map: desktop })

finish(
  'vinyl',
  `
  vec2 q=uvM;
  float grain=texture2D(uNoise,q*.418).r;
  float seam=gridline(q/.602,.002);
  vec3 ray=reflect(normalize(P-cameraPosition),N);
  float sheen=pow(1.-abs(ray.y),2.);
  outgoingLight=diffuseColor.rgb*(.705+.134*grain-.104*seam)+vec3(.091,.086,.074)*sheen;
`,
)
finish(
  'parquet',
  `
  vec2 xy=uvM*vec2(.64,6.67);
  xy.x+=floor(xy.y)*.378;
  float variation=texture2D(uNoise,(floor(xy)+.5)/256.).r;
  float grain=texture2D(uNoise,uvM*vec2(.023,.53)).g;
  outgoingLight=diffuseColor.rgb*(.598+.161*variation+.149*grain-.262*gridline(xy,.009));
  outgoingLight+=.092*pow(1.-abs(normalize(P-cameraPosition).y),3.);
`,
)

// Cast-in-place beams and board-formed piers, aged plywood wall panels,
// and lightly etched glass are common in the Burnaby circulation spaces.
finish(
  'cast',
  `
  vec3 textureGrain=texture2D(uNoise,uvM*.53).rgb;
  float band=texture2D(uNoise,uvM*vec2(.22,.014)).b;
  vec2 uv=uvM/vec2(1.225,2.45);
  vec2 hole=abs(fract(uv*vec2(2.,4.)+.28)-.5);
  float nail=1.-smoothstep(.011,.019+fwidth(uv.x)*2.,length(hole)*.61);
  float seam=gridline(uv,.0028);
  float sided=.684+.12*abs(N.z)+.139*max(0.,N.y)-.12*max(0.,-N.y);
  outgoingLight=diffuseColor.rgb*sided*(.79+dot(textureGrain,vec3(.13,.13,.076))+.099*band-.185*seam-.38*nail);
`,
)
finish(
  'veneer',
  `
  float t=uvM.x/.914;
  float wave=sin(uvM.y*3.1+uvM.x*.73)*.005+cos(uvM.y*1.7+uvM.x*4.3)*.0045;
  vec2 grain=vec2((uvM.x+wave)*.36,uvM.y*.0075);
  float value=texture2D(uNoise,grain).r+texture2D(uNoise,grain*vec2(.29,1.)).g*.87;
  float panel=texture2D(uNoise,(floor(vec2(t,.4))+.5)/256.).b;
  float seam=gridline(vec2(t,.5),.0019);
  outgoingLight=diffuseColor.rgb*(.392+.196*value+.153*panel-.35*seam);
`,
)
finish(
  'frosted',
  `
  vec3 v=normalize(P-cameraPosition);
  float aspect=dot(v,vec3(N.z,0.,-N.x));
  float facing=min(1.,abs(dot(v,N)));
  float fres=pow(1.-facing,3.);
  vec2 p=uvM+vec2(-aspect,v.y)*.551/(.58+facing);
  float mid=texture2D(uNoise,p*vec2(.003,.002)).r;
  float office=texture2D(uNoise,vec2((floor(p.x*.29)+.5)/256.,.04)).b;
  float band=1.-smoothstep(.06,.55,abs(p.y-2.41));
  float light=band*smoothstep(.326,.514,mid)*.187;
  float veil=smoothstep(.08,.105,abs(P.y-1.315));
  float shutter=1.-gridline(vec2(.45,p.y*12.),.059)*.133;
  float rail=1.-smoothstep(.009,.091,abs(fract(p.x*.357)-.5));
  vec3 diffuse=diffuseColor.rgb*(.41+.31*mid+.34*office+light)*shutter*(1.-.318*rail);
  diffuse+=vec3(.078,.059,.038)*light+vec3(.11,.12,.127)*fres;
  outgoingLight=mix(vec3(.41,.44,.43),diffuse,veil*.85+.15);
`,
)

// A highly polished tile is visibly glossier at a grazing angle. The mip
// chain of the storey's luminance plan supplies a rough light reflection.
const polish = `
  vec3 ray=reflect(normalize(P-cameraPosition),N);
  float fres=pow(1.-abs(ray.y),2.8);
  vec2 proj=P.xz+ray.xz*min(13.,3.013/max(.08,ray.y));
  vec2 sampleP=(proj-uExtent.xy)/uExtent.zw;
  vec3 refl=textureLod(uPlan,sampleP,1.17).rgb;
  float reflection=max(0.,refl.g*.93-refl.r*.61-.12);
  outgoingLight+=vec3(.186,.136,.097)*fres*reflection*reflection+vec3(.056,.067,.078)*refl.b*fres;
`
finish(
  'screed',
  `
  vec3 base=texture2D(uNoise,P.xz*vec2(.004,.009)).rgb;
  vec2 rough=texture2D(uNoise,P.xz*.273).rg;
  float crack=gridline(P.xz/vec2(3.61,4.514)+.013*(base.r-.5),.00097);
  outgoingLight=diffuseColor.rgb*(.472+.196*base.r+.119*base.b+.127*rough.g+.083*rough.x-.141*crack);
` + polish,
)
const fired = `
  vec2 uv=P.xz/.462;
  vec3 glaze=texture2D(uNoise,(floor(uv)+.5)/256.).rgb;
  vec2 fine=texture2D(uNoise,P.xz*.67).rg;
  float variation=.631+.23*glaze.r+.112*fine.r;
  float ribs=gridline(vec2(.5,P.z*93.),.088);
  float edge=gridline(uv,.005);
  vec3 body=diffuseColor.rgb*variation*(1.-.21*ribs);
`
finish(
  'quarry',
  fired +
    `
  outgoingLight=mix(body,body*.36+.06,edge);
` +
    polish,
)
finish(
  'aqTile',
  fired +
    `
  // The east concourse changes from warm clay to charcoal rubber tile.
  float east=step(61.3,P.x)*step(-66.,P.z)*step(P.z,25.24);
  float runner=step(.22,abs(abs(P.x)-.1))*step(abs(abs(P.x)-.1),.604)*step(76.,P.z);
  body=mix(body,vec3(.13,.122,.113)*variation,runner);
  body=mix(body,vec3(.083,.075,.074)*variation,east);
  outgoingLight=mix(body,vec3(.071,.064,.056),edge);
` +
    polish,
)
finish(
  'terrazzo',
  `
  float sparkle=texture2D(uNoise,P.xz*1.4).r;
  float bits=step(.781,sparkle)-step(sparkle,.198);
  float cloud=texture2D(uNoise,P.xz*.006).g;
  float seam=gridline(P.xz/3.045,.00084);
  outgoingLight=diffuseColor.rgb*(.593+.154*cloud+.124*sparkle+.078*bits-.201*seam);
` + polish,
)

// Large stone pavers in a fine staggered grid interrupted by darker bands.
finish(
  'deckTile',
  `
  vec2 grid=P.xz*vec2(2.827,1.393);
  grid.y+=.5*mod(floor(grid.x),2.);
  float stoneTone=texture2D(uNoise,(floor(grid)+.5)/256.).r;
  float flecks=texture2D(uNoise,P.xz*1.961).r;
  float edge=gridline(grid,.018);
  float value=.9+.215*stoneTone-.341*edge+.047*flecks;
  float border=step(11.,abs(P.z+.31))*.59+step(8.5,abs(P.x+278.25))*.41;
  outgoingLight*=value*mix(1.,.473,step(.913-.24*border,stoneTone));
`,
)

// Convocation Mall uses red-brown and charcoal granite pavers laid
// in long strips, narrower across the central band than at the edges.
finish(
  'mallPavers',
  `
  vec2 g=vec2((P.x+175.17)/.6171,(P.z+.282)/.337);
  vec2 k=floor(g);
  vec3 seed=texture2D(uNoise,(mod(k,256.)+.5)/256.).rgb;
  vec3 pebbles=texture2D(uNoise,P.xz*1.135).rgb-.5;
  vec3 mineral=mix(vec3(.915,.736,.608),vec3(.694,.784,.867),smoothstep(.385,.747,seed.r));
  float line=step(.98,fract((k.x+.48)/13.37))*.21;
  float seams=gridline(g,.013);
  outgoingLight*=mineral*(.939+.176*seed.b+.115*pebbles.g+.16*pebbles.r-.238*seams-line);
`,
)
// Opaque to precipitation. A diffuse sky term gives the glass its
// luminous underside while leaving the canopy trusses fully visible.
finish(
  'mallGlass',
  `
  vec2 grid=vec2((P.x+220.38)/1.3918,(P.z+18.81)/.8852);
  float border=gridline(grid,.023);
  float cc=texture2D(uNoise,(floor(grid)+.5)/256.).r;
  float frost=texture2D(uNoise,P.xz*.02).r-.5;
  float fres=pow(1.-abs(normalize(P-cameraPosition).y),2.);
  vec3 coverColor=mix(vec3(.61,.729,.759),vec3(1.),.241+.135*frost);
  vec3 pane=(.827+.165*cc)*mix(mix(uHaze,coverColor,.593),outgoingLight,.266);
  outgoingLight=pane*(1.-.927*uNight)*(1.-.39*border-.26*fres)+vec3(.013,.011,.009);
`,
  { side: T.DoubleSide },
)

// A continuous strip of glazing lines both sides of the teaching floors.
// The glass carries the reflection of the opposite concrete ribbon; the
// clerestory lights and roller shades sit behind the plane of the glass.
finish(
  'ribbon',
  `
  vec3 view=normalize(P-cameraPosition);
  vec3 R=reflect(view,N);
  vec3 outward=normalize(vec3(N.x, .00001, N.z));
  vec3 along=vec3(outward.z,0.,-outward.x);
  float lateral=dot(P,along);
  float upper=step(10.35,P.y);
  vec2 pane=vec2(lateral/1.524,(P.y-mix(7.246,10.908,upper))/mix(2.178,1.978,upper));
  vec3 randomTone=texture2D(uNoise,(vec2(floor(pane.x),floor(upper+2.*dot(outward,vec3(1.,0.,3.))))+.5)/256.).rgb;
  float edge=clamp(abs(dot(view,N)),.0001,1.);
  float fres=pow(1.-edge,2.83);
  vec2 scroll=vec2(dot(view,along),view.y)/max(.204,edge);
  float shadow=1.-.66*smoothstep(.074,.13,abs(scroll.x)*.077)*step(fract(pane.x+scroll.x*.133),.313);
  vec2 blind=vec2(pane.x+scroll.x*.13,pane.y+scroll.y*.089);
  float raise=mix(.264,1.028,smoothstep(.041,.963,randomTone.b));
  float shutter=smoothstep(raise,raise+.012,blind.y);
  float slat=1.-.24*gridline(vec2(blind.y*31.,.5),.253);
  float cord=1.-.34*gridline(vec2(blind.x,.5),.008);
  float transom=1.-.536*gridline(vec2(pane.x*2.,.5),.014);
  float toCeiling=(mix(9.624,13.17,upper)-P.y)/max(.007,view.y);
  vec2 ceiling=vec2(lateral+dot(view,along)*toCeiling,edge*toCeiling);
  vec2 panel=fract(ceiling/vec2(3.048,2.718));
  float bulb=step(.381,panel.x)*step(panel.x,.621)*step(.304,panel.y)*step(panel.y,.64);
  bulb*=smoothstep(.413,.737,randomTone.g)*(1.-smoothstep(3.21,4.22,ceiling.y));
  vec3 tone=mix(vec3(1.,.63,.35),vec3(.87,.88,.787),randomTone.r);
  float occupied=smoothstep(.325,.516,randomTone.r);
  vec3 darkroom=vec3(.014,.021,.024)*(1.-uNight*.8)+tone*occupied*uNight*(.307+.101*randomTone.b);
  vec3 shade=shadow*slat*cord*mix(vec3(.093,.091,.084),vec3(.227,.219,.192),randomTone.g);
  shade*=1.-uNight*(.948-occupied*.891);
  vec3 insideView=mix(darkroom+tone*bulb*(.298+uNight*.652),shade,shutter);
  vec3 sky=mix(uHaze*vec3(.923,.902,.87),vec3(.123,.328,.625),smoothstep(-.145,.56,R.y));
  sky+=vec3(.273)*smoothstep(.498,.714,texture2D(uNoise,R.xz/(.3+abs(R.y))*.026+uTime*.000035).r);
  vec3 outdoor=mix(vec3(.108,.137,.149),sky,smoothstep(-.071,.184,R.y));
  if(dot(P.xz,outward.xz)<0.){
    vec2 t=(vec2(53.355)*sign(R.xz)-P.xz)/(R.xz+vec2(.00001));
    float k=max(.0,min(t.x,t.y));
    vec3 wall=P+k*R;
    float coordinate=t.x<t.y?wall.z:wall.x;
    float windowBand=step(7.28,wall.y)*step(wall.y,9.42)+step(10.95,wall.y)*step(wall.y,12.811);
    float fins=gridline(vec2(coordinate/1.524,.5),.076)*step(wall.y,9.63);
    vec3 distant=mix(vec3(.275,.271,.235),vec3(.082,.12,.148),windowBand*(1.-fins));
    distant=mix(vec3(.084,.113,.098),distant,smoothstep(5.52,5.88,wall.y));
    outdoor=mix(distant,outdoor,smoothstep(13.66,14.18,wall.y));
  }
  float seam=1.-.44*gridline(pane,.009);
  float sunlight=pow(max(.0,dot(R,uSun)),112.);
  outdoor=outdoor*(.118+.069*randomTone.g+fres*.462)*(1.-uNight*.892);
  outdoor+=vec3(1.741,1.355,.939)*sunlight*(1.-uNight);
  outgoingLight=(insideView+outdoor+outgoingLight*.143)*seam*transom;
`,
)

finish(
  'walkStone',
  `
  vec2 blocks=P.xz*vec2(1.646,3.283);
  float band=step(.12,mod(floor(blocks.x),3.));
  vec3 value=texture2D(uNoise,(floor(blocks)+.5)/256.).rgb;
  vec3 fleck=texture2D(uNoise,P.xz*1.528).rgb-.5;
  float accent=smoothstep(.837,.883,value.g);
  float joint=gridline(blocks,.0133);
  float mottling=texture2D(uNoise,P.xz*.039).r-.5;
  float albedo=.896+.201*value.b+.084*band;
  vec3 block=mix(vec3(albedo),vec3(.531,.562,.571),accent);
  outgoingLight*=block+dot(fleck,vec3(.209,.141,.124))+.115*mottling-.258*joint;
`,
)
finish(
  'stepStone',
  `
  float horiz=step(abs(P.x),abs(P.z));
  float u=mix(P.z,P.x,horiz)/1.527;
  float q=floor(u)+floor(P.y*6.281)*.37;
  float varied=texture2D(uNoise,vec2(q,2.7)/256.).r;
  float perturb=texture2D(uNoise,uvM*.549).g;
  float chamfer=gridline(vec2(u,.5),.003);
  outgoingLight*=.858+.164*varied+.121*perturb-.36*chamfer;
`,
)
