import * as T from 'three'
import { scene, time, night, noise, climate } from './kit.js'

export const weatherChoices = ['Clear', 'Mountain mist', 'Rain', 'Snow']
export function currentWeather(player, settings) {
  return player.snowDay || player.challenge === 'snow' ? 'Snow' : settings.weather
}
const states = [
  new T.Vector3(),
  new T.Vector3(1, 0, 0),
  new T.Vector3(0.36, 1, 0),
  new T.Vector3(0.445, 0, 1),
]
export const conditions = climate
const current = conditions.value
export const cover = { value: 0 }
export function transition(weather, dt) {
  const goal = states[weatherChoices.indexOf(weather)] || states[0]
  current.lerp(goal, dt > 0 ? 1 - Math.exp(-2.323 * dt) : 1)
  if (current.distanceToSquared(goal) < 0.000011) current.copy(goal)
  cover.value = Math.min(1, current.x * 0.743 + current.y * 0.735 + current.z * 0.668)
}

// Capture a height field from the built geometry, including the covered
// concourses. Reproject it in the particle and surface passes, so rain and
// snow are blocked by the same roofs the visitor sees.
const half = 85,
  skyHeight = 290,
  range = 480
export const weatherUniforms = {
  weather: conditions,
  overcast: cover,
  clock: time,
  grain: { value: noise },
  roof: { value: null },
  roofOrigin: { value: new T.Vector2(1e5, 1e5) },
}
export const roofTest = `
  uniform vec3 weather;
  uniform vec2 roofOrigin;
  uniform sampler2D roof;
  uniform float clock;
  float surfaceHeight(vec2 xz){
    vec2 uv=(xz-roofOrigin)*vec2(1.,-1.)/${2 * half}.+.5;
    return ${skyHeight}. - textureLod(roof,uv,0.).r*${range}.;
  }
`

