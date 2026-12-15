// West end of Convocation Mall. The low circular pool has a raised spray
// plate, an open reveal below the metal seat, and low bubbling nozzles.
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { time, noise, night, sunDir, metal, PI, TAU, box, beam, cyl, spot, scene } from './kit.js'
import { block } from './space.js'
import { benches } from './garden.js'

const x = -233.315,
  z = -0.614,
  surface = -5.898,
  base = -6
const centre = 1.306,
  radius = 4.008,
  ringRadius = 0.967
export function fountainDistance(position) {
  return Math.hypot(x - position.x, z - position.z, surface - position.y)
}
function pool() {
  const shader = Reflector.ReflectorShader
  const water = new Reflector(new T.CircleGeometry(radius, 88), {
    textureWidth: 512,
    textureHeight: 384,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      ...shader,
      vertexShader:
        'varying vec3 disk;\n' + shader.vertexShader.replace('vUv =', 'disk=position; vUv ='),
      fragmentShader: `
      varying vec4 vUv;
      varying vec3 disk;
      uniform sampler2D tDiffuse,uNoise;
      uniform float uTime,uNight;
      uniform vec3 uSun;
      void main(){
        vec2 p=disk.xy;
        float r=length(p);
        vec2 radial=p/max(.01,r);
        vec3 l=texture2D(uNoise,p*.036+vec2(.008,.016)*uTime).rgb-.5;
        vec3 g=texture2D(uNoise,p*.111+vec2(-.026,.013)*uTime).rgb-.5;
        float a=sin(r*28.-uTime*9.+l.x*2.);
        float b=cos(r*46.-uTime*11.2+g.y*1.6);
        vec2 d=(l.xy*.294+g.yz*.153+radial*(.15*a+.043*b))*(1.532-r*.227);
        vec3 normal=normalize(vec3(d.x,1.,-d.y));
        vec3 ray=normalize(cameraPosition-vec3(-233.315+p.x,-5.898,-.614-p.y));
        vec3 mirror=texture2D(tDiffuse,vUv.xy/vUv.w+d*.073).rgb;
        float fresnel=pow(clamp(1.-dot(normal,ray),0.,1.),2.412);
        vec3 gravel=vec3(.145,.127,.089)*(1.+.26*a+.18*b+g.x*.458);
        vec3 colour=mix(gravel*(1.-uNight*.945),mirror*vec3(.748,.86,.891),.22+.67*fresnel);
        float spec=pow(max(dot(reflect(-uSun,normal),ray),0.),79.);
        colour+=(1.-uNight)*vec3(1.31,1.33,1.41)*(spec*2.752+smoothstep(.88,1.,l.x+g.y));
        colour+=vec3(.477,.596,.714)*max(0.,1.-(r-1.31)*4.)*(.64+.35*g.z+.26*b);
        colour*=1.-.71*smoothstep(3.52,4.08,r);
        gl_FragColor=vec4(colour,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    },
  })
  Object.assign(water.material.uniforms, {
    uTime: time,
    uNight: night,
    uNoise: { value: noise },
    uSun: sunDir,
  })
  water.position.set(x, surface, z)
  water.rotation.x = -PI / 2
  water.userData.range = 43
  scene.add(water)
  return water
}
function spray() {
  // Generate compact columns and droplets on the GPU. Droplets leave
  // the ring under a vertical impulse and fall back under gravity.
  const uniforms = { uTime: time, uNight: night, uNoise: { value: noise } }
  const n = 22,
    traces = 57,
    source = [],
    velocities = [],
    foam = []
  const funnels = new T.InstancedBufferGeometry().copy(new T.CylinderGeometry(0.017, 0.065, 1, 8, 14))
  const seed = (i) => (((Math.sin(i * 127.13 + 77.96) * 15432.862) % 1) + 1) % 1
  for (let i = 0; i <= n; i++) {
    const a = (i * TAU) / n,
      r = i === n ? 0 : ringRadius
    const dx = Math.sin(a) * r,
      dz = Math.cos(a) * r,
      h = i === n ? 1.019 : 0.631 + 0.229 * seed(i + 218)
    foam.push(dx, dz, h, seed(i))
    for (let j = 0; j < traces; j++) {
      const k = i * traces + j,
        b = seed(k + 1168) * TAU,
        run = seed(k + 338)
      const splash = j % 5 === 0
      const v =
        Math.sqrt(2 * 9.81 * h) * (splash ? 0.19 + 0.27 * seed(k + 852) : 0.86 + 0.268 * seed(k + 619))
      const speed = (splash ? 0.9 : 0.37) * (0.45 + run)
      source.push(dx, dz, seed(k))
      velocities.push(Math.sin(b) * speed, v, Math.cos(b) * speed, 0.01 + 0.031 * seed(k + 951))
    }
  }
  funnels.instanceCount = n + 1
  funnels.setAttribute('jet', new T.InstancedBufferAttribute(new Float32Array(foam), 4))
  const body = new T.Mesh(
    funnels,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
      attribute vec4 jet;
      uniform float uTime;
      varying float height,seed;
      void main(){
        float f=position.y+.5;
        float p=61.32*jet.w+uTime*4.74;
        float h=jet.z*(1.+.14*sin(p-7.*f)+.075*cos(p*1.717));
        vec2 drift=vec2(cos(p*2.-14.*f),sin(p-13.*f))*(.009+f*.023);
        vec2 g=jet.xy+position.xz*(1.176+.324*sin(44.*f-p*4.9))*(1.+.133*cos(75.*f+p))+drift;
        height=f;seed=jet.w;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(g.x,f*h,g.y,1.);
      }`,
      fragmentShader: `
      uniform float uTime,uNight;
      uniform sampler2D uNoise;
      varying float height,seed;
      void main(){
        float v=texture2D(uNoise,vec2(seed,height*.21-uTime*.637)).r;
        vec3 color=mix(vec3(.491,.702,.78),vec3(1.866,1.92,1.957),v);
        gl_FragColor=vec4(color*(1.-.43*uNight),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  const drops = new T.BufferGeometry()
  drops.setAttribute('position', new T.Float32BufferAttribute(source, 3))
  drops.setAttribute('speed', new T.Float32BufferAttribute(velocities, 4))
  const particles = new T.Points(
    drops,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float uTime;
      attribute vec4 speed;
      varying float fade;
      void main(){
        float end=2.*speed.y/9.81;
        float t=fract(uTime/end+position.z)*end;
        vec3 p=vec3(position.x,0.,position.y)+speed.xyz*t;
        p.y-=4.905*t*t;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float pixels=625.*speed.w*projectionMatrix[1][1]/max(.15,-mv.z);
        fade=clamp(pixels*.76,.034,1.)*smoothstep(0.,.041,p.y);
        gl_PointSize=clamp(pixels,1.,16.);
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `
      varying float fade;
      uniform float uNight;
      void main(){
        float d=length(gl_PointCoord-vec2(.5));
        if(d>.5)discard;
        gl_FragColor=vec4(vec3(1.54,1.765,1.922)*(1.-.641*uNight),fade*(1.-smoothstep(.06,.51,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  for (let node of [body, particles]) {
    node.position.set(x, surface + 0.228, z)
    node.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.547, 0), 2.046)
    scene.add(node)
  }
}
export function fountain() {
  cyl(x, base + 0.043, z, 4.071, 4.164, 0.118, 0x3f4347, 'plain', 80)
  cyl(x, surface + 0.092, z, centre, centre + 0.027, 0.26, 0x444b50, 'plain', 48)
  cyl(x, surface + 0.224, z, centre - 0.011, centre - 0.012, 0.014, 0xc7e5ef, 'basin', 48)
  cyl(x, surface + 0.235, z, 1.235, 1.243, 0.007, 0xbddee8, 'clearRail', 56)
  spot(x, base, z, 10.49, 10.49)
  for (let i = 0; i < 64; i++) {
    const a = (i * TAU) / 64,
      u = Math.sin(a),
      v = Math.cos(a)
    const piece = (r, h, w, d, t, color, mat = 'plain') =>
      box(x + r * u, base + h, z + r * v, w, t, d, color, mat, a)
    const width = 2 * 4.287 * Math.tan(PI / 64)
    piece(4.041, 0.093, width, 0.102, 0.144, 0x363c3e)
    piece(4.272, 0.426, width + 0.009, 0.566, 0.038, 0x6f777b)
    piece(4.327, 0.331, width + 0.006, 0.045, 0.182, 0x45484a)
    piece(4.042, 0.435, width - 0.023, 0.026, 0.018, 0xc4ccd1)
    if (i % 4 === 0) piece(4.281, 0.224, 0.042, 0.526, 0.434, metal)
    block(x + u * 4.234, base + 0.176, z + v * 4.234, 0.483, 0.729, 0.625, a)
    if (i % 3 === 2)
      benches.push({ x: x + 4.277 * u, y: base + 1.176, z: z + 4.277 * v, angle: a, outdoor: true })
    if (i % 8 === 4) piece(4.014, 0.079, 0.187, 0.076, 0.093, 0xe8fbff, 'lit')
  }
  // A few overlapping low blocks close the basin interior to landings.
  for (let i = -8; i <= 8; i++)
    block(x, base + 0.214, z + i * 0.485, 2 * Math.sqrt(16.1 - (i * 0.485) ** 2), 0.532, 0.52)
  spray()
  return pool()
}
