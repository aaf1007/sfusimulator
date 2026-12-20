import { Vector3 } from 'three'
import { scene } from './kit.js'
import { student, outfits, seatedTag } from './student.js'
import { clamp, footing, cameraDistance } from './space.js'
import { cleanPose, names, outfitKeys } from './party-protocol.mjs'
import { icon } from './icons.js'
import './party.css'

const delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
const num = (x) => Math.round(x * 1000) / 1000
const randomID = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')

function pack(p, outfit, wave) {
  const a = p.seat ? (p.seat.angle ?? p.seat.view) : p.mode === 'third' ? p.body : p.yaw
  return {
    x: num(p.x),
    y: num(p.y - (p.seat ? 1.18 : 0)),
    z: num(p.z),
    a: num(delta(a, 0)),
    look: num(delta(p.yaw, a) * 0.28),
    speed: num(p.mode === 'fly' ? 0 : Math.min(p.speed, 7)),
    air: num(p.mode === 'fly' ? 1 : p.air),
    tilt: num(p.tilt),
    stride: num(p.phase % 1),
    level: p.level || '',
    room: p.room?.id || '',
    mode: p.seat ? 2 : p.mode === 'fly' ? 1 : 0,
    wear: outfitKeys.map((k) => outfit[k]),
    wave,
  }
}

function avatar(state, hud) {
  const label = document.createElement('span')
  label.className = 'companion'
  label.hidden = true
  label.textContent = names[state.slot]
  hud.append(label)
  const q = state.pose
  const actor = {
    model: null,
    label,
    serial: state.serial,
    pose: q,
    previous: q,
    time: 0,
    span: 1,
    waving: 0,
  }
  const size = () => actor.pose.wear.join()
  function dress() {
    actor.model?.dispose()
    actor.model = student(Object.fromEntries(outfitKeys.map((key, i) => [key, actor.pose.wear[i]])))
    actor.model.root.name = 'Companion ' + names[state.slot]
    actor.model.root.visible = false
    scene.add(actor.model.root)
    actor.style = size()
    label.style.setProperty('--outfit', outfits.hoodie[actor.pose.wear[0]])
  }
  dress()
  actor.sample = (next, time) => {
    const old = actor.pose
    if (old.wave !== next.wave) actor.waving = time
    // Never interpolate through a wall during a floor change or fast travel.
    actor.previous =
      old.level !== next.level ||
      old.mode !== next.mode ||
      Math.hypot(next.x - old.x, next.z - old.z, next.y - old.y) > 5.31
        ? next
        : old
    actor.pose = next
    actor.span = clamp(time - actor.time, 46, 186)
    actor.time = time
    if (actor.style !== size()) dress()
  }
  actor.dispose = () => {
    actor.model.dispose()
    label.remove()
  }
  return actor
}

async function copyInvite(url, input) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url)
      return true
    }
  } catch {}
  input.focus()
  input.select()
  input.setSelectionRange(0, url.length)
  try {
    return document.execCommand('copy')
  } catch {
    return false
  }
}

