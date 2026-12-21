// Trees distant enough that individual branches are smaller than a pixel
// use relit cutouts, with the same position and height as the nearby meshes.
import * as T from 'three'
import { night, haze, sunDir, climate } from './kit.js'
import { airShader, airUniforms } from './air.js'

// Use the same crown for the scene, campus map and baked shadows.
export function treeSize(x, z, height) {
  // A green roof over the AQ–Saywell link was picked up as a tree.
  if (x === 103 && z === -70) return [0, 0]
  if (x >= -12 && x < 0.5 && z >= 217 && z < 229) {
    const h = height * (z < 224 ? 0.28 : 0.47)
    return [h, h * 0.612]
  }
  // Leave the TASC 2 level sign readable from the east path.
  if (x === 146 && z === 190) return [height, height * 0.38]
  // Thin overhanging crowns beside entrances and access paths.
  const pruned =
    (x === -604 && z === -54) ||
    (x === -525 && z === 34) ||
    ((x === 88 || x === 99) && z === -63) ||
    (x === 145 && z === -112) ||
    (x === 146 && z === -107) ||
    (x === 150 && z === 87) ||
    (x >= 176 && x < 271 && z >= 212 && z < 224)
  return [height, pruned ? height * 0.51 : height]
}

export function skylineTrees(group, atlas, trees) {
  const origin = new T.Vector3(),
    cutoff = { value: 192 }
  atlas.colorSpace = T.NoColorSpace
  const material = new T.ShaderMaterial({
    uniforms: {
      ...airUniforms,
      uCanopy: { value: atlas },
      uCenter: { value: origin },
      uCut: cutoff,
      uClimate: climate,
      uHaze: haze,
      uNight: night,
      uSun: sunDir,
    },
    side: T.DoubleSide,
    alphaToCoverage: true,
    vertexShader: `
      attribute vec3 base,shape,tint;
      varying vec2 vAtlas;
      varying vec3 vInk,site,right,up;
      uniform vec3 uCenter;
      uniform float uCut;
      void main(){
        vec3 delta=base+vec3(0.,shape.x*.5,0.)-uCenter;
        if(dot(delta,delta)<uCut*uCut){
          gl_Position=vec4(3.,3.,3.,1.);
          return;
        }
        vec3 face=normalize(cameraPosition-base);
        right=length(face.xz)<.00001 ? vec3(1.,0.,0.) : normalize(vec3(face.z,0.,-face.x));
        float elevation=max(0.,face.y);
        up=normalize(mix(vec3(0.,1.,0.),cross(face,right),elevation));
        float pine=step(4.,shape.z);
        float h=shape.x*(1.068-elevation*elevation*mix(.19,.398,pine));
        float width=shape.y*mix(1.031,.813,pine);
        site=base+vec3(0.,shape.x*.478,0.)+position.x*right*width+position.y*up*h;
        vec2 cell=vec2(mod(shape.z,4.),1.-pine);
        vAtlas=(cell+.012+uv*.976)*vec2(.25,.5);
        vInk=tint;
        gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
      }`,
    fragmentShader: `
      varying vec2 vAtlas;
      varying vec3 vInk,site,right,up;
      uniform sampler2D uCanopy;
      uniform vec3 uSun,uHaze,uClimate;
      uniform float uNight;
      ${airShader}
      void main(){
        vec4 leaf=texture2D(uCanopy,vAtlas);
        if(leaf.a<.298)discard;
        vec2 a=(leaf.rg-.502)*2.16;
        vec3 n=normalize(right*a.x+up*a.y+cross(right,up)*sqrt(max(.06,1.-dot(a,a))));
        float beam=dot(uSun,n);
        vec3 bark=vec3(.109,.079,.057);
        vec3 color=mix(bark,vInk,smoothstep(.133,.25,leaf.b));
        float lit=.456+.234*n.y+.883*max(0.,beam)+.266*max(-beam,0.);
        color*=lit*(.268+1.191*leaf.b);
        if(uClimate.z>.01){
          float snow=smoothstep(.32,.764,.371*n.y+leaf.b*.741);
          color=mix(color,vec3(.574,.663,.749)*lit*leaf.b,uClimate.z*snow);
        }
        color*=1.-.886*uNight;
        gl_FragColor=vec4(aerial(color,site),smoothstep(.283,.751,leaf.a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const quad = new T.PlaneGeometry(),
    tiles = new Map()
  for (const tree of trees) {
    const k = Math.floor(tree[0] / 441) + Math.floor(tree[2] / 441) * 1024
    if (!tiles.has(k)) tiles.set(k, [])
    tiles.get(k).push(tree)
  }
  for (const all of tiles.values()) {
    const g = new T.InstancedBufferGeometry().copy(quad)
    const base = [],
      shape = [],
      ink = []
    for (const [x, y, z, h, w, s, color] of all) {
      base.push(x, y, z)
      shape.push(h, w, s)
      ink.push(color.r, color.g, color.b)
    }
    g.instanceCount = all.length
    g.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(base), 3))
    g.setAttribute('shape', new T.InstancedBufferAttribute(new Float32Array(shape), 3))
    g.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(ink), 3))
    g.boundingSphere = new T.Box3()
      .setFromArray(base)
      .expandByScalar(36)
      .getBoundingSphere(new T.Sphere())
    const m = new T.Mesh(g, material)
    m.name = 'Forest slopes'
    group.add(m)
  }
  return (x, y, z, radius) => {
    origin.set(x, y, z)
    cutoff.value = radius
  }
}

// Continue stands just beyond the high-resolution campus grid. A tree can
// grow only on a forest cell of the regional surface, outside the campus.
export function forestEdge(mesh, land) {
  const canvas = document.createElement('canvas')
  canvas.width = land.image.width
  canvas.height = 188
  const ctx = canvas.getContext('2d')
  ctx.drawImage(land.image, 0, 0)
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const pos = mesh.geometry.attributes.position.array
  const trees = []
  let seed = 63854
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const sections = 1024,
    stride = sections + 1
  for (let j = 0; j < 38; j++) {
    const depth = 180 * (300 ** (j / 149) - 1)
    const span = (depth + 180) * (300 ** (1 / 149) - 1)
    for (let i = 0; i < sections; i++) {
      const k = 3 * ((j + 1) * stride + i)
      if (pixels[(j * 4 * canvas.width + i * 3) * 4 + 1] < 139) continue
      const area = (span * Math.hypot(pos[k], pos[k + 2]) * Math.PI * 2) / sections
      const count = Math.floor(area / 138 + rand())
      for (let t = 0; t < count; t++) {
        const q = rand(),
          w = rand()
        const point = (o) =>
          (pos[k + o] * (1 - q) + pos[k + o + 3] * q) * (1 - w) +
          (pos[k + o + stride * 3] * (1 - q) + pos[k + o + (stride + 1) * 3] * q) * w
        const h = (12.5 + 15 * rand()) * Math.min(1, Math.max(0.084, (563 - depth) / 257))
        if (h < 3) continue
        const evergreen = rand() > 0.289 * Math.exp(-depth / 222)
        const hues = evergreen
          ? [0x305f4a, 0x365f46, 0x466740, 0x395d4a, 0x506c3d]
          : [0x7a8d3c, 0x617f4b, 0x8e934a, 0xad6d38, 0xb69b41]
        const c = new T.Color(hues[Math.floor(rand() * hues.length)])
        trees.push([
          point(0),
          point(1) - 0.31,
          point(2),
          h,
          h * (0.85 + rand() * 0.46),
          Math.floor(rand() * 4) + (evergreen ? 4 : 0),
          c,
        ])
      }
    }
  }
  canvas.width = canvas.height = 1
  return trees
}
