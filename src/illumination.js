import { blussonStairs, saywell, levelsAt, coordinatesOn, flightHeight } from './flights.js'
import * as T from 'three'
import { scan } from './navigation.js'

// Every storey has its own lighting texture, baked from architectural solids
// and the actual light fixtures. Use mip levels for soft contact shadows.
export const indoorUniforms = {
  uPlan: { value: null },
  uRoom: { value: null },
  uPane: { value: new T.Vector4() },
  uFrame: { value: new T.Vector4() },
  uBars: { value: new T.Vector2() },
  uDayBeam: { value: new T.Vector4() },
  uExtent: { value: new T.Vector4() },
}
const lights = []
export function addLight(x, z, rx, rz = rx, strength = 1, yaw = 0, colour = 1, w = 0, d = 0) {
  lights.push({ x, z, rx, rz, strength, yaw, colour, w, d })
}
export function clearLights() {
  indoorUniforms.uPlan.value?.dispose()
  indoorUniforms.uRoom.value?.dispose()
  indoorUniforms.uRoom.value = null
  indoorUniforms.uPlan.value = null
  lights.length = 0
}
export function lightPlan(g, blocks, plan, high) {
  const { x, z, width: w, height: h, step } = g
  const data = new Uint8Array(w * h * 4)
  // Dimensions and material response per floor cell. Encode both heights in
  // 5 cm units. Sharing the path raster keeps light in register with each step.
  const room = new Uint8Array(w * h * 4),
    dimensions = new Uint16Array(w * h)
  const packed = (height, intensity) =>
    Math.min(255, Math.max(0, Math.round(height * 20))) + 256 * Math.round(intensity * 255)
  dimensions.fill(packed(high, 1))
  for (const r of plan.rooms) {
    const power =
      r.id === '7200'
        ? 0.612
        : r.b === 'DFA'
          ? 0.677
          : r.type === 'theatre'
            ? r.b === 'ETA'
              ? 0.626
              : r.b === 'AQ'
                ? 0.695
                : 0.864
            : r.type === 'gaming'
              ? 0.77
              : r.b === 'AQ' && r.id.startsWith('5')
                ? 0.739
                : 0.885
    scan(g, r.p, dimensions, packed(r.ceiling || high, power))
  }
  const levels = g.levels
  for (let i = 0; i < w * h; i++) {
    const m = i * 4
    room[m] = Math.min(255, Math.max(0, Math.round(128 + levels[i] * 20)))
    room[m + 1] = dimensions[i] & 255
    room[m + 3] = dimensions[i] >> 8
  }
  const bounds = (u, v, r, t) => [
    Math.max(0, Math.floor((u - r - x) / step)),
    Math.min(w - 1, Math.ceil((u + r - x) / step)),
    Math.max(0, Math.floor((v - t - z) / step)),
    Math.min(h - 1, Math.ceil((v + t - z) / step)),
  ]
  // Follow the treads instead of carrying the corridor's ambient light
  // and contact shadows across the opening at a constant elevation.
  const shafts = new Set()
  for (let f of levelsAt(plan.key) || []) {
    if (f.core) {
      if (shafts.has(f.core)) continue
      shafts.add(f.core)
    } else if (f !== saywell && !blussonStairs.includes(f)) continue
    const pad = f.width * 0.5 + 0.15
    const [x1, x2, z1, z2] = bounds(
      (f.x + f.endX) / 2,
      (f.z + f.endZ) / 2,
      Math.abs(f.x - f.endX) / 2 + pad,
      Math.abs(f.z - f.endZ) / 2 + pad,
    )
    for (let j = z1; j <= z2; j++)
      for (let i = x1; i <= x2; i++) {
        const u = x + i * step,
          v = z + j * step
        const [along, across] = coordinatesOn(f, u, v)
        if (along < 0 || along > f.run || Math.abs(across) > pad) continue
        const y = flightHeight(plan.key, u, v)
        const m = (i + j * w) * 4
        room[m] = Math.round(128 + y * 20)
        room[m + 1] = Math.round(Math.max(0, y + 3.08) * 20)
        room[m + 3] = Math.round(216 - 19 * Math.sin((Math.PI * along) / f.run))
      }
  }
  for (let b of blocks) {
    if (b.min > 4.41 || b.max < -5.8) continue
    const k = b.max - b.min > 1.85 ? 255 : 177
    const r = b.w + 0.034,
      d = b.d + 0.034
    const [x1, x2, z1, z2] = bounds(
      b.x,
      b.z,
      Math.abs(b.c * r) + Math.abs(b.s * d),
      Math.abs(b.c * d) + Math.abs(b.s * r),
    )
    for (let j = z1; j <= z2; j++) {
      const v = z + j * step - b.z
      for (let i = x1; i <= x2; i++) {
        const u = x + i * step - b.x
        if (Math.abs(u * b.c - v * b.s) > r || Math.abs(u * b.s + v * b.c) > d) continue
        const m = (i + j * w) * 4
        data[m] = Math.max(k, data[m])
        // Encode only full-height occluders here. A bench darkens the floor
        // underneath it, while a wall interrupts the whole column of light.
        if (k === 255) room[m + 2] = 255
      }
    }
  }
  for (const light of lights) {
    const { x: ox, z: oz, rx, rz, yaw, strength, colour } = light,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    const [x1, x2, z1, z2] = bounds(
      ox,
      oz,
      Math.abs(c * rx) + Math.abs(s * rz),
      Math.abs(c * rz) + Math.abs(s * rx),
    )
    const ic = 1 / rx,
      is = 1 / rz
    for (let j = z1; j <= z2; j++) {
      const v = z + j * step - oz
      for (let i = x1; i <= x2; i++) {
        const u = x + i * step - ox
        const localX = u * c - v * s,
          localZ = u * s + v * c
        const q = 1 - (localX * ic) ** 2 - (localZ * is) ** 2
        if (q <= 0) continue
        const index = (j * w + i) * 4 + colour
        const t = q * q * strength
        data[index] = Math.min(
          255,
          data[index] + (255 - data[index]) * (t / ((colour === 2 ? 0.697 : 1.157) + t)),
        )
        if (light.w && light.d) {
          const dx = Math.max(0, Math.abs(localX) - 0.5 * light.w),
            dz = Math.max(0, Math.abs(localZ) - 0.5 * light.d)
          const f = Math.max(0, 1 - (dx * dx + dz * dz) * 19)
          data[index + 2] = Math.max(data[index + 2], Math.round(255 * f * f))
        }
      }
    }
  }
  lights.length = 0
  g.levels = null
  function makeTexture(pixels) {
    const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.UnsignedByteType)
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.needsUpdate = true
    return map
  }
  indoorUniforms.uExtent.value.set(x - step * 0.5, z - step * 0.5, step * w, step * h)
  indoorUniforms.uPlan.value = makeTexture(data)
  indoorUniforms.uRoom.value = makeTexture(room)
}

