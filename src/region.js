import { forestEdge } from './canopy.js'
import { airShader } from './air.js'
import * as T from 'three'
import { TAU, scene, geometry, addMesh } from './kit.js'
import { terrain, mix, clamp } from './space.js'

// Each bearing begins on the edge of the 4 m campus grid. Ring spacing
// increases with distance, preserving the inlet shore and the skyline.
function regionalMesh(data) {
  const heights = new Int16Array(data),
    n = 1024,
    rings = heights.length / n
  const columns = n + 1,
    count = (rings + 1) * columns
  const points = new Float32Array(count * 3),
    uv = new Float32Array(count * 2),
    index = []
  for (let i = 0; i <= n; i++) {
    const theta = ((i % n) * TAU) / n,
      s = Math.sin(theta),
      c = -Math.cos(theta)
    const edge = 1 / Math.max(s / 1180, -s / 1500, c / 960, -c / 640)
    const border = terrain(s * edge, c * edge)
    for (let j = -1; j < rings; j++) {
      const k = i + (j + 1) * columns
      const d = j < 0 ? -11 : 180 * (300 ** (j / (rings - 1)) - 1)
      const r = edge + d
      const survey = heights[Math.max(j, 0) * n + (i % n)] * 0.1 - 349.3
      const y = j < 0 ? terrain(s * r, c * r) - 13 : mix(border, survey, clamp(d / 102))
      points[3 * k] = s * r
      points[3 * k + 1] = y
      points[3 * k + 2] = c * r
      uv[k * 2] = (i + 1 / 6) / n
      uv[k * 2 + 1] = 1 - (Math.max(0, j) * 4 + 0.5) / ((rings - 1) * 4 + 1)
    }
  }
  // The camera stays inside the innermost ring. Drawing from the far
  // silhouette inwards keeps the depth buffer available for close details.
  for (let j = rings - 1; j >= 0; j--)
    for (let i = 0; i < n; i++) {
      const k = j * columns + i
      index.push(k, k + 1, k + columns, k + columns, k + 1, k + 1 + columns)
    }
  const g = geometry(points, index, null, uv)
  const normals = g.attributes.normal
  for (let j = 0; j <= rings; j++) {
    const a = j * columns,
      b = a + n
    const v = new T.Vector3()
      .fromBufferAttribute(normals, a)
      .add(new T.Vector3().fromBufferAttribute(normals, b))
      .normalize()
    normals.setXYZ(a, v.x, v.y, v.z)
    normals.setXYZ(b, v.x, v.y, v.z)
  }
  return g
}

// The backdrop shader projects the terrain at infinity. A sphere around
// the whole mountain range always contains the player. Cull small sectors
// against the four side planes instead, preserving the exact far-to-near
// order of all triangles. Cache only the last two views, typically the
// main camera and a reflection, so extra windows never grow the buffer pool.
function panorama(mesh, columns) {
  const g = mesh.geometry,
    source = g.index,
    vertices = g.getAttribute('position')
  const rings = vertices.count / (columns + 1) - 1,
    sectors = 32,
    pitch = columns / sectors
  const view = new T.Matrix4(),
    frustum = new T.Frustum(),
    v = new T.Vector3()
  const bands = []
  for (let hi = rings; hi > 0; hi -= 30) {
    const lo = Math.max(0, hi - 30),
      bounds = []
    for (let i = 0; i < sectors; i++) {
      const box = new T.Box3()
      for (let j = lo; j <= hi; j++)
        for (let k = i * pitch; k <= (i + 1) * pitch; k++) {
          box.expandByPoint(v.fromBufferAttribute(vertices, j * (columns + 1) + k))
        }
      bounds.push(box.expandByScalar(1))
    }
    bands.push({ bounds, start: rings - hi, end: rings - lo })
  }
  function visible({ min, max }) {
    for (let i = 0; i < 4; i++) {
      const p = frustum.planes[i],
        { x, y, z } = p.normal
      v.set(x > 0 ? max.x : min.x, y > 0 ? max.y : min.y, z > 0 ? max.z : min.z)
      if (p.distanceToPoint(v) < 0) return false
    }
    return true
  }
  const buffers = []
  let latest = 0
  mesh.userData.cull = true
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (!mesh.userData.cull) {
      g.setIndex(source)
      g.setDrawRange(0, source.count)
      return
    }
    if (buffers[latest]?.camera !== camera) latest = 1 - latest
    if (!buffers[latest]) {
      const index = new T.BufferAttribute(new Uint32Array(source.count), 1).setUsage(T.DynamicDrawUsage)
      buffers[latest] = { index, masks: [], count: -1 }
    }
    const entry = buffers[latest]
    entry.camera = camera
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    let changed = false
    for (let j = 0; j < bands.length; j++) {
      const { bounds } = bands[j]
      let mask = 0
      for (let i = 0; i < sectors; i++) if (visible(bounds[i])) mask |= 1 << i
      if (entry.masks[j] !== mask) {
        entry.masks[j] = mask
        changed = true
      }
    }
    const { index, masks } = entry
    if (changed) {
      let offset = 0
      for (let j = 0; j < bands.length; j++) {
        const { start, end } = bands[j]
        for (let k = start; k < end; k++) {
          const base = k * columns * 6
          for (let i = 0; i < sectors;) {
            if (!(masks[j] & (1 << i))) {
              i++
              continue
            }
            const first = i
            while (i < sectors && masks[j] & (1 << i)) i++
            const a = base + first * pitch * 6,
              b = base + i * pitch * 6
            index.array.set(source.array.subarray(a, b), offset)
            offset += b - a
          }
        }
      }
      entry.count = offset
      index.clearUpdateRanges()
      if (offset) {
        index.addUpdateRange(0, offset)
        index.needsUpdate = true
      }
    }
    g.setIndex(index)
    g.setDrawRange(0, entry.count)
  }
}

