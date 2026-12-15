import * as T from 'three'

// Scatter the brightest highlights in linear light. Starting at quarter
// resolution keeps the blur independent of the cost of the full scene.
export function bloom(renderer, type) {
  const buffers = [0, 1].map(() => new T.WebGLRenderTarget(2, 2, { type, depthBuffer: false }))
  const uniforms = {
    image: { value: null },
    delta: { value: new T.Vector2() },
    threshold: { value: 1 },
    source: { value: false },
  }
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 vUv;
      uniform sampler2D image;
      uniform float threshold;
      uniform vec2 delta;
      uniform bool source;
      vec3 sampleLight(vec2 uv) {
        vec3 rgb=texture2D(image,uv).rgb;
        float peak=max(rgb.r,max(rgb.g,rgb.b));
        float v=max(.0,peak-threshold*.56);
        float contribution=min(peak,v*v/max(v+.44*threshold,.01));
        return min(rgb,vec3(4.))*contribution/max(peak,.01);
      }
      void main(){
        vec3 c;
        if(source){
          vec2 d=vec2(delta.x,-delta.y);
          c=(sampleLight(vUv+delta)+sampleLight(vUv-delta)+sampleLight(vUv+d)+sampleLight(vUv-d))*.25;
        }else{
          c=texture2D(image,vUv).rgb*.227027;
          c+=(texture2D(image,vUv+delta*1.384615).rgb+texture2D(image,vUv-delta*1.384615).rgb)*.316216;
          c+=(texture2D(image,vUv+delta*3.230769).rgb+texture2D(image,vUv-delta*3.230769).rgb)*.070270;
        }
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  function draw(from, to, dx, dy, source = false) {
    uniforms.image.value = from.texture
    uniforms.delta.value.set(dx / from.width, dy / from.height)
    uniforms.source.value = source
    renderer.setRenderTarget(to)
    renderer.render(quad, camera)
  }
  return (target, night) => {
    const w = Math.ceil(target.width * 0.25),
      h = Math.ceil(target.height * 0.25)
    for (let buf of buffers) if (buf.width !== w || buf.height !== h) buf.setSize(w, h)
    uniforms.threshold.value = 1.24 - 0.884 * night
    const [a, b] = buffers
    draw(target, a, 1, 1, true)
    const radius = Math.max(0.95, h * 0.0062)
    draw(a, b, radius, 0)
    draw(b, a, 0, radius)
    return a.texture
  }
}
