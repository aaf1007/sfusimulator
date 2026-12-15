// Cross-fade the directional samples of one cloud volume. Both the sky and
// the glazing sample it in world space, including when viewed in a mirror.
import * as T from 'three'

const weights = [
  new T.Vector4(1, 0, 0, 0),
  new T.Vector4(0, 1, 0, 0),
  new T.Vector4(0, 0, 1, 0),
  new T.Vector4(0, 0, 0, 1),
  new T.Vector4(0.64, 0.36, 0, 0),
]
export const cloudUniforms = {
  uBillows: { value: null },
  uScatter: { value: null },
  uBeam: { value: new T.Vector4() },
  uCloudLight: { value: new T.Color() },
  uOvercast: { value: 0 },
}
export function cloudAtlas(ambient, sun) {
  for (const tex of [ambient, sun]) {
    tex.wrapS = T.RepeatWrapping
    tex.colorSpace = T.NoColorSpace
    tex.anisotropy = 2
  }
  cloudUniforms.uBillows.value = ambient
  cloudUniforms.uScatter.value = sun
}
export function sunThroughClouds(day, color, cover) {
  const i = Math.floor(day)
  cloudUniforms.uBeam.value.lerpVectors(weights[i % 5], weights[(i + 1) % 5], day % 1)
  cloudUniforms.uCloudLight.value.copy(color)
  cloudUniforms.uOvercast.value = cover
}
export const cloudShader = `
  uniform sampler2D uBillows,uScatter;
  uniform vec4 uBeam;
  uniform vec3 uCloudLight;
  uniform float uOvercast;
  vec4 cumulus(vec3 rd,float blur){
    vec3 r=rd;
    vec2 wind=vec2(.478*sin(uTime*.00681),.236*sin(uTime*.00513));
    float h=max(0.,r.y);
    r.xz+=h*(.000436*cameraPosition.xz-wind);
    r.y*=1.-cameraPosition.y*.000428;
    r=normalize(r);
    vec2 u=vec2(atan(r.z,r.x)*.15915494+.5,asin(clamp(r.y,0.,1.))*.63661977);
    // Differentiate across the longitude seam along the short arc.
    vec2 dx=dFdx(u),dy=dFdy(u);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    vec3 fog=textureGrad(uBillows,u,dx*blur,dy*blur).rgb;
    vec3 lit=textureGrad(uScatter,u,dx*blur,dy*blur).rgb;
    float through=dot(vec4(lit.r,fog.b,lit.gb),uBeam);
    float direct=clamp(dot(rd,uSun),0.,1.);
    float edge=1.-smoothstep(.02,.94,fog.g);
    float radiant=through*(1.337+.93*pow(direct,7.)+edge*.693)+fog.g*.048;
    vec3 diffuse=mix(vec3(.687,.767,.949),uHaze,.41);
    vec3 color=diffuse*(.677*fog.r+.142*fog.g)*(1.-uNight*.926)+
      uCloudLight*radiant*(1.-.712*uNight);
    color+=uCloudLight*(.28*pow(direct,23.)+.784*pow(direct,128.))*(.21*fog.g+through);
    return vec4(color,fog.g)*smoothstep(.015,.083,h);
  }
`
