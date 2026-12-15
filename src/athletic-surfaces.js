import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PI, canvasMap, time, group, noise, rand, pick } from './kit.js'

function maple(c) {
  const half = [
    [0, -1],
    [0.18, -0.68],
    [0.34, -0.74],
    [0.29, -0.112],
    [0.54, -0.446],
    [0.6, -0.27],
    [0.956, -0.34],
    [0.866, 0.021],
    [0.988, 0.09],
    [0.475, 0.511],
    [0.536, 0.704],
    [0.042, 0.638],
    [0.058, 1],
    [0, 1],
  ]
  c.beginPath()
  for (let [x, z] of half) c.lineTo(x, z)
  for (let [x, z] of half.reverse()) c.lineTo(-x, z)
  c.fill()
}

// Regulation markings in metres, clipped to the floor rectangle. Each
// texture is retained only while this floor is open.
export function courtImage(width, depth, pitches, west = false) {
  const aspect = width / depth
  return canvasMap(1792, Math.round(1792 / aspect), (c, w, h) => {
    c.fillStyle = '#cca776'
    c.fillRect(0, 0, w, h)
    c.scale(w / width, h / depth)
    c.translate(width / 2, depth / 2)
    c.save()
    if (!west) c.rotate(PI / 2)
    const span = Math.max(width, depth)
    for (let j = -span / 2 - 0.11; j <= span / 2; j += 0.115) {
      let x = -span / 2 - rand(0, 1.314)
      while (x < span / 2) {
        const n = rand(0.79, 2.191)
        c.fillStyle = pick([
          '#d7ad7e',
          '#d4a67a',
          '#daa974',
          '#d1a572',
          '#dab883',
          '#cda173',
          '#e0b482',
          '#d9b482',
        ])
        c.fillRect(x, j, n - 0.009, 0.109)
        c.fillStyle = 'rgba(255,245,196,.13)'
        c.fillRect(x + 0.012, j + 0.023, n * 0.723, 0.009)
        c.fillStyle = 'rgba(113,76,39,.18)'
        c.fillRect(x, j + n * 0.033, n * 0.683, 0.006)
        x += n
      }
    }
    c.restore()
    function ring(x, y, r, a = 0, b = 2 * PI) {
      c.beginPath()
      c.arc(x, y, r, a, b)
      c.stroke()
    }
    for (let [u, v, a, len, b] of pitches) {
      c.save()
      c.translate(u, v)
      c.rotate(a)
      c.lineWidth = 0.054
      if (west) {
        c.fillStyle = '#a30e28'
        c.fillRect(-b / 2 - 1.375, -len / 2 - 1.12, b + 2.75, 1.12)
        c.fillRect(-b / 2 - 1.375, len / 2, b + 2.75, 1.12)
        for (let s of [-1, 1]) c.fillRect((s * b) / 2 - (s < 0 ? 1.375 : 0), -len / 2, 1.375, len)
      }
      for (let s of [-1, 1]) {
        c.save()
        c.translate(0, (-s * len) / 2)
        if (s === -1) c.rotate(PI)
        if (west) {
          c.fillStyle = '#ac102e'
          c.fillRect(-2.45, 0, 4.9, 5.81)
          c.fillStyle = 'white'
          c.font = '900 0.75px Arial'
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.fillText('S I M O N    F R A S E R', 0, -0.545, b * 0.745)
        }
        c.strokeStyle = west ? '#f1e9e0' : '#382f28'
        c.strokeRect(-2.45, 0, 4.9, 5.81)
        c.beginPath()
        c.arc(0, 1.575, 1.239, 0, PI)
        c.stroke()
        for (let i = 0; i < 4; i++)
          for (let j of [-1, 1]) c.fillRect(j * 2.46 - 0.1, 1.56 + i * 0.907, 0.187, 0.055)
        c.strokeStyle = west ? '#95112a' : '#382d25'
        ring(0, 5.81, 1.798, 0, PI)
        c.save()
        c.setLineDash([0.43, 0.42])
        ring(0, 5.81, 1.798, PI, 2 * PI)
        c.restore()
        const r = Math.min(6.75, b * 0.477),
          side = Math.min(6.6, b * 0.459)
        const angle = Math.acos(side / r)
        c.beginPath()
        c.moveTo(side, 0)
        c.lineTo(side, 1.575 + Math.sin(angle) * r)
        c.arc(0, 1.575, r, angle, PI - angle)
        c.lineTo(-side, 0)
        c.stroke()
        if (!west) {
          c.lineWidth = 0.042
          c.strokeStyle = '#1c6a86'
          c.strokeRect(-4.5, len * 0.5 - 9, 9, 9)
          c.strokeRect(-4.5, len * 0.5 - 3, 9, 3)
        }
        c.restore()
      }
      c.strokeStyle = west ? '#9e1733' : '#272526'
      c.strokeRect(-b / 2, -len / 2, b, len)
      c.beginPath()
      c.moveTo(-b / 2, 0)
      c.lineTo(b / 2, 0)
      c.stroke()
      ring(0, 0, 1.798)
      if (west) {
        c.save()
        c.rotate(-PI / 2)
        c.fillStyle = '#ab112e'
        c.beginPath()
        c.roundRect(-2.268, -2.141, 4.536, 4.282, 0.689)
        c.fill()
        c.fillStyle = '#fff'
        c.scale(1.818, 1.841)
        maple(c)
        c.restore()
      }
      c.restore()
    }
  })
}
const vertex =
  'varying vec2 vSurface;\n' +
  Reflector.ReflectorShader.vertexShader.replace('vUv =', 'vSurface=uv; vUv =')