export function precipitation(renderer, camera) {
  const aerial = new T.OrthographicCamera(-half, half, half, -half, 0.1, range + 0.1)
  aerial.up.set(0, 0, -1)
  aerial.layers.set(2)
  const excluded = new Set(['drift', 'petal', 'spray', 'shade', 'shrub', 'leaf', 'bark'])
  scene.traverse((node) => {
    if (
      node.isMesh &&
      !node.isReflector &&
      !node.material.isShaderMaterial &&
      node.material.depthWrite &&
      !excluded.has(node.material.name)
    )
      node.layers.enable(2)
  })
  const matte = new T.MeshDepthMaterial({ side: T.DoubleSide })
  let elevation
  const origin = weatherUniforms.roofOrigin.value
  function measure(x, z, quality) {
    const size = quality === 'Performance' ? 512 : 1024
    if (elevation?.width === size && Math.hypot(x - origin.x, z - origin.y) < 16) return
    if (!elevation)
      elevation = new T.WebGLRenderTarget(size, size, {
        depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType),
      })
    else if (elevation.width !== size) elevation.setSize(size, size)
    origin.set(Math.round(x), Math.round(z))
    aerial.position.set(origin.x, skyHeight + 0.1, origin.y)
    aerial.lookAt(origin.x, 0, origin.y)
    const old = renderer.getRenderTarget(),
      shadow = renderer.shadowMap.enabled,
      override = scene.overrideMaterial
    try {
      renderer.shadowMap.enabled = false
      scene.overrideMaterial = matte
      renderer.setRenderTarget(elevation)
      renderer.render(scene, aerial)
      weatherUniforms.roof.value = elevation.depthTexture
    } finally {
      scene.overrideMaterial = override
      renderer.setRenderTarget(old)
      renderer.shadowMap.enabled = shadow
    }
  }
  const geo = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geo.setAttribute('position', quad.attributes.position)
  geo.setIndex(quad.index)
  const count = 18600
  const seeds = new Float32Array(count * 4)
  let state = 1965
  for (let i = 0; i < seeds.length; i++)
    seeds[i] = (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  geo.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  geo.instanceCount = count
  const material = new T.ShaderMaterial({
    uniforms: { ...weatherUniforms, dark: night },
    vertexShader: `
      attribute vec4 seed;
      varying vec2 coord;
      varying vec2 density;
      ${roofTest}
      void main(){
        float snow=step(.037,weather.z)*step(seed.w,weather.z/max(.0001,weather.y+weather.z));
        vec3 size=vec3(31.,19.,31.);
        vec3 p=seed.xyz*size;
        float t=clock;
        float phase=seed.y*27.;
        vec3 speed=mix(vec3(.74+seed.y*.7,-(9.8+seed.x*4.),.412),
                  vec3(.42+seed.x*.339,-(.87+seed.y*.97),.18),snow);
        p+=speed*t;
        p.xz+=snow*vec2(.72*sin(phase+t*1.2),.54*cos(phase+t*.79));
        p=cameraPosition+mod(p-cameraPosition+size*.5,size)-size*.5;
        vec4 view=modelViewMatrix*vec4(p,1.);
        float height=surfaceHeight(p.xz);
        float d=length(view.xyz);
        float strength=smoothstep(.24,1.42,d)*(1.-smoothstep(8.1,15.,d))*
          smoothstep(-.013,.108,p.y-height);
        vec2 dir=(mat3(viewMatrix)*speed).xy;
        dir=normalize(dir+vec2(.0001));
        vec2 side=vec2(dir.y,-dir.x);
        float width=mix(.0028+.00076*d,.0145+.014*seed.x,snow);
        float len=mix(.083+.054*seed.y,width,snow);
        coord=position.xy;
        view.xy+=side*(width*coord.x)+dir*(len*coord.y);
        gl_Position=projectionMatrix*view;
        density=vec2(snow,strength*(.31+seed.z*.69)*clamp(weather.y+weather.z,0.,1.));
      }`,
    fragmentShader: `
      varying vec2 coord,density;
      uniform float dark;
      void main(){
        float alpha=(1.-smoothstep(.09,1.,dot(coord,coord)))*density.y;
        if(alpha<.01)discard;
        vec3 tint=mix(vec3(.572,.707,.804),vec3(1.25,1.32,1.37),density.x)*(1.-.634*dark);
        gl_FragColor=vec4(tint,alpha*mix(.386,.954,density.x));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  })
  const particles = new T.Mesh(geo, material)
  particles.frustumCulled = false
  particles.visible = false
  particles.renderOrder = 15
  particles.name = 'Precipitation'
  scene.add(particles)
  return (enabled, quality, view = camera) => {
    particles.visible = enabled && current.y + current.z > 0.012
    if (!particles.visible) return
    measure(view.position.x, view.position.z, quality)
    geo.instanceCount = quality === 'Performance' ? 8900 : quality === 'High' ? count : 14400
  }
}

// March a short reflection ray along the visible depth field. Outside that
// field the pavement picks up the overcast sky and the diffuse campus lights.
export const surfaceFunctions = `
  ${roofTest}
  uniform sampler2D grain;
  uniform float overcast;
  uniform bool outside;
  uniform vec3 skyLight;
  vec3 reflectionOnStone(vec3 origin,vec3 dir,vec3 sky,float noise){
    if(fast)return sky;
    float distance=.081+.121*noise;
    float stride=.137+min(.365,-origin.z*.027);
    for(int step=0;step<19;step++){
      distance+=stride;
      stride*=1.147;
      vec3 q=origin+dir*distance;
      if(q.z>-.12)break;
      vec2 uv=.5-q.xy/(q.z*2.*halfView);
      vec2 edge=min(uv,1.-uv);
      float border=min(edge.x,edge.y);
      if(border<=0.)break;
      float delta=-q.z-depth(uv);
      if(delta>.053&&delta<stride*1.59+.14){
        vec3 hit=texture2D(colorMap,uv).rgb;
        return mix(sky,hit,.951*smoothstep(.0,.17,border));
      }
    }
    return sky;
  }
  vec3 flurries(vec3 color,vec3 point,vec2 uv){
    if(!outside||point.z< -146.||weather.y+weather.z<.012)return color;
    vec3 world=(eyes*vec4(point,1.)).xyz;
    vec3 left=point-reconstruct(uv-vec2(invSize.x,0.));
    vec3 right=reconstruct(uv+vec2(invSize.x,0.))-point;
    vec3 down=point-reconstruct(uv-vec2(0.,invSize.y));
    vec3 up=reconstruct(uv+vec2(0.,invSize.y))-point;
    vec3 normal=normalize(cross(abs(left.z)<abs(right.z)?left:right,abs(down.z)<abs(up.z)?down:up));
    vec3 normalWorld=mat3(eyes)*normal;
    if(normalWorld.y<.225)return color;
    float near=1.-smoothstep(51.,68.,max(abs(world.x-roofOrigin.x),abs(world.z-roofOrigin.y)));
    float top=surfaceHeight(world.xz);
    float visible=mix(1.,smoothstep(-.32,-.038,world.y-top),near);
    if(visible<.01)return color;
    bool pond=abs(world.x+30.64)<8.815&&abs(world.z+.59)<36.092&&world.y<.062;
    if(pond)return color;
    vec2 coord=world.xz+world.y*vec2(.47,.536);
    vec3 seeds=textureLod(grain,coord*.0046,0.).rgb;
    float n=texture2D(grain,coord*.369).r;
    if(weather.z>.006){
      float frost=smoothstep(.312,.89,normalWorld.y+.226*(seeds.r-.524)+.374*(n-.512));
      float light=clamp(dot(color,vec3(.574,1.88,.362)),0.,1.);
      float track=texture2D(grain,coord*.078).b;
      vec3 snow=vec3(.82,.892,.955)*(.754+.159*n+.091*track)*(.556+.344*light);
      snow*=mix(vec3(1.),vec3(.101,.143,.212),dark);
      color=mix(color,snow,frost*weather.z*visible*.975);
    }
    if(weather.y>.007&&normalWorld.y>.907){
      float moss=smoothstep(.0,.174,4.*color.g-2.479*color.r-1.685*color.b);
      float damp=weather.y*visible*mix(1.,.152,moss);
      if(damp<=.008)return color;
      vec3 incident=normalize(point);
      float facing=clamp(dot(-incident,normal),0.,1.);
      float fresnel=pow(1.-facing,3.);
      vec2 ripples=texture2D(grain,coord*.089+clock*vec2(.016,.002)).rg-.5;
      float wetness=.72+.269*smoothstep(.271,.646,seeds.r-.13*n);
      vec3 waviness=vec3(ripples.x,0.,ripples.y)*(.019+.076*(1.-wetness));
      vec3 surface=normalize(normal+waviness);
      vec3 sky=skyLight*(.888-.212*seeds.g)*(.267+.733*fresnel);
      vec3 ray=reflect(incident,surface);
      vec3 wet=mix(color*.56,sky,.14+.21*fresnel);
      if(near>.0&&point.z> -64.){
        vec3 mirror=reflectionOnStone(point+normal*.049,ray,sky,seeds.b);
        vec3 layer=mix(color*.53,mirror,.153+.646*fresnel);
        wet=mix(wet,layer,near*wetness*(1.-smoothstep(32.,64.,-point.z)));
      }
      color=mix(color,wet,damp);
    }
    return color;
  }
`
