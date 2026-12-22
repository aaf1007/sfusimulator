import * as T from 'three'
import { addMesh, group } from './kit.js'
import { addLight } from './illumination.js'
import { passages } from './passages.js'
import { exitWindow } from './windows.js'

// The same uniforms update already mounted doors when the view arrives.
const atlas = { value: null }
const hasViews = { value: false }
export function passageGlass(texture) {
  atlas.value = texture
  hasViews.value = !!texture
  if (!texture) return
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 2
}
const rows = Math.ceil(passages.length / 8)
// Passage records and their widths are fixed across floor changes.
const passageMaterials = new Map()

// Reproject a wide view of the receiving corridor onto the far side of
// the glazing. Each view comes from the game itself. A soft edge covers
// rays beyond the captured field when standing to one side of the door.
function passageMaterial(g, width) {
  if (passageMaterials.has(g)) return passageMaterials.get(g)
  const mat = new T.ShaderMaterial({
    uniforms: {
      atlas,
      hasViews,
      tile: { value: new T.Vector4(g.id % 8, rows - 1 - Math.floor(g.id / 8), 1 / 8, 1 / rows) },
      size: { value: new T.Vector2(width, 1.632) },
    },
    vertexShader: `
      varying vec2 st;
      varying vec3 eye;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.0);
        vec3 ray=cameraPosition-p.xyz;
        eye=ray*mat3(modelMatrix);
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec2 st;
      varying vec3 eye;
      uniform vec4 tile;
      uniform sampler2D atlas;
      uniform bool hasViews;
      uniform vec2 size;
      void main(){
        if(!hasViews) discard;
        vec2 rays=((st-.5)*size/4.65-eye.xy/max(.22,eye.z))*.3836635;
        vec2 lookup=(tile.xy+clamp(.5+rays,.037,.963))*tile.zw;
        vec3 view=texture2D(atlas,lookup).rgb;
        float fresnel=1.-max(0.,normalize(eye).z);
        float edge=smoothstep(.34,.491,max(abs(rays.x),abs(rays.y)));
        vec3 pane=vec3(.258,.328,.354)+.046*st.y;
        float gleam=smoothstep(.14,.54,fract(rays.x*.917-rays.y*.265+.147));
        pane+=.041*gleam;
        view=mix(view*vec3(.811,.87,.892),pane,.104+.35*fresnel+.43*edge);
        if(abs(st.y-.119)<.019) view=mix(view,vec3(.806,.818,.795),.63);
        gl_FragColor=vec4(view,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  mat.userData.shared = true
  passageMaterials.set(g, mat)
  return mat
}
function lightWell(g, point, width) {
  const mat = passageMaterial(g, width)
  const plane = addMesh(new T.PlaneGeometry(width, 1.632), mat, group('indoors'), false, false)
  const [x, z] = point(0, 0.195)
  plane.position.set(x, 1.425, z)
  plane.rotation.y = g.yaw
}
export function mountPassages(doors, coordinates) {
  for (const g of doors) {
    const { part, label, point } = coordinates(g.x, g.z, g.yaw)
    const { radius: r, peer } = g
    const metal = 0x373d3c,
      light = 0xb4b8b5,
      deep = 0x384747
    const warm = g.code === 'RCB' || g.code === 'AQ',
      timber = warm ? 0x895732 : metal
    const paint = peer.level === 'RCB-07' ? '#9e2336' : peer.level === 'RCB-08' ? '#27496f' : '#205355'
    const full = 2 * r
    part(0, 1.21, 0.104, full + 0.13, 2.43, 0.138, metal)
    part(0, 0.022, 0.204, full, 0.038, 0.407, light)
    part(0, 2.356, 0.151, full + 0.166, 0.131, 0.231, metal)
    part(0, 2.284, 0.219, full - 0.067, 0.026, 0.076, light)
    lightWell(g, point, full - 0.135)
    for (const side of [-1, 1]) {
      const k = side * r * 0.495
      part(side * r, 1.179, 0.191, 0.111, 2.354, 0.154, timber, warm ? 'veneer' : 'inside')
      part(side * (r - 0.092), 1.195, 0.212, 0.059, 2.207, 0.094, metal)
      part(side * 0.032, 1.146, 0.216, 0.061, 2.249, 0.084, metal)
      part(k, 2.261, 0.214, r - 0.066, 0.107, 0.08, metal)
      part(k, 0.324, 0.194, r - 0.059, 0.588, 0.105, timber, warm ? 'oak' : 'inside')
      part(k, 0.621, 0.223, r - 0.057, 0.065, 0.059, metal)
      part(k, 0.147, 0.257, r - 0.141, 0.191, 0.022, light)
      for (let y of [0.854, 1.332]) {
        part(side * 0.074, y, 0.28, 0.078, 0.068, 0.14, deep)
        part(side * 0.118, y, 0.34, 0.146, 0.036, 0.033, light)
      }
      part(side * 0.181, 1.09, 0.352, 0.038, 0.569, 0.041, light)
      part(side * (r - 0.191), 2.277, 0.247, 0.228, 0.072, 0.071, light)
    }
    const signWidth = Math.min(full + 0.17, 2.119)
    part(0, 2.693, 0.117, signWidth + 0.056, 0.374, 0.173, metal)
    label(peer.name, 0, 2.694, 0.212, signWidth, 0.341, paint, '#fffdf6')
    part(0, 2.887, 0.132, signWidth + 0.092, 0.044, 0.249, metal)
    part(0, 2.856, 0.232, signWidth - 0.086, 0.032, 0.051, 0xffeac8, 'lit')
    const [x, z] = point(0, 0.537)
    addLight(x, z, 2.73, 1.891, 0.738, g.yaw)
  }
}

// Street doors have push bars on the hall side. Keep them behind the
// player's clearance at the wall, even in the single-leaf vestibules.
export function mountExit(exit, coordinates) {
  const { x, z, yaw, radius, label: destination } = exit
  const { part, label, point } = coordinates(x, z, yaw)
  const width = radius * 2,
    leaves = Math.round(width / 0.965),
    leaf = width / leaves
  const frame = 0x354049,
    edge = 0x59636a,
    metal = 0xc0bfb4
  // A door in a glazed wall uses the continuous view behind the frame.
  // A separate pane competes with it for the single camera on phones.
  if (!exit.door.foyer.glazed) {
    part(0, 1.198, 0.081, width + 0.135, 2.396, 0.085, frame)
    exitWindow(exit, point, leaves)
  }
  part(0, 0.012, 0.145, width + 0.024, 0.024, 0.275, metal)
  part(0, 2.329, 0.132, width + 0.138, 0.172, 0.163, edge)
  for (let i = 0; i <= leaves; i++) {
    const u = leaf * i - radius
    part(u, 1.134, 0.141, 0.097, 2.246, 0.115, frame)
    part(u + 0.038, 1.148, 0.202, 0.011, 2.185, 0.012, edge)
    if (i === leaves) continue
    const mid = u + leaf / 2
    part(mid, 2.222, 0.153, leaf - 0.078, 0.084, 0.089, frame)
    part(mid, 0.173, 0.151, leaf - 0.081, 0.283, 0.092, edge)
    part(mid, 0.142, 0.204, leaf - 0.131, 0.187, 0.013, metal)
    part(mid, 1.023, 0.166, leaf - 0.075, 0.142, 0.09, frame)
    part(mid, 1.025, 0.226, leaf - 0.14, 0.077, 0.059, metal)
    part(mid, 1.437, 0.137, leaf - 0.091, 0.033, 0.007, 0xece8d9)
    part(mid + (i % 2 ? 1 : -1) * 0.247, 2.22, 0.22, 0.245, 0.077, 0.091, metal)
  }
  const sign = Math.min(2.08, width + 0.341)
  part(0, 2.633, 0.109, sign + 0.073, 0.352, 0.16, frame)
  label('EXIT', 0.24 - sign / 2, 2.633, 0.197, 0.48, 0.282, '#086448', '#ffffff')
  label(destination, 0.24, 2.633, 0.197, sign - 0.48, 0.282, '#273036', '#fffdf6')
  const [u, v] = point(0, 0.537)
  addLight(u, v, 2.73, 1.891, 0.738, yaw)
}