const common = `
  varying vec4 vUv;
  varying vec2 vSurface;
  uniform sampler2D tDiffuse, pattern, randomMap;
  uniform float seconds;
`
const glassy =
  common +
  `
  void main(){
    vec2 uv=vUv.xy/vUv.w;
    vec3 timber=texture2D(pattern,vSurface).rgb;
    vec2 grain=texture2D(randomMap,vSurface*vec2(2.4,27.)).rg-.5;
    vec2 p=uv+grain*.0026;
    vec3 r=texture2D(tDiffuse,p).rgb*.4;
    for(int j=0;j<4;j++){
      vec2 off=vec2(j%2==0?.002:-.002,j<2?.004:-.004);
      r+=texture2D(tDiffuse,p+off).rgb*.15;
    }
    float edge=min(min(vSurface.x,1.-vSurface.x),min(vSurface.y,1.-vSurface.y));
    float reflectance=.088+.105*smoothstep(2.,16.,abs(vUv.w));
    vec3 col=mix(timber*(.772+grain.y*.088),min(r,vec3(2.7)),reflectance);
    col*=.71+.29*smoothstep(.0,.094,edge);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
const pool =
  common +
  `
  uniform vec2 area;
  uniform float lanes;
  void main(){
    vec2 p=vSurface*area;
    vec2 uv=vUv.xy/vUv.w;
    vec2 a=texture2D(randomMap,p*vec2(.024,.011)+seconds*vec2(.0017,.006)).rg-.5;
    vec2 b=texture2D(randomMap,p*vec2(.009,.026)-seconds*vec2(.006,.002)).rg-.5;
    vec2 ripple=a*.012+b*.008;
    vec3 reflection=texture2D(tDiffuse,uv+ripple).rgb;
    vec2 bottom=p+ripple*7.;
    vec2 tile=fract(bottom*5.);
    float caustic=pow(max(.0,1.-abs(a.x+b.x)*6.8),4.);
    vec3 col=mix(vec3(.013,.217,.245),vec3(.037,.481,.469),.59+.26*b.y+.15*a.y);
    col*=1.-.141*(1.-smoothstep(0.,.064,min(tile.x,tile.y)));
    if(lanes>.5){
      float q=abs(fract(bottom.x*lanes/area.x)-.5)*area.x/lanes;
      float d=min(bottom.y,area.y-bottom.y);
      float strip=1.-smoothstep(.091,.136,q);
      if(q<.51&&abs(d-1.72)<.125)strip=1.;
      col=mix(col,vec3(.007,.079,.118),strip*smoothstep(1.57,1.69,d)*.89);
    }
    col+=caustic*vec3(.036,.091,.087);
    float edge=min(min(p.x,area.x-p.x),min(p.y,area.y-p.y));
    float fres=.21+.419*smoothstep(2.,22.,abs(vUv.w));
    col=mix(col,min(reflection,vec3(2.)),fres);
    col*=.631+.369*smoothstep(.0,.51,edge);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
export function surface(x, y, z, w, d, map, lanes = 0) {
  const mesh = new Reflector(new T.PlaneGeometry(w, d), {
    textureWidth: 832,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.00092,
    shader: { ...Reflector.ReflectorShader, vertexShader: vertex, fragmentShader: map ? glassy : pool },
  })
  Object.assign(mesh.material.uniforms, {
    pattern: { value: map },
    seconds: time,
    randomMap: { value: noise },
    area: { value: new T.Vector2(w, d) },
    lanes: { value: lanes },
  })
  mesh.position.set(x, y, z)
  mesh.rotation.x = -PI / 2
  mesh.userData.release = () => {
    mesh.dispose()
    map?.dispose()
  }
  mesh.userData.range = map ? Math.max(w, d) * 0.83 : 31
  group('indoors').add(mesh)
}
