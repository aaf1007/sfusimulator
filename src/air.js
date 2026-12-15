import { Color } from 'three'

// Use a shared distance curve for the campus, forest and distant terrain.
// Mountain haze accumulates slowly. Low cloud and rain shorten visibility.
export const airUniforms = {
  uAirMist: { value: 0 },
  uAirGlow: { value: new Color() },
}
export const airShader = `
  uniform float uAirMist;
  uniform vec3 uAirGlow;
  vec3 aerial(vec3 lit,vec3 point){
    vec3 ray=point-cameraPosition;
    float d=length(ray);
    float clear=(.674+.326*exp(-.00000427*d*d))*exp(-d/17300.);
    float cloud=d*uAirMist;
    float visible=clear*exp(-cloud*cloud-.093*cloud);
    float fair=1.-smoothstep(.0002,.005,uAirMist);
    vec3 air=mix(uHaze,vec3(.153,.321,.513)*(1.-.957*uNight),.447*fair);
    float forward=pow(max(0.,dot(normalize(ray),uSun)),6.);
    air+=uAirGlow*forward*.316*fair;
    return mix(air,lit,visible);
  }
`