export function irradiance(material) {
  const ground = ['carpet', 'screed', 'vinyl', 'parquet', 'terrazzo', 'quarry', 'aqTile'].includes(
    material,
  )
  const polished = [
    'screed',
    'vinyl',
    'quarry',
    'aqTile',
    'terrazzo',
    'parquet',
    'oak',
    'veneer',
  ].includes(material)
  return `
    vec2 siteUV=(P.xz-uExtent.xy)/uExtent.zw;
    vec4 volume=textureLod(uRoom,siteUV+N.xz*.287/uExtent.zw,.32);
    vec4 lighting=textureLod(uPlan,siteUV,.8);
    vec4 softLight=textureLod(uPlan,siteUV,2.37);
    vec2 inner=siteUV+N.xz*.226/uExtent.zw;
    float wall=textureLod(uRoom,inner,2.81).b;
    float corner=textureLod(uRoom,inner,4.031).b;
    float height=P.y-(volume.r*12.75-6.4);
    float ceiling=volume.g*12.75;
    float overhead=max(.0,ceiling-P.y);
    float illuminance=lighting.g;
    float fadeToEdge=1.-smoothstep(.0,1.54,min(height,overhead));
    float hot=pow(max(0.,illuminance),1.45);
    float rangeAttenuation=1.-smoothstep(.06,2.47,overhead);
    float lightLevel=.216*softLight.g+.654*hot+.429*rangeAttenuation*hot+.33*softLight.a;
    float uplight=.5+.5*N.y;
    vec3 indirect=vec3(.462,.469,.486)+vec3(1.007,.902,.768)*lightLevel;
    indirect+=vec3(.232,.342,.498)*lighting.b;
    // Difference across two broad irradiance samples approximates the
    // incoming direction. Normals facing a row of lamps or a glazed wall
    // receive more light, irrespective of the compass bearing of the room.
    vec2 offset=N.xz*.781/uExtent.zw;
    vec2 frontLight=textureLod(uPlan,siteUV+offset,2.297).gb;
    vec2 backLight=textureLod(uPlan,siteUV-offset,2.297).gb;
    vec2 direction=frontLight-backLight;
    float broad=dot(direction,vec2(.287,.449));
    indirect*=clamp(1.+broad,.702,1.506);
    indirect*=volume.a*(1.-min(.39,corner*(.173+.42*fadeToEdge)));
    ${
      ground
        ? `
      float aoFloor=lighting.r*.51+softLight.r*.339+wall*.517;
      indirect*=1.-min(.783,aoFloor);
      indirect*=.95+.055*max(0.,N.y);
    `
        : `
      float seatShadow=softLight.r*(1.-smoothstep(.06,.91,height));
      float roomShadow=wall*(.268+.502*fadeToEdge);
      float heightDim=.676+.324*smoothstep(.0,1.26,height);
      indirect*=heightDim*(1.-min(.61,roomShadow+seatShadow*.49));
      indirect*=.74+.26*uplight;
      indirect+=.142*uplight*volume.a;
      indirect+=vec3(.387,.352,.314)*lighting.a*rangeAttenuation;
    `
    }
    outgoingLight*=indirect;
    ${
      polished
        ? `
      if(N.y>.72 || (abs(N.y)>.72 && cameraPosition.y>P.y)){
        vec3 viewRay=normalize(P-cameraPosition);
        float vz=max(.015,abs(viewRay.y));
        float path=min(14.,overhead/vz);
        vec2 ceilingUV=siteUV+viewRay.xz*path/uExtent.zw;
        vec4 reflectLight=textureLod(uPlan,ceilingUV,clamp(1.15+path*.20,1.187,3.8));
        float fresnel=pow(1.-vz,2.1);
        float sheen=(.166+fresnel*.73)*(1.-lighting.r*.795);
        float reflected=${material === 'screed' ? '.618' : '.223'}*reflectLight.a+.037*reflectLight.g;
        outgoingLight+=vec3(1.,.885,.688)*reflected*sheen*volume.a*(1.-smoothstep(9.,14.,path));
      }
    `
        : ''
    }
    if(uFrame.x>0.){
      vec2 toward=uPane.zw;
      vec2 side=vec2(toward.y,-toward.x);
      vec2 local=P.xz-uPane.xy;
      float depthM=dot(local,toward);
      float onWall=dot(-uDayBeam.xz,toward);
      if(depthM>0. && depthM<10. && onWall>.078){
        float stretch=depthM/onWall;
        vec3 onGlass=P+uDayBeam.xyz*stretch;
        float xM=dot(onGlass.xz-uPane.xy,side);
        vec2 delta=vec2(uFrame.x*.5,uFrame.z*.5)-abs(vec2(xM,onGlass.y-uFrame.y));
        float penumbra=.015+.008*stretch;
        float shape=smoothstep(-penumbra,penumbra,min(delta.x,delta.y));
        float bar=abs(fract((xM/uFrame.x+.5)*uFrame.w+.5)-.5)*uFrame.x/uFrame.w;
        if (uBars.y>0.) {
          float i=clamp(floor((xM-uBars.x)/uBars.y+.5),0.,uFrame.w-2.);
          bar=min(delta.x,abs(xM-uBars.x-i*uBars.y)-.043);
        }
        float rail=abs(onGlass.y-uFrame.y+uFrame.z*.202);
        float gaps=smoothstep(.033-penumbra,.033+penumbra,min(bar,rail));
        float ndl=clamp(dot(N,uDayBeam.xyz),0.,1.);
        float weight=shape*gaps*uDayBeam.w*smoothstep(.05,.33,onWall)*(1.-smoothstep(6.35,10.,depthM));
        outgoingLight+=diffuseColor.rgb*vec3(1.,.846,.605)*ndl*weight*1.49;
      }
    }

  `
}
