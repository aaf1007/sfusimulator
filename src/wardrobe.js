import * as T from 'three'
import { student, outfits, defaults } from './student.js'
import { icon } from './icons.js'
import { PI } from './kit.js'

export function wardrobe(panel, { prefs, game, close, toast }) {
  let value = { ...prefs.outfit },
    avatar,
    frame,
    turn = PI + 0.38,
    drag,
    closed = false
  panel.className = 'wardrobe'
  const colors = (type, label) =>
    `<div class="custom-row colors"><b>${label}</b><div>${outfits[type].map((c, i) => `<button data-pref="${type}" data-n="${i}" aria-label="${label} ${i + 1}" style="--sample:${c}">${icon('check')}</button>`).join('')}</div></div>`
  const stepper = (type, label) =>
    `<div class="custom-row stepper"><b>${label}</b><div><button data-pref="${type}" data-offset="-1" aria-label="Previous ${label.toLowerCase()}">${icon('prev')}</button><span id="pref-${type}"></span><button data-pref="${type}" data-offset="1" aria-label="Next ${label.toLowerCase()}">${icon('next')}</button></div></div>`
  panel.innerHTML = `<div class="tub"><canvas id="mirror" aria-label="Drag to turn your character"></canvas><div class="spin">${icon('rotate')} Drag to rotate</div></div>
    <button data-act="close" class="dismiss" aria-label="Cancel">${icon('x')}</button>
    <div class="dressing scroller">
      <h2 id="panel-title">${game.p.hint?.type === 'shop' ? 'Spirit Shop' : 'Customize'}</h2>
      <div class="samples">
        ${colors('hoodie', 'Hoodie')}${colors('skin', 'Skin tone')}${colors('hair', 'Hair color')}
        ${stepper('style', 'Hairstyle')}${stepper('pack', 'Backpack')}${stepper('glasses', 'Glasses')}
      </div>
      <footer><button class="reset">${icon('undo')} Reset</button><button class="accent" id="save-look">Save look ${icon('check')}</button></footer>
    </div>`
  const canvas = panel.querySelector('#mirror')
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 10)
  const key = new T.DirectionalLight(0xffece0, 2.48),
    fill = new T.HemisphereLight(0xeaf2ff, 0xf6d4cd, 1.74),
    rim = new T.DirectionalLight(0xfde4cd, 2.5)
  key.position.set(2.5, 4, 3)
  rim.position.set(2, 2, -3)
  scene.add(key, fill, rim)
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect()
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    camera.position.set(0, 1.24, Math.max(3.93, 1.71 / camera.aspect))
    camera.lookAt(0, 0.87, 0)
  }
  function sync() {
    for (let b of panel.querySelectorAll('[data-n]'))
      b.setAttribute('aria-pressed', String(+b.dataset.n === value[b.dataset.pref]))
    for (let k of ['style', 'pack', 'glasses'])
      panel.querySelector('#pref-' + k).textContent = outfits[k][value[k]]
    avatar?.dispose()
    avatar = student(value)
    scene.add(avatar.root)
  }
  for (let btn of panel.querySelectorAll('[data-pref]'))
    btn.onclick = () => {
      const k = btn.dataset.pref,
        n = outfits[k].length
      value[k] =
        btn.dataset.n != null ? Number(btn.dataset.n) : (value[k] + n + Number(btn.dataset.offset)) % n
      if (k === 'pack') turn = 0.51
      else if (['style', 'glasses'].includes(k)) turn = PI + 0.22
      sync()
    }
  panel.querySelector('.reset').onclick = () => {
    value = { ...defaults }
    turn = PI + 0.38
    sync()
  }
  panel.querySelector('#save-look').onclick = () => {
    Object.assign(prefs.outfit, value)
    prefs.save()
    game.change(value)
    close()
    toast('Look saved')
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = e.clientX
  }
  canvas.onpointermove = (e) => {
    if (drag != null) {
      turn += (e.clientX - drag) * 0.018
      drag = e.clientX
    }
  }
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null)
  let last = 0
  function animate(t) {
    if (closed) return
    frame = requestAnimationFrame(animate)
    if (t - last < 27) return
    last = t
    const sec = t / 1000
    avatar.root.rotation.y = turn + (prefs.settings.motion ? 0.063 * Math.sin(sec * 1.22) : 0)
    avatar.pose(sec)
    renderer.render(scene, camera)
  }
  sync()
  resize()
  frame = requestAnimationFrame(animate)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  return {
    resize,
    dispose() {
      closed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      avatar.dispose()
      renderer.dispose()
    },
  }
}
