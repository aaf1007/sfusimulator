import { packPose, readFrame, samePose } from './pose-stream.mjs'
import { gardenLimit, inGarden } from './party-protocol.mjs'
import { gardenBoundary } from './challenge-world.js'
import { idleInterval, poseInterval } from './pose-clock.js'
import { icon } from './icons.js'
import { api, CampusError, countEvent, roomCode } from './online-api.js'
import { onlinePanel } from './online-panel.js'
import { sharedBoard } from './shared-board.js'
import './online.css'
export { hosted } from './online-api.js'

export function onlineCampus(view) {
  const { game, button } = view,
    p = game.p
  const state = {
    invite: roomCode(location.hash),
    request: null,
    refused: null,
    me: null,
    count: 0,
    roster: [],
    messages: [],
    muted: new Set(),
    challenge: null,
    round: null,
    result: null,
    profile: null,
    tab: 'campus',
    error: '',
    status: 'Online',
    unread: 0,
  }
  const start = document.querySelector('.start-buttons')
  start.querySelector('.play b').textContent = 'Play solo'
  start.insertAdjacentHTML(
    'afterbegin',
    `<button class="online-start" data-act="friends">${icon('friends')}${state.invite ? 'Join friends' : 'Play online'}</button>`,
  )
  button.classList.add('cloud-party')
  button.title = 'Online campus'
  const banner = document.createElement('button')
  banner.className = 'match-banner'
  banner.dataset.act = 'friends'
  banner.hidden = true
  document.querySelector('#hud').append(banner)
  let actions,
    refresh,
    socket,
    generation = 0,
    attempt = 0,
    retry,
    deadline,
    nextPose = 0,
    lastPacket = 0,
    lastResponse = 0
  let lastSample,
    withdrawn,
    invitationTravel,
    boundary,
    spawning = false,
    waitingForFocus = false
  const notify = (text, ms = 3000) => actions.toast(text, ms)
  const board = sharedBoard(game, send, notify, () => state.me?.member)
  function update() {
    const label = state.me ? state.count + ' / 8' : state.status
    button.lastElementChild.textContent = label + (state.unread ? ' · ' + state.unread : '')
    button.classList.toggle('joined', !!state.me)
    button.setAttribute('aria-label', 'Online campus · ' + label)
    refresh?.()
  }
  function send(m) {
    if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 96000) {
      socket.send(JSON.stringify(m))
      return true
    }
    return false
  }
  function endRound() {
    state.round = null
    p.held = p.competing = false
    document.body.classList.remove('seeking')
    boundary?.dispose()
    boundary = null
  }
  function clearRoom() {
    board.leave()
    state.me = null
    state.roster = []
    state.messages = []
    state.notice = ''
    state.unread = 0
    state.count = 0
    state.challenge = state.result = null
    endRound()
    banner.hidden = true
    view.remove()
    lastSample = withdrawn = null
    invitationTravel = undefined
    spawning = false
    lastPacket = nextPose = 0
  }
  function disconnect() {
    generation++
    waitingForFocus = false
    clearTimeout(retry)
    clearTimeout(deadline)
    clearRoom()
    send({ type: 'leave' })
    socket?.close()
    socket = null
  }
  function leave(message) {
    disconnect()
    state.request = null
    state.refused = null
    state.status = 'Online'
    state.error = message || ''
    state.tab = 'campus'
    update()
    if (message) notify(message, 4400)
  }
  function available(pose = view.pose()) {
    return !actions.busy() && inGarden(pose)
  }
  function decline({ invitation, outgoing, accepting }) {
    if (!outgoing && !accepting) return send({ type: 'answer', invitation, accept: false })
    if (!send({ type: 'cancel', invitation })) return false
    // An acceptance may already be on the wire in either direction.
    // Keep the new activity even if its countdown arrives late.
    withdrawn = invitation
    return true
  }
  function withdrawChallenge() {
    if (!state.challenge || !decline(state.challenge)) return false
    state.challenge = null
    update()
    return true
  }
  function sendPose(now, force = false) {
    if (!state.me || (!force && now < nextPose)) return
    const pose = view.pose()
    if (state.challenge && !available(pose)) withdrawChallenge()
    const unchanged = samePose(lastSample, pose)
    nextPose = now + 48
    const gap = unchanged
      ? state.round
        ? 800
        : idleInterval
      : poseInterval(lastSample, pose, {
          competing: !!state.round,
          alone: !state.roster.length,
        })
    if (!force && now - lastPacket < gap) return
    // Even a heartbeat is a complete pose. This repairs the last outfit
    // or action if it arrived too soon after a rate-limited change.
    const packet = state.me.compact ? ['p', packPose(pose)] : { type: 'pose', pose }
    if (send(packet)) {
      lastSample = pose
      lastPacket = now
    }
  }
  function hiderSlot() {
    if (state.round?.kind === 'hide' && state.round.chasing)
      return state.roster.find((q) => q.id === state.round.peer)?.slot
  }
  function receive(m) {
    lastResponse = performance.now()
    switch (m.type) {
      case 'welcome':
        clearTimeout(deadline)
        state.me = m
        spawning = attempt === 0 && m.slot > 0
        attempt = 0
        state.error = ''
        state.count = 1
        sendPose(performance.now(), true)
        notify(`${m.name} · ${m.private ? 'Private party' : 'Campus ' + m.number}`)
        countEvent(m.private ? 'private' : 'public')
        break
      case 'roster':
        if (!state.roster.length && m.players.length && performance.now() - lastPacket > 100)
          sendPose(performance.now(), true)
        state.count = m.count
        state.roster = m.players
        if (state.challenge && !m.players.some((player) => player.id === state.challenge.peer))
          state.challenge = null
        break
      case 'frame': {
        const peers = m.peers.flatMap((peer) => {
          const player = state.roster.find((q) => q.slot === peer.slot && q.serial === peer.serial)
          return player ? [{ ...peer, name: player.name }] : []
        })
        const locationChanged = peers.some((q) => {
          const before = view.players.get(q.slot)?.pose
          return !before || before.level !== q.pose.level || before.room !== q.pose.room
        })
        view.sample(peers)
        if (spawning && peers.length) {
          spawning = false
          view.separate(state.me.slot)
        }
        if (locationChanged && state.tab === 'campus') refresh?.()
        return
      }
      case 'notice':
        notify(m.text)
        state.notice = m.text
        break
      case 'challenge':
      case 'challengeSent': {
        // End spawn separation even for an automatic decline. Otherwise
        // a delayed peer frame can move us after the solo game ends, or
        // look like fast travel just as a multiplayer round starts.
        spawning = false
        invitationTravel = p.travel
        const outgoing = m.type === 'challengeSent'
        if (!available()) {
          decline({ invitation: m.invitation, outgoing })
          return
        }
        state.challenge = { ...m, peer: m.peer ?? m.from, outgoing, expires: performance.now() + 15000 }
        if (refresh && state.tab !== 'campus') {
          if (!outgoing) state.notice = m.name + ' invited you to play. Open Campus to respond.'
        } else state.tab = 'campus'
        break
      }
      case 'challengeEnded':
        if (state.challenge?.invitation !== m.invitation) return
        state.challenge = null
        break
      case 'round': {
        // The server clears the offer just before sending the countdown.
        // A map jump or Meet in that gap can still end inside the garden.
        const cancelled = m.invitation && m.invitation === withdrawn
        if (cancelled || invitationTravel !== p.travel || !available()) {
          if (!cancelled) send({ type: 'cancel', invitation: m.invitation })
          notify((m.kind === 'hide' ? 'Hide & seek' : 'Tag') + ' with ' + m.name + ' cancelled.')
          return
        }
        actions.close()
        actions.release()
        state.result = state.challenge = null
        p.competing = p.held = true
        state.round = { ...m, offset: m.now - performance.now() }
        // The Campus list can reopen before the next movement frame.
        // Drop the last visible pose as soon as the head start begins.
        const slot = hiderSlot()
        if (slot !== undefined) view.removePlayer(slot)
        boundary = gardenBoundary(gardenLimit)
        p.vx = p.vz = 0
        // The last walking sample can be a third of a second behind.
        // Confirm where input actually stopped, before the next frame.
        if (m.syncStart) send({ type: 'hold', invitation: m.invitation, pose: view.pose() })
        state.notice = ''
        const lead = (m.release - m.start) / 1000
        notify((m.chasing ? m.name + ' gets' : 'You get') + ' a ' + lead + '-second head start.', 2400)
        break
      }
      case 'result':
        if (!state.round) return
        state.result = { ...m, prior: state.round, expires: performance.now() + 9500 }
        endRound()
        state.tab = 'campus'
        break
      case 'chat':
        if (state.muted.has(m.id)) return
        state.messages.push(m)
        if (state.messages.length > 40) state.messages.shift()
        if (state.tab !== 'chat' || !refresh) state.unread++
        break
      case 'boardResult':
        board.result(m)
        return
      case 'board':
        board.receive(m)
        break
      case 'throw':
        actions.projectile?.(m)
        return
      default:
        return
    }
    update()
  }
  function retryJoin(version, reason) {
    if (generation !== version) return
    disconnect()
    if (document.hidden && p.ready) {
      waitingForFocus = true
      state.status = 'Reconnecting'
      update()
      return
    }
    if (++attempt > 4 || !p.ready) {
      countEvent('fallback')
      leave(reason || 'Connection lost. Playing solo.')
      return
    }
    state.status = 'Reconnecting'
    countEvent('reconnect')
    update()
    retry = setTimeout(
      () => connect(state.request),
      Math.min(5500, 550 * 2 ** attempt) + Math.random() * 200,
    )
  }
  async function connect(request) {
    disconnect()
    const version = generation
    state.request = request
    state.refused = null
    state.status = attempt ? 'Reconnecting' : 'Joining'
    state.tab = 'campus'
    state.error = state.notice = ''
    update()
    try {
      const grant = await api('join', request)
      if (version !== generation) return
      state.request = { mode: grant.private ? 'private' : 'public', room: grant.room }
      const url = new URL('/api/socket', location.origin)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      const ws = (socket = new WebSocket(url, ['campus-v1', grant.lease]))
      deadline = setTimeout(() => retryJoin(version), 12000)
      const received = new Map()
      ws.onmessage = (e) => {
        if (version !== generation) return
        let message
        try {
          message = readFrame(received, JSON.parse(e.data))
        } catch {
          return retryJoin(version)
        }
        receive(message)
      }
      ws.onclose = (e) => {
        if (version !== generation) return
        if ([4001, 4003, 4004, 1008, 1009].includes(e.code))
          return leave((e.reason || 'Disconnected') + '. Playing solo.')
        retryJoin(version)
      }
    } catch (error) {
      if (version !== generation) return
      // A full campus needs an explicit retry. Automatic reconnects would
      // add traffic during the rush and could lose a pasted invitation.
      if (error instanceof CampusError && ['online_capacity', 'room_full'].includes(error.code)) {
        countEvent('fallback')
        leave()
        state.refused = { request, message: error.message }
        if (refresh) update()
        else if (
          !attempt &&
          p.ready &&
          !actions.busy() &&
          !document.body.classList.contains('menu-visible')
        )
          actions.open('friends')
        else notify(error.message + ' Open Online to retry.', 6200)
        return
      }
      if (error instanceof CampusError && error.status < 500) {
        countEvent('fallback')
        leave(error.message)
        if (p.ready && !actions.busy()) actions.open('friends')
      } else retryJoin(version, 'The online campus is unavailable. Playing solo.')
    }
  }
  function join(request) {
    if (!p.ready) actions.play()
    else actions.close()
    attempt = 0
    connect(request)
  }
  function chaseHud(now) {
    const { round, challenge, result } = state
    const time = round ? now + round.offset : 0
    const held = round && time < (round.chasing ? round.release : round.start)
    p.held = !!held
    document.body.classList.toggle('seeking', !!(held && round.kind === 'hide' && round.chasing))
    const seconds = (end) => Math.max(0, Math.ceil((end - time) / 1000))
    let text = ''
    if (round) {
      const hide = round.kind === 'hide'
      if (time < round.start) text = (hide ? 'Hide & seek' : 'Tag') + ' · ' + seconds(round.start)
      else if (time < round.release)
        text = (round.chasing ? 'Wait' : hide ? 'Hide' : 'Run') + ' · ' + seconds(round.release) + 's'
      else
        text =
          (round.chasing
            ? (hide ? 'Find ' : 'Tag ') + round.name
            : hide
              ? 'Stay hidden'
              : 'Keep running') +
          ' · ' +
          seconds(round.end) +
          's'
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) > gardenLimit - 6) text = 'Turn back · ' + text
    } else if (challenge) {
      if (now >= challenge.expires) {
        state.challenge = null
        update()
      } else if (challenge.accepting) text = 'Joining ' + challenge.name + '…'
      else if (challenge.outgoing) text = 'Waiting for ' + challenge.name + ' ›'
      else
        text =
          challenge.name +
          ' invited you to ' +
          (challenge.kind === 'hide' ? 'hide & seek' : 'tag') +
          ' ›'
    } else if (result && now < result.expires)
      text = (result.winner ? result.name + ' won' : result.reason) + ' · Review ›'
    banner.hidden = !text
    if (banner.textContent !== text) banner.textContent = text
  }
  function draw(t) {
    if (!p.ready) {
      if (state.request) leave()
      return
    }
    if (!state.me) return
    const now = performance.now()
    if (now - lastResponse > 16000) {
      retryJoin(generation)
      return
    }
    chaseHud(now)
    sendPose(now)
    board.update(now)
    view.drawPlayers(t, hiderSlot())
  }
  function wave(emote = 0) {
    p.wave = 1.72
    p.emote = emote
    view.wave()
    sendPose(performance.now(), true)
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && waitingForFocus && state.request) retryJoin(generation)
  })
  addEventListener('pagehide', () => leave())
  const service = { state, game, view, board, send, join, leave, notify, wave, update, withdrawChallenge }
  update()
  return {
    board,
    wave,
    draw,
    leave,
    near: view.near,
    projectile(kind, velocity) {
      if (!state.roster.length) return
      sendPose(performance.now(), true)
      send({ type: 'throw', kind, velocity })
    },
    get online() {
      return true
    },
    get connected() {
      return !!state.me
    },
    get connecting() {
      return !!state.request && !state.me
    },
    get competing() {
      return !!state.round
    },
    get roster() {
      return state.roster
    },
    get players() {
      return view.players
    },
    bind(toast, controls) {
      actions = { toast, ...controls }
    },
    panel(node, controls) {
      const panel = onlinePanel(node, service, controls)
      refresh = panel.refresh
      return {
        dispose() {
          refresh = null
          state.tab = 'campus'
          panel.dispose()
        },
      }
    },
    chat() {
      state.tab = state.me ? 'chat' : 'campus'
      actions.open('friends')
    },
    withdrawChallenge,
  }
}