export function sharedWalk({ game, atlas, camera, prefs }) {
  // A local file never initiates a network request. Even an invited
  // browser waits for the player to choose the shared walk.
  if (!document.querySelector('meta[name="campus-walk"][content="1"]')) return null
  const key = /^#walk=([a-f0-9]{48})$/.exec(location.hash)?.[1]
  if (!key || !/^https?:$/.test(location.protocol)) return null
  const id = randomID(),
    invite = location.href
  const players = new Map(),
    p = game.p,
    point = new Vector3(),
    ray = new Vector3()
  const hud = document.querySelector('#hud')
  const button = document.createElement('button')
  button.className = 'walk-party'
  button.dataset.act = 'friends'
  button.innerHTML = icon('friends') + '<b></b>'
  button.title = 'Shared walk'
  document.querySelector('#ui').insertBefore(button, document.querySelector('.scrim'))
  // Avoid covering actions when the camera looks up or two walkers line up.
  // Read control bounds on reflow, never once per player per frame.
  const controls = [
    button,
    ...document.querySelectorAll('.locator,.tools,.movement,.instructions,.interact,#stick,#pointer'),
  ]
  let reserved = [],
    layoutDirty = true
  const invalidate = () => {
    layoutDirty = true
  }
  const observer = new ResizeObserver(invalidate)
  for (const control of controls) observer.observe(control)
  window.addEventListener('resize', invalidate)
  function available(others, point, waved) {
    if (layoutDirty) {
      layoutDirty = false
      reserved = controls.map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height)
    }
    const x = ((point.x + 1) * innerWidth) / 2
    const y = ((1 - point.y) * innerHeight) / 2
    const r = waved ? 66 : 44
    if (x < r || x + r > innerWidth || y < 33) return false
    const clashes = (b) => b.right > x - r && b.left < x + r && b.bottom > y - 32 && b.top < y + 5
    if (reserved.some(clashes) || others.some(clashes)) return false
    others.push({ left: x - r, right: x + r, top: y - 28, bottom: y })
    return true
  }
  const title = document.querySelector('#home .play b')
  let self = -1,
    enabled = true,
    joined = false,
    attempt = 0,
    failures = 0,
    pending = false,
    next = 0,
    wave = 0
  let mode = 'Join walk',
    refresh,
    toast = () => {}
  function status() {
    const caption = !enabled ? 'Solo' : !p.ready ? 'Shared walk' : mode
    if (button.lastElementChild.textContent !== caption) button.lastElementChild.textContent = caption
    button.classList.toggle('joined', self >= 0)
    if (button.getAttribute('aria-label') !== 'Shared walk · ' + caption)
      button.setAttribute('aria-label', 'Shared walk · ' + caption)
    const start = enabled ? 'Join walk' : 'Play'
    if (title.textContent !== start) title.textContent = start
  }
  function remove() {
    for (const a of players.values()) a.dispose()
    players.clear()
  }
  function ping(data, signal) {
    return fetch('/walk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-SFU-Walk': key },
      body: JSON.stringify({ id, ...data }),
      keepalive: !!data.exit,
      cache: 'no-store',
      signal,
    })
  }
  function leave() {
    if (joined) ping({ exit: true }).catch(() => {})
    attempt++
    joined = false
    self = -1
    pending = false
    next = 0
    failures = 0
    remove()
    mode = 'Join walk'
    status()
    refresh?.()
  }
  addEventListener('pagehide', leave)
  const here = (v) =>
    !v.level ? 'Outdoors' : v.room ? v.level.split('-')[0] + ' ' + v.room : v.level.replace('-', ' · ')
  function meet(peer) {
    const poses = Array.from(players.values(), (a) => a.pose)
    game.meet(peer.pose, self, poses)
  }
  async function send() {
    const pose = pack(p, prefs.outfit, wave)
    if (!cleanPose(pose)) return
    const version = attempt
    const stop = new AbortController(),
      timeout = setTimeout(() => stop.abort(), 2900)
    pending = true
    try {
      const response = await ping({ pose }, stop.signal)
      if (version !== attempt) return
      if (response.status === 409 || response.status === 403) {
        enabled = false
        leave()
        toast(
          response.status === 409
            ? 'Eight players are already here. Playing solo.'
            : 'This invitation has expired. Playing solo.',
          3800,
        )
        return
      }
      if (!response.ok) throw Error('Walk unavailable')
      const data = await response.json()
      if (version !== attempt) return
      if (
        !Number.isInteger(data.slot) ||
        !names[data.slot] ||
        !Array.isArray(data.peers) ||
        data.peers.length >= names.length
      )
        throw Error('Unknown host')
      const now = performance.now()
      const fresh = self < 0,
        seen = new Set()
      self = data.slot
      failures = 0
      for (const state of data.peers) {
        const { slot, serial } = state,
          v = cleanPose(state.pose)
        if (
          !v ||
          (v.level && !Object.hasOwn(atlas.indoors, v.level)) ||
          !Number.isInteger(slot) ||
          !names[slot] ||
          slot === self ||
          !Number.isInteger(serial)
        )
          continue
        seen.add(slot)
        let actor = players.get(slot)
        if (!actor || actor.serial !== serial) {
          actor?.dispose()
          actor = avatar({ slot, serial, pose: v }, hud)
          players.set(slot, actor)
          if (!fresh) toast(names[slot] + ' joined your walk')
        }
        actor.sample(v, now)
      }
      for (const [slot, actor] of players)
        if (!seen.has(slot)) {
          actor.dispose()
          players.delete(slot)
        }
      if (fresh) {
        toast('You’re ' + names[self] + ' · Shared walk', 2700)
        const peer = players.values().next().value
        if (
          peer &&
          !p.level &&
          p.mode !== 'fly' &&
          !p.seat &&
          !peer.pose.level &&
          Math.hypot(peer.pose.x - p.x, peer.pose.z - p.z) < 0.5
        )
          meet(peer)
      }
      mode = players.size + 1 + ' / ' + names.length
      status()
      refresh?.()
    } catch {
      if (version === attempt && ++failures >= 2) {
        if (failures === 2) {
          remove()
          self = -1
          mode = 'Reconnecting'
          status()
          refresh?.()
        }
        next = performance.now() + Math.min(6000, failures * 370)
      }
    } finally {
      clearTimeout(timeout)
      if (version === attempt) pending = false
    }
  }
  const waveNow = () => {
    if (!joined || self < 0) return
    wave = (wave + 1) % 65536
    p.wave = 1.72
    next = 0
    if (p.mode !== 'third' || p.seat) toast('You waved')
  }

  function draw(t) {
    if (!enabled || !p.ready) {
      if (joined) leave()
      return
    }
    if (!joined) {
      joined = true
      mode = 'Joining'
      status()
    }
    const time = performance.now()
    if (time >= next && !pending) {
      next = time + 83
      send()
    }
    if (!players.size) return
    camera.updateMatrixWorld()
    const tags = []
    for (const actor of players.values()) {
      const { model, label, pose: v, previous: b } = actor
      label.hidden = true
      const range = Math.hypot(p.x - v.x, p.z - v.z)
      model.root.visible =
        (p.level || '') === v.level &&
        range < (p.plan ? 44 : 98) &&
        !(range < 0.45 && Math.abs(p.y - v.y - (p.seat ? 1.18 : 0)) < 1)
      if (!model.root.visible) continue
      const alpha = clamp((time - actor.time) / actor.span)
      const x = b.x + (v.x - b.x) * alpha,
        y = b.y + (v.y - b.y) * alpha,
        z = b.z + (v.z - b.z) * alpha
      model.root.position.set(x, y, z)
      model.root.rotation.y = b.a + delta(v.a, b.a) * alpha
      const phase = b.stride + ((v.stride - b.stride + 1) % 1) * alpha
      const running = clamp((v.speed - 2.95) / 2.74)
      const waving = actor.waving ? Math.max(0, 1.72 - (time - actor.waving) * 0.001) : 0
      model.pose(t, phase, v.speed, running, v.air, v.tilt, v.look, v.mode === 2, footing, waving)
      if (range > 31) continue
      point.set(x, y + (v.mode === 2 ? seatedTag : 2.034), z)
      ray.subVectors(point, camera.position)
      const distance = ray.length()
      point.project(camera)
      if (point.z < 0 || point.z > 1 || Math.abs(point.x) > 0.94 || Math.abs(point.y) > 0.94) continue
      if (cameraDistance(camera.position, ray.normalize(), distance) < distance - 0.266) continue
      if (!available(tags, point, waving > 0)) continue
      label.hidden = false
      label.style.left = (point.x + 1) * 50 + '%'
      label.style.top = (1 - point.y) * 50 + '%'
      label.classList.toggle('waved', waving > 0)
    }
  }
  function panel(node, actions) {
    const { close, travel } = actions
    node.className = 'menu shared'
    node.innerHTML =
      '<header><h2 id="panel-title">Shared walk</h2><button data-act="close" class="dismiss" aria-label="Close">' +
      icon('x') +
      '</button></header>' +
      '<div class="scrollbody"><p class="walk-copy"></p><div class="walk-roster"></div>' +
      '<div class="walk-invite"><input aria-label="Invitation link" readonly><button class="copy-link">' +
      icon('copy') +
      'Copy link</button></div>' +
      '<p class="walk-note">For up to eight players on the same trusted network. Other players can see your game location, outfit and gestures. Your classroom drawings stay on this device.</p>' +
      '<div class="walk-actions"><button class="wave-button">' +
      icon('wave') +
      'Wave</button><button class="walk-choice"></button></div></div>'
    const find = (s) => node.querySelector(s)
    const roster = find('.walk-roster'),
      toggle = find('.walk-choice'),
      hand = find('.wave-button')
    const input = find('input')
    input.value = invite
    input.onclick = () => input.select()
    const copy = find('.copy-link')
    copy.onclick = async () => {
      copy.textContent = (await copyInvite(invite, input)) ? 'Copied' : 'Select link'
    }
    hand.onclick = () => {
      close()
      waveNow()
    }
    toggle.onclick = () => {
      enabled = !enabled
      if (!enabled) leave()
      status()
      close()
      if (p.ready && !enabled) toast('You’re playing solo')
    }
    let prior, priorMessage
    refresh = () => {
      const message = [p.ready, enabled, self, mode, players.size].join('|')
      const stamp = Array.from(players, ([slot, a]) => [
        slot,
        a.serial,
        here(a.pose),
        a.pose.wear[0],
      ]).join('|')
      if (prior === stamp && priorMessage === message) return
      priorMessage = message
      find('.walk-copy').textContent = !p.ready
        ? 'Share the link and choose Join walk on each device.'
        : !enabled
          ? 'You’re playing solo.'
          : self < 0
            ? mode + '…'
            : 'You’re ' +
              names[self] +
              '. ' +
              (players.size
                ? 'Choose Meet to travel to a friend.'
                : 'Send the link to a friend to meet here.')
      hand.hidden = self < 0
      toggle.textContent = !enabled ? 'Join walk' : p.ready ? 'Leave group' : 'Play solo'
      if (prior === stamp) return
      prior = stamp
      roster.replaceChildren()
      for (const [slot, a] of players) {
        const row = document.createElement('div')
        row.style.setProperty('--outfit', outfits.hoodie[a.pose.wear[0]])
        row.innerHTML = '<span></span><b>' + names[slot] + '</b><small></small><button>Meet</button>'
        row.querySelector('small').textContent = here(a.pose)
        row.querySelector('button').onclick = () => {
          if (players.get(slot) !== a) return
          travel(() => {
            if (players.get(slot) === a) meet(a)
          })
        }
        roster.append(row)
      }
    }
    refresh()
    return {
      dispose() {
        refresh = null
      },
    }
  }
  status()
  return {
    panel,
    draw,
    wave: waveNow,
    leave,
    bind(fn) {
      toast = fn
    },
    near: (x, z) => {
      for (const { model } of players.values())
        if (
          model.root.visible &&
          (model.root.position.x - x) ** 2 + (model.root.position.z - z) ** 2 < 0.69
        )
          return true
      return false
    },
  }
}
