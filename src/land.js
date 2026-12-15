import * as T from 'three'
import { addMesh, geometry, scene, mat } from './kit.js'
import { terrain } from './space.js'
// Layer 3 also supplies the short strip of terrain between an indoor
// window and the outside of the coarser survey shell.
export const foregroundLayer = 3
export const windowWell = new T.Vector4(0, 0, 0, 0)
export function land(map, roads) {
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const ground = mat('lawn').clone()
  ground.map = map
  roads.anisotropy = 4
  ground.onBeforeCompile = (s) => {
    mat('lawn').onBeforeCompile(s)
    s.uniforms.roadField = { value: roads }
    // Several lower rooms open onto cut-in terraces. The four-metre
    // height grid can bridge these recesses, especially in Brown Hall.
    s.uniforms.uWindowWell = { value: windowWell }
    s.vertexShader =
      'uniform vec4 uWindowWell;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(uWindowWell.w>0.){
        float dist=distance(transformed.xz,uWindowWell.xy);
        float drop=1.-smoothstep(uWindowWell.w,uWindowWell.w+5.4,dist);
        transformed.y-=max(0.,transformed.y-uWindowWell.z)*drop;
      }`,
      )
    s.fragmentShader =
      'uniform sampler2D roadField;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      {
      vec3 rr=texture2D(roadField,vMapUv).rgb;
      vec2 f=max(vec2(.004),fwidth(rr.rg)*.61);

      float endjoint=gridline(vSite.xz*.5714,.009);
      float pass=smoothstep(.50-f.x,.5+f.x,rr.r);
      float veh=smoothstep(.50-f.y,.5+f.y,rr.g);
      float edge=smoothstep(.431-f.y,.431+f.y,rr.g)-smoothstep(.501-f.y,.501+f.y,rr.g);
      float line=smoothstep(.498-f.y,.498+f.y,rr.g)-smoothstep(.519-f.y,.519+f.y,rr.g);
      float seam=gridline(vSite.xz*.5714,.0068);
      float grain=texture2D(uNoise,vSite.xz*.337).r-.5;
      vec3 concrete=vec3(.557,.515,.436)*(.98+.12*grain-.27*seam);
      vec3 asph=vec3(.132,.134,.141)*(1.+.27*grain+.11*texture2D(uNoise,vSite.xz*.012).g);
      asph=mix(asph,vec3(.85,.56,.156),smoothstep(.403,.45,rr.b)*.9);
      float paint=1.-smoothstep(.008,.017+f.y,abs(rr.g-.657));
      asph=mix(asph,vec3(.71,.65,.49),paint*.51);
      diffuseColor.rgb=mix(diffuseColor.rgb,concrete,pass);
      diffuseColor.rgb=mix(diffuseColor.rgb,asph,veh);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.466,.426,.363)*(1.-endjoint*.17),edge);
      diffuseColor.rgb*=1.-line*.65;
      vec2 remaining=min(vec2(1180.,960.)-vSite.xz,vSite.xz+vec2(1500.,640.));
      float rim=1.-smoothstep(18.,199.,min(remaining.x,remaining.y)+grain*19.);
      vec3 treeLine=mix(vec3(.036,.086,.071),vec3(.092,.175,.108),texture2D(uNoise,vSite.xz*.000163).g);
      diffuseColor.rgb=mix(diffuseColor.rgb,treeLine,rim*(1.-.58*veh));
      }
    `,
      )
  }
  ground.customProgramCacheKey = () => 'ground'
  for (let X = 0; X < 670; X += 64)
    for (let Z = 0; Z < 400; Z += 64) {
      const pos = [],
        uv = [],
        idx = [],
        w = Math.min(64, 670 - X),
        d = Math.min(64, 400 - Z)
      for (let j = 0; j <= d; j++) {
        for (let i = 0; i <= w; i++) {
          const x = (X + i) * 4 - 1500,
            z = (Z + j) * 4 - 640
          const k = pos.length / 3
          pos.push(x, terrain(x, z), z)
          uv.push((X + i) / 670, 1 - (Z + j) / 400)
          if (i < w && j < d) idx.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2)
        }
      }
      const tile = addMesh(geometry(pos, idx, null, uv), ground, scene, false, true)
      tile.layers.enable(foregroundLayer)
    }
}
