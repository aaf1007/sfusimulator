import * as T from 'three'
import { floorAt, clamp } from './space.js'

// The whole exterior shares a light field, so the number of fixtures does not
// affect rendering cost. Each texel stores the irradiance and weighted height.
const lamps = []
export function fixture(x, y, z, size = 1, brightness = 1, halo = true) {
  lamps.push({ x, y, z, size, brightness, halo })
}
export function bakeLamps(parent, night) {
  const width = 2048,
    height = 1280,
    dx = 840,
    dz = 357,
    k = 4 / 3
  const sum = new Float32Array(width * height * 2)
  const data = new Uint8Array(width * height * 2)
  const pointSize = [],
    centers = []
  for (const { x, y, z, size, brightness, halo } of lamps) {
    const floor = floorAt(x, z)
    const h = clamp(y - floor, 1, 14)
    const radius = clamp(h * 0.95 + 2.46, 3.64, 14.3)
    const strength = brightness * (0.91 + size * 0.051) * clamp(9.5 / h, 0.07, 1) * (h > 7 ? 0.18 : 1)
    const u = (x + dx) * k - 0.5,
      v = (z + dz) * k - 0.5,
      r = radius * k
    for (let i = Math.max(0, Math.floor(v - r)); i < Math.min(v + r, height); i++) {
      for (let j = Math.max(0, Math.floor(u - r)); j < Math.min(u + r, width); j++) {
        const a = ((i - v) ** 2 + (j - u) ** 2) / (r * r)
        if (a > 1) continue
        const w = (strength * (1 - a) ** 2) / (1 + 2.92 * a),
          q = 2 * (i * width + j)
        sum[q] += w
        sum[q + 1] += y * w
      }
    }
    if (halo) {
      pointSize.push(Math.min(4, 1.63 + Math.sqrt(size) * 1.12), Math.min(1.32, brightness))
      centers.push(x, y, z)
    }
  }
  for (let i = 0; i < data.length; i += 2) {
    if (sum[i] < 0.001) continue
    data[i] = 255 * (1 - Math.exp(-sum[i] * 0.97))
    data[i + 1] = Math.round(255 * clamp((sum[i + 1] / sum[i] + 68) / 106))
  }
  const texture = new T.DataTexture(data, width, height, T.RGFormat)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  const geometry = new T.InstancedBufferGeometry()
  geometry.copy(new T.PlaneGeometry(1, 1))
  geometry.setAttribute('intensity', new T.InstancedBufferAttribute(new Float32Array(pointSize), 2))
  geometry.setAttribute('centers', new T.InstancedBufferAttribute(new Float32Array(centers), 3))
  geometry.instanceCount = centers.length / 3
  const material = new T.ShaderMaterial({
    uniforms: { night },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec2 intensity; attribute vec3 centers;
      varying vec2 vUv; varying float power; uniform float night;
      void main() {
        vec4 p=viewMatrix*vec4(centers,1.);
        power=intensity.y*smoothstep(.08,.77,night)*(1.-smoothstep(115.,230.,-p.z))*smoothstep(.45,1.42,-p.z);
        p.xy+=position.xy*intensity.x;
        p.z+=.385;
        gl_Position=projectionMatrix*p;
        vUv=2.*uv-1.;
      }`,
    fragmentShader: `varying vec2 vUv; varying float power;
      void main(){
        float r=length(vUv);
        float energy=.336*exp(-6.7*r)+.050*exp(-2.8*r*r);
        gl_FragColor=vec4(vec3(1.56,.88,.326),energy*power*(1.-smoothstep(.73,1.,r)));
      }`,
  })
  const halos = new T.Mesh(geometry, material)
  halos.frustumCulled = false
  halos.renderOrder = 6
  parent.add(halos)
  return texture
}
export const nightLighting = `
  if(outside && point.z > -304.){
    vec3 world=(eyes*vec4(point,1.)).xyz;
    vec2 uvLight=(world.xz+vec2(840.,357.))*vec2(1./1536.,1./960.);
    vec2 pool=texture2D(lamps,uvLight).rg;
    float height=pool.y*106.-68.-world.y;
    float field=pool.x*smoothstep(-2.2,.13,height)*(1.-smoothstep(9.3,27.1,height));
    float weight=field*(pow(dark,1.38)+.048*(1.-dark));
    // The material colour comes from the moonlit surface. Preserve its hue
    // and its existing shadows when adding warm reflected light.
    color+=weight*vec3(5.91,3.98,1.92)*min(color,vec3(.12));
    color+=weight*vec3(.048,.026,.011);
  }`
