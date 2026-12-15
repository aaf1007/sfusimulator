import { cameraShelter } from './daylight.js'
import { weatherUniforms, surfaceFunctions } from './weather.js'
import { bloom } from './bloom.js'
import { supportsHDR } from './rendering.js'
import { nightLighting } from './lamps.js'
import * as T from 'three'
import { sunDir, night, scene, V, haze } from './kit.js'
// Screen-space contact shadows and aerial scattering. All shading is done before the display transfer curve.
export function makeGrade(renderer, camera, lampTexture, settings) {
  const hdr = supportsHDR(renderer)
  const storage = hdr ? T.HalfFloatType : T.UnsignedByteType
  const gl = renderer.getContext()
  const supported = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    hdr ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  )
  const samples = Array.from(supported || []).find((s) => s <= 4) || 0
  const target = new T.WebGLRenderTarget(2, 2, {
    type: storage,
    samples,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
  })
  const scatter = bloom(renderer, storage)
  const uniforms = {
    ...weatherUniforms,
    skyLight: haze,
    adaptation: { value: 0 },
    outside: { value: false },
    blur: { value: null },
    fast: { value: false },
    lamps: { value: lampTexture },
    eyes: { value: camera.matrixWorld },
    colorMap: { value: target.texture },
    depthMap: { value: target.depthTexture },
    invSize: { value: new T.Vector2() },
    halfView: { value: new T.Vector2() },
    sunPos: { value: new V() },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    dark: night,
    amount: { value: 1 },
  }
  const pass = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 vUv;
      uniform sampler2D colorMap,depthMap,lamps,blur;
      uniform bool fast;
      uniform mat4 eyes;
      uniform vec2 invSize,halfView,clip;
      uniform vec3 sunPos;
      uniform float dark,amount,adaptation;
      float depth(vec2 uv){
        float d=texture2D(depthMap,uv).r;
        return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
      }
      vec3 reconstruct(vec2 uv){return vec3((uv*2.-1.)*halfView,-1.)*depth(uv);}
      ${surfaceFunctions}
      float ao(vec3 p,vec2 uv){
        vec3 l=p-reconstruct(uv-vec2(invSize.x,0.)),r=reconstruct(uv+vec2(invSize.x,0.))-p;
        vec3 d=p-reconstruct(uv-vec2(0.,invSize.y)),u=reconstruct(uv+vec2(0.,invSize.y))-p;
        vec3 normal=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
        float radius=clamp(-p.z*.16,.42,3.7);
        vec2 scale=radius/(-2.*p.z*halfView);
        float angle=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 dir=vec2(cos(angle),sin(angle));
        float total=0.;
        int steps=fast?8:18;
        for(int i=0;i<steps;i++){
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          float f=(float(i)+.65)/float(steps);
          vec2 v=uv+dir*max(invSize*1.35,scale*f*f);
          vec3 diff=reconstruct(v)-p;
          float dist=length(diff);
          float facing=max(0.,dot(normal,diff)/max(dist,.0001)-.095);
          total+=facing*(1.-smoothstep(0.,radius,dist));
        }
        return clamp(total*2.16/float(steps),0.,.64)*(1.-smoothstep(72.,126.,-p.z));
      }
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){
        vec2 uv=vUv;vec3 color=texture2D(colorMap,uv).rgb;
        if(fast){
          vec3 w=texture2D(colorMap,uv-vec2(invSize.x,0.)).rgb;
          vec3 e=texture2D(colorMap,uv+vec2(invSize.x,0.)).rgb;
          vec3 n=texture2D(colorMap,uv+vec2(0.,invSize.y)).rgb;
          vec3 s=texture2D(colorMap,uv-vec2(0.,invSize.y)).rgb;
          vec3 weight=vec3(.25,.55,.2);
          vec2 g=abs(vec2(dot(w-e,weight),dot(n-s,weight)));
          vec2 dir=vec2(g.y,g.x)/(g.x+g.y+.00001);
          color=mix(color,.5*((w+e)*dir.x+(n+s)*dir.y),.345*smoothstep(.026,.212,g.x+g.y));
        }
        vec3 point=reconstruct(uv);
        color=flurries(color,point,uv);
        ${nightLighting}
        if(point.z> -126.) color*=vec3(1.)-ao(point,uv)*vec3(1.05,1.,.94);
        vec2 delta=sunPos.xy-uv;
        float len=length(delta*vec2(halfView.x/halfView.y,1.));
        if(!fast && sunPos.z>0. && len<1.28){
          float sun=0.;
          for(int i=0;i<18;i++){
            float w=(float(i)+hash(gl_FragCoord.xy))/18.;
            vec2 q=uv+delta*w*.86;
            sun+=smoothstep(350.,810.,depth(q))*(1.-.46*w);
          }
          color+=vec3(1.,.54,.20)*sun*.026*exp(-3.45*len)*(1.-dark)*amount*(1.-overcast);
        }
        if(!fast){
          vec3 halo=texture2D(blur,uv).rgb;
          color+=halo*(.133+.245*dark)*vec3(1.,.953,.888);
        }
        // Gentle film shoulder, preserving blues in open shade.
        float luminosity=dot(color,vec3(.21,.72,.07));
        float compensation=adaptation*(1.-.57*dark);
        color=max(vec3(0.),color*(.99+.485*compensation/(.91+luminosity)));
        color=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);
        color=pow(max(color,vec3(.0)),vec3(1.085));
        float luma=dot(color,vec3(.2126,.7152,.0722));
        color=mix(vec3(luma),color,1.115);
        color+=vec3(.005,.009,.019)*(1.-smoothstep(.0,.32,luma));
        color*=1.-.24*pow(length(uv*2.-1.)*.72,2.45);
        color+=(hash(gl_FragCoord.xy)-.5)*.0065;
        gl_FragColor=vec4(max(vec3(.0),color),1.);
        #include <colorspace_fragment>
      }`,
  })
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  const size = new T.Vector2()
  return () => {
    const fast = settings.quality === 'Performance'
    if (uniforms.fast.value !== fast) {
      target.dispose()
      target.samples = fast ? 0 : samples
      uniforms.fast.value = fast
    }
    uniforms.outside.value = camera.far > 500
    uniforms.adaptation.value = uniforms.outside.value ? cameraShelter(camera.position) : 0
    uniforms.clip.value.set(camera.near, camera.far)
    renderer.getDrawingBufferSize(size)
    if (size.x !== target.width || size.y !== target.height) target.setSize(size.x, size.y)
    uniforms.invSize.value.set(1 / size.x, 1 / size.y)
    let y = Math.tan((camera.fov * Math.PI) / 360)
    uniforms.halfView.value.set(y * camera.aspect, y)
    camera.updateMatrixWorld()
    const sp = uniforms.sunPos.value.copy(sunDir.value).transformDirection(camera.matrixWorldInverse)
    const k = -sp.z
    sp.set((sp.x / (y * camera.aspect * k) + 1) * 0.5, (sp.y / (y * k) + 1) * 0.5, k)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    uniforms.blur.value = fast ? null : scatter(target, night.value)
    renderer.setRenderTarget(null)
    renderer.render(pass, cam)
  }
}
