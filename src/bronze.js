import * as T from 'three'
import { addMesh, canvasMap, geometry, noise, night, sunDir, group, PI, spot } from './kit.js'
import { statueGeometry } from './statue.js'
import { block, walkSurface } from './space.js'

function alloy() {
  const shirt = canvasMap(512, 256, (g, w, h) => {
    g.fillStyle = 'black'
    g.fillRect(0, 0, w, h)
    g.textAlign = 'center'
    g.fillStyle = 'white'
    g.font = 'bold 72px Arial'
    g.fillText('MARATHON', 256, 105, 454)
    g.fillText('OF HOPE', 256, 187, 400)
  })
  const material = new T.MeshLambertMaterial({ color: 0x5b5753, vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (program) => {
    Object.assign(program.uniforms, {
      grain: { value: noise },
      lettering: { value: shirt },
      light: sunDir,
      darkness: night,
    })
    program.vertexShader =
      'varying vec3 local; varying vec3 world;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocal=position;world=(modelMatrix*vec4(position,1.)).xyz;',
      )
    program.fragmentShader =
      'uniform sampler2D grain,lettering; uniform vec3 light; uniform float darkness; varying vec3 local; varying vec3 world;\n' +
      program.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 p=world.xy+vec2(.63,-.92)*world.z;
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 v=normalize(cameraPosition-world);
      vec3 b=texture2D(grain,p*vec2(.086,.018)).rgb;
      float patina=smoothstep(.566,.944,b.g+.26*b.b)*.54;
      float fres=pow(1.-abs(dot(v,n)),3.);
      vec3 ray=reflect(-v,n);
      vec3 sky=mix(vec3(.028,.018,.011),vec3(.309,.309,.286),smoothstep(-.13,.68,ray.y));
      float sparkle=pow(max(dot(ray,light),0.),21.);
      vec3 gilt=vec3(.51,.479,.438);
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.51,1.02,1.24),patina*(.86+.14*n.y));
      outgoingLight+=((.33+fres)*sky*mix(gilt,vec3(.431,.587,.574),patina)+0.32*gilt*sparkle)*(.96-.91*darkness);
      outgoingLight*=.85+.30*texture2D(grain,p*.976).r;
      if(local.z>.257 && local.z<.44 && abs(local.x)<.264){
        vec2 uv=vec2(.5+local.x*1.87,.5+(local.y-2.115+.25*local.x*local.x)*3.68);
        float relief=texture2D(lettering,uv).r;
        float rim=texture2D(lettering,uv+vec2(.003,.009)).r;
        outgoingLight*=1.+.22*relief+.59*(relief-rim);
      }
      #include <opaque_fragment>
    `,
      )
  }
  return material
}
function footing(x, y, z) {
  const pos = [],
    idx = []
  const bottom = [
    [-1.494, -1.186],
    [1.494, -1.186],
    [1.494, 1.186],
    [-1.494, 1.186],
  ]
  for (const [w, d, h] of [
    [1, 1, 0],
    [1, 1, 0.062],
    [0.574, 0.461, 0.446],
    [0.569, 0.459, 0.465],
  ]) {
    for (const [a, b] of bottom) pos.push(x + a * w, y + h, z + b * d)
  }
  for (let j = 4; j < 16; j++) {
    const k = j % 4 === 3 ? j - 3 : j + 1
    idx.push(j - 4, j, k, k, k - 4, j - 4)
  }
  idx.push(12, 15, 13, 13, 15, 14)
  const plinth = geometry(pos, idx).toNonIndexed()
  plinth.computeVertexNormals()
  const st = plinth.getAttribute('position')
  const uv = []
  for (let i = 0; i < st.count; i++) {
    uv.push((st.getX(i) - x) * 0.71, (st.getZ(i) - z) * 0.71)
  }
  plinth.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const aggregate = canvasMap(512, 512, (g, w, h) => {
    const data = g.createImageData(w, h)
    let seed = 9131
    for (let i = 0; i < data.data.length; i += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0
      const v = 156 + (seed >> 25)
      data.data.set([v + 5, v + 1, v - 6, 255], i)
    }
    g.putImageData(data, 0, 0)
  })
  aggregate.wrapS = aggregate.wrapT = T.RepeatWrapping
  const mat = new T.MeshLambertMaterial({ map: aggregate, side: T.DoubleSide })
  addMesh(plinth, mat, group('quad'))
  walkSurface(x, z, 2.988, 2.372, (u, v) => {
    const side = Math.max((Math.abs(u - x) - 0.849) / 0.645, (Math.abs(v - z) - 0.543) / 0.643)
    return y + 0.06 + 0.405 * (1 - Math.max(0, Math.min(1, side)))
  })
  for (const s of [-1, 1]) {
    const plaque = canvasMap(720, 440, (g, w, h) => {
      g.fillStyle = '#413e34'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = '#897957'
      g.lineWidth = 5
      g.strokeRect(12, 12, w - 24, h - 24)
      g.textAlign = 'center'
      g.fillStyle = '#bfaf90'
      g.font = '600 70px Georgia'
      g.fillText('TERRY FOX', w / 2, 141)
      g.font = '43px Georgia'
      g.fillText(s > 0 ? '1958   –   1981' : 'Simon Fraser University', w / 2, 226)
      g.fillRect(w / 2 - 72, 267, 144, 3)
      g.font = 'italic 45px Georgia'
      g.fillText(s > 0 ? 'Marathon of Hope' : 'September 19, 2001', w / 2, 340)
    })
    const panel = addMesh(
      new T.PlaneGeometry(0.783, 0.48),
      new T.MeshLambertMaterial({ map: plaque }),
      group('quad'),
      false,
    )
    panel.position.set(x, y + 0.267, z + s * 0.869)
    panel.rotation.set(-1.027, s > 0 ? 0 : PI, 0, 'YXZ')
  }
}

export function memorial() {
  const x = 38.488,
    z = -6.841,
    h = 2.08
  footing(x, h, z)
  const cast = addMesh(statueGeometry(), alloy(), group('quad'))
  cast.name = 'Terry Fox Statue'
  cast.position.set(x, h + 0.462, z)
  cast.rotation.y = -PI / 2
  spot(x - 0.334, h + 0.47, z + 0.104, 0.763, 0.361)
  spot(x + 0.343, h + 0.47, z - 0.061, 0.47, 0.291)
  block(x, h + 1.895, z, 1.26, 2.9, 0.856)
}