export function region(data, land, uniforms) {
  land.wrapS = T.RepeatWrapping
  land.colorSpace = T.NoColorSpace
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { ...uniforms, uLand: { value: land } },
    vertexShader: `
      varying vec3 site,n;
      varying vec2 coord;
      void main(){
        site=position;n=normal;coord=uv;
        vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
        p.z=p.w;
        gl_Position=p;
      }`,
    fragmentShader: `
      varying vec3 site,n;
      varying vec2 coord;
      uniform vec3 uSun,uZenith,uHorizon,uGlow,uHaze,uWeather;
      uniform float uTime,uNight,uCover;
      uniform sampler2D uNoise,uLand;
      ${airShader}
      void main(){
        vec3 normal=normalize(n);
        vec3 view=normalize(site-cameraPosition);
        float high=site.y+349.3;
        vec3 cover=texture2D(uLand,coord).rgb;
        vec3 rough=texture2D(uNoise,site.xz*.000228).rgb;
        vec3 fine=texture2D(uNoise,site.xz*.00142).rgb;
        vec3 broad=texture2D(uNoise,site.xz*.0000103).rgb;
        float field=rough.r*.456+fine.g*.19+broad.r*.354;
        float grove=smoothstep(.14,.74,cover.g+.25*(field-.5));
        float city=smoothstep(.025,.86,cover.r);
        float inlet=smoothstep(.38,.67,cover.b);
        float altitude=smoothstep(920.,1417.,high+216.*(field-.5)-172.*(1.-normal.y));
        float snow=max(altitude,uWeather.z*(.518+.433*smoothstep(170.,510.,high)));
        vec3 woods=mix(vec3(.018,.072,.051),vec3(.061,.131,.087),broad.g);
        vec3 green=mix(vec3(.192,.214,.097),woods,grove)*(.447+1.112*field);
        float aspect=max(0.,dot(normal,uSun)+.145*(rough.g-.5));
        vec3 urban=mix(vec3(.156,.146,.126),vec3(.58,.544,.461),fine.r*rough.g);
        vec3 surface=mix(green,urban,city);
        surface=mix(surface,vec3(.607,.692,.784)*(.79+.421*field),snow);
        surface*=.351*vec3(.797,.914,1.16)+aspect*uGlow*1.28;
        surface*=1.-uNight*.847;
        // At dusk the lights follow built-up land, including the patches
        // seen between the North Shore mountains and the water.
        vec3 district=texture2D(uNoise,(floor(site.xz*.047)+.5)/256.).rgb;
        float lamps=pow(district.g,7.)*(.18+rough.r*1.725);
        surface+=city*uNight*uNight*mix(vec3(.402,.257,.123),vec3(.942,.527,.136),district.r)*lamps;
        vec3 waterNormal=normalize(vec3((fine.r-.5)*.032,1.,(rough.b-.5)*.033));
        vec3 reflected=reflect(view,waterNormal);
        float spark=pow(max(0.,dot(uSun,reflected)),237.);
        vec2 wind=site.xz*vec2(.00012,.00086);
        float chop=texture2D(uNoise,wind+uTime*vec2(-.0008,.00036)).r;
        vec3 lake=mix(vec3(.035,.156,.166),vec3(.096,.226,.321),clamp(1.-abs(view.y),0.,1.));
        lake*=.691+.35*field+.233*chop;
        lake+=uGlow*spark*(.715+1.06*chop);
        lake*=1.-uNight*.896;
        surface=mix(surface,lake,inlet);
        vec3 col=aerial(surface,site);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mountain = addMesh(regionalMesh(data), material, scene, false, false)
  mountain.name = 'Lower Mainland'
  mountain.renderOrder = 6
  mountain.frustumCulled = false
  panorama(mountain, 1024)
  return forestEdge(mountain, land)
}
