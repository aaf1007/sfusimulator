import { api, passkey, roomCode, CampusError } from './online-api.js'
import { icon } from './icons.js'
import { gestures } from './party-protocol.mjs'

// All server and player strings go through textContent. Only local icons and
// the fixed dialog shell are markup.
function add(parent, tag, style = '', text = '') {
  const el = document.createElement(tag)
  el.className = style
  el.textContent = text
  parent.append(el)
  return el
}
const row = (parent) => add(parent, 'div', 'campus-row')
const hint = (parent, text) => add(parent, 'p', 'campus-hint', text)
function button(parent, label, fn, style = '', symbol = '') {
  const b = add(parent, 'button', style, label)
  if (symbol) b.insertAdjacentHTML('afterbegin', icon(symbol))
  b.type = 'button'
  b.onclick = fn
  return b
}
function field(parent, label, maxLength) {
  const input = add(parent, 'input')
  input.placeholder = label
  input.setAttribute('aria-label', label)
  input.autocomplete = 'off'
  input.maxLength = maxLength
  return input
}
export function onlinePanel(node, service, { close, meet, play, open }) {
  const { state, game, view, join, leave, send, wave, board, update } = service
  node.className = 'menu campus-panel'
  node.innerHTML = `<header><h2 id="panel-title">Online campus</h2><button class="dismiss" data-act="close" aria-label="Close">${icon('x')}</button></header>
    <div class="campus-tabs"></div><div class="campus-note" role="status" hidden></div>
    <section class="scrollbody scroller"></section>`
  const tabs = node.querySelector('.campus-tabs'),
    body = node.querySelector('section'),
    note = node.querySelector('.campus-note')
  let refreshChat
  let current = true,
    serverList = null,
    loading = false,
    selected = null,
    previous = '',
    draft = '',
    code = ''
  function message(text) {
    note.hidden = !text
    note.textContent = text || ''
  }
  // A cached friend list can appear before the refresh has finished. Never
  // present an enabled action that the in-flight request would ignore.
  function setLoading(busy) {
    loading = busy
    body.setAttribute('aria-busy', String(busy))
    for (const tab of tabs.querySelectorAll('button')) tab.disabled = busy
    if (state.tab === 'friends')
      for (const control of body.querySelectorAll('button, input')) control.disabled = busy
  }
  async function run(fn) {
    if (loading) return
    setLoading(true)
    message('')
    try {
      await fn()
    } catch (e) {
      if (current)
        message(
          e instanceof CampusError
            ? e.message
            : e.name === 'NotAllowedError'
              ? 'Passkey cancelled. You can continue as a guest.'
              : 'Connection interrupted. Try again or play solo.',
        )
    } finally {
      if (current) setLoading(false)
    }
  }
  const loadServers = () =>
    run(async () => {
      serverList = await api('rooms')
      if (current) render()
    })
  const loadFriends = () =>
    run(async () => {
      state.profile = await api('profile')
      if (current) render()
    })
  function change(tab) {
    selected = null
    state.tab = tab
    state.notice = state.error = ''
    message('')
    render()
    if (tab === 'friends') loadFriends()
    if (tab === 'servers') loadServers()
  }
  function friend(action, peer) {
    return run(async () => {
      state.profile = await api('friend', { action, peer, room: state.request?.room })
      if (action === 'block') {
        state.messages = state.messages.filter((m) => m.id !== peer)
        if (board.author === peer) board.leave()
      }
      selected = null
      if (current) {
        render()
        message(
          { invite: 'Invitation sent for 10 minutes.', block: 'Player blocked.', add: 'Request sent.' }[
            action
          ] || 'Friends updated.',
        )
      }
    })
  }
  function signIn(action, name) {
    run(async () => {
      const profile = await passkey(action, name)
      state.profile = profile
      if (state.request) join(state.request)
      else if (current) {
        render()
        message('Signed in as ' + profile.name + '.')
      }
    })
  }
  function browse() {
    const top = row(body)
    add(top, 'strong', '', serverList ? serverList.total + ' playing in public' : 'Public campuses')
    button(top, 'Refresh', loadServers, '', 'rotate')
    if (!serverList) {
      hint(body, 'Checking room availability…')
      return
    }
    if (!serverList.rooms.length)
      hint(body, 'No public campuses are open. Join to start one if space is available.')
    button(body, 'Join next available', () => join({ mode: 'public' }), 'accent campus-wide', 'friends')
    for (const server of serverList.rooms) {
      const line = row(body)
      add(line, 'strong', '', 'Campus ' + server.number)
      const waiting = server.joining ? ' · ' + server.joining + ' joining' : ''
      add(line, 'small', '', server.count + ' / ' + serverList.capacity + waiting)
      const full = server.count + server.joining >= serverList.capacity
      const here = server.id === state.request?.room
      button(line, here ? 'Here' : full ? 'Full' : 'Join', () =>
        join({ mode: 'public', room: server.id }),
      ).disabled = here || full
    }
  }
  function start() {
    if (state.request) {
      add(body, 'h3', '', state.status + '…')
      hint(body, 'You can keep exploring while the campus connects.')
      button(body, 'Stay solo', () => leave(), 'campus-wide')
      return
    }
    if (state.refused) {
      const { request, message } = state.refused
      const party = request.mode !== 'public'
      add(body, 'h3', '', party ? 'Private party unavailable' : 'Public campus unavailable')
      const explanation = hint(body, message)
      explanation.setAttribute('role', 'status')
      button(body, 'Continue solo', close, 'campus-wide accent')
      button(body, 'Try again', () => join(request), 'campus-wide', 'rotate')
      button(
        body,
        'Other options',
        () => {
          state.refused = null
          render()
        },
        'campus-link',
      )
      return
    }
    if (state.invite) {
      add(body, 'h3', '', 'You’re invited to a private party')
      button(
        body,
        'Join friends',
        () => join({ mode: 'private', room: state.invite }),
        'accent campus-wide',
        'friends',
      )
    }
    button(
      body,
      'Join public campus',
      () => join({ mode: 'public' }),
      state.invite ? 'campus-wide' : 'campus-wide accent',
      'friends',
    )
    hint(body, 'Join up to seven other players. If online play fills up, you can keep exploring solo.')
    add(body, 'h3', '', 'Play with friends')
    button(body, 'Create private party', () => join({ mode: 'create' }), 'campus-wide', 'plus')
    const box = row(body)
    const input = field(box, 'Paste invite link or code', 500)
    input.value = code
    input.oninput = () => (code = input.value)
    const accept = () => {
      const room = roomCode(input.value)
      if (!room) return message('Paste a full party link or its 32-character code.')
      join({ mode: 'private', room })
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) accept()
    }
    button(box, 'Join', accept)
    hint(
      body,
      'Other players see your name, outfit, gestures and game location. You can leave at any time.',
    )
    button(
      body,
      game.p.ready ? 'Continue solo' : 'Play solo',
      () => (game.p.ready ? close() : play()),
      'campus-link',
    )
  }
  function share() {
    const url = location.origin + location.pathname + '#room=' + state.request.room
    const line = row(body)
    const input = field(line, 'Private invitation link', 500)
    input.value = url
    input.readOnly = true
    input.onclick = () => input.select()
    const copy = button(
      line,
      'Copy link',
      async () => {
        copy.textContent = (await view.copyInvite(url, input)) ? 'Copied' : 'Select link'
      },
      '',
      'copy',
    )
    hint(
      body,
      'Anyone with the link can join until 24 hours after the party was created. Share it privately.',
    )
  }
  function round() {
    const challenge = state.challenge,
      match = state.round,
      done = state.result
    if (!challenge && !match && !done) return
    const card = add(body, 'section', 'campus-match')
    if (done && !challenge && !match) {
      add(card, 'strong', '', done.winner ? done.name + ' won · ' + done.reason : done.reason)
      const peer = done.prior?.peer
      if (state.roster.some((q) => q.id === peer))
        button(card, 'Rematch', () => challengePlayer(peer, done.prior.kind))
      button(card, 'Dismiss', () => {
        state.result = null
        render()
      })
      return
    }
    const hide = (challenge || match).kind === 'hide'
    add(card, 'strong', '', (hide ? 'Hide & seek' : 'Tag') + ' with ' + (challenge || match).name)
    hint(
      card,
      hide
        ? 'Stay on foot in the AQ garden. The seeker waits 15 seconds, then has a minute to get within 3 m.'
        : 'Stay on foot in the AQ garden. The runner gets a 4-second head start. Tag within 45 seconds to win.',
    )
    if (challenge) {
      const decline = () => {
        if (state.challenge !== challenge) return
        if (!service.withdrawChallenge()) return message('Try again in a moment.')
        close()
      }
      if (challenge.accepting) {
        hint(card, 'Waiting for the countdown…')
        button(card, 'Cancel', decline)
      } else if (challenge.outgoing) {
        hint(card, 'Waiting for ' + challenge.name + ' to accept.')
        button(card, 'Withdraw challenge', decline)
      } else {
        button(
          card,
          'Accept',
          () => {
            if (state.challenge !== challenge) return
            if (!send({ type: 'answer', invitation: challenge.invitation, accept: true, syncStart: true }))
              return message('Try again in a moment.')
            state.challenge = { ...challenge, accepting: true }
            close()
          },
          'accent',
        )
        button(card, 'Decline', decline)
      }
    } else
      button(card, 'End round', () => {
        if (state.round !== match) return
        send({ type: 'cancel', invitation: match.invitation })
        close()
      })
  }
  function challengePlayer(peer, kind) {
    send({ type: 'challenge', peer, kind, syncStart: true })
    state.result = null
    close()
  }
  function playerActions(player) {
    const card = add(body, 'div', 'campus-actions')
    const actor = view.players.get(player.slot)
    if (!state.round) {
      button(
        card,
        'Meet',
        () => {
          if (!state.me) return
          meet(
            state.me.slot,
            () => {
              if (!actor || view.players.get(player.slot) !== actor) return
              const present = state.roster.some((q) => q.id === player.id && q.serial === actor.serial)
              if (present) return actor.pose
            },
            view.placeGuest,
          )
        },
        '',
        'pin',
      ).disabled = !actor
    }
    if (!state.round && !state.challenge) {
      button(card, 'Tag', () => challengePlayer(player.id, 'tag'))
      button(card, 'Hide & seek', () => challengePlayer(player.id, 'hide'))
      hint(card, 'Challenge a player within 25 m in the AQ garden. You chase. They run or hide.')
    }
    if (state.me.member && player.member)
      button(card, 'Add friend', () => friend('add', player.id), '', 'plus')
    const muted = state.muted.has(player.id)
    button(card, muted ? 'Unmute' : 'Mute', () => {
      if (muted) state.muted.delete(player.id)
      else {
        state.muted.add(player.id)
        state.messages = state.messages.filter((m) => m.id !== player.id)
      }
      render()
    })
    button(card, 'Block', () => friend('block', player.id))
    const report = row(card)
    const reason = add(report, 'select')
    reason.setAttribute('aria-label', 'Report reason')
    for (const item of ['Harassment', 'Unsafe chat', 'Inappropriate board', 'Disruptive play', 'Other'])
      add(reason, 'option', '', item)
    button(report, 'Report', () => send({ type: 'report', peer: player.id, reason: reason.value }))
    hint(
      card,
      'Reports include up to four recent messages from this player. Board reports can include the drawing you’re viewing. Reports expire after 14 days.',
    )
  }
  function active() {
    const heading = row(body)
    add(heading, 'strong', '', state.me.private ? 'Private party' : 'Campus ' + state.me.number)
    add(heading, 'small', '', state.count + ' / 8')
    button(heading, 'Leave', () => leave(), '', 'exit')
    round()
    if (state.me.private) share()
    add(body, 'h3', '', 'Playing as ' + state.me.name)
    if (!state.roster.length)
      hint(body, 'You’re the first one here. Explore while you wait or invite friends to join.')
    for (const player of state.roster) {
      const actor = view.players.get(player.slot)
      const b = button(
        body,
        player.name,
        () => {
          selected = selected === player.id ? null : player.id
          render()
        },
        'campus-person',
        'friends',
      )
      b.setAttribute('aria-expanded', String(player.id === selected))
      const match = state.round
      const hiding = match?.kind === 'hide' && match.chasing && match.peer === player.id
      add(b, 'small', '', actor ? view.here(actor.pose) : hiding ? 'Hiding' : 'Joining')
      b.insertAdjacentHTML('beforeend', icon('next'))
      if (selected === player.id) playerActions(player)
    }
    if (board.available) {
      add(body, 'h3', '', 'Classroom board')
      hint(
        body,
        'Opt in to see drawings from other players in this room. Your personal board returns when you leave.',
      )
      button(
        body,
        board.active ? 'Leave shared board' : 'View shared board',
        () => {
          if (board.active) board.leave()
          else board.watch()
          render()
        },
        '',
        'notes',
      )
      if (board.ready && state.me.member) button(body, 'Edit board', () => open('board'))
      if (!state.me.member) hint(body, 'Sign in to share a drawing.')
    }
    add(body, 'h3', '', 'Gestures')
    const gesturesBox = add(body, 'div', 'campus-actions')
    gestures.forEach((name, i) =>
      button(gesturesBox, name, () => {
        close()
        wave(i)
      }),
    )
  }
  function chat() {
    if (state.unread) {
      state.unread = 0
      queueMicrotask(() => {
        if (current) update()
      })
    }
    hint(
      body,
      'Nearby chat · Same room or floor, within 18 m. Open Campus to mute, block or report a player.',
    )
    const list = add(body, 'div', 'campus-chat scroller')
    list.setAttribute('role', 'log')
    const shown = new Map()
    refreshChat = () => {
      const atEnd = list.scrollHeight - list.clientHeight - list.scrollTop < 22
      if (!state.messages.length && !list.children.length) hint(list, 'No messages nearby yet.')
      if (state.messages.length) list.querySelector('.campus-hint')?.remove()
      for (const [m, node] of shown)
        if (!state.messages.includes(m)) {
          node.remove()
          shown.delete(m)
        }
      for (const m of state.messages) {
        if (shown.has(m)) continue
        const line = add(list, 'div')
        add(line, 'strong', '', m.name)
        add(line, 'span', '', m.text)
        shown.set(m, line)
      }
      if (atEnd) list.scrollTop = list.scrollHeight
    }
    refreshChat()
    if (!state.me.member) {
      button(body, 'Sign in to chat', () => change('friends'), 'accent campus-wide')
      return
    }
    const compose = row(body)
    const input = field(compose, 'Message nearby players', 140)
    input.value = draft
    input.oninput = () => (draft = input.value)
    function submit() {
      if (!input.value.trim()) return
      if (send({ type: 'chat', text: input.value })) input.value = draft = ''
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) submit()
    }
    button(compose, 'Send', submit, 'accent')
    hint(
      body,
      'Keep it friendly. Messages are filtered and may be reported. Don’t share personal details.',
    )
    if (!matchMedia('(pointer:coarse)').matches) input.focus({ preventScroll: true })
  }
  function friends() {
    if (!state.profile) {
      hint(body, 'Checking your profile…')
      button(body, 'Retry', loadFriends)
      return
    }
    const profile = state.profile
    if (profile.name) {
      const head = row(body)
      add(head, 'strong', '', profile.name)
      button(head, 'Refresh', loadFriends, '', 'rotate')
      button(head, 'Sign out', () =>
        run(async () => {
          leave()
          await api('logout')
          state.profile = null
          close()
        }),
      )
      hint(
        body,
        'Add someone from Campus. Invite friends from a private party. Refresh to check requests and invites.',
      )
    } else {
      add(body, 'h3', '', 'Your campus profile')
      hint(
        body,
        'Use a passkey for chat, shared drawing and friends. No email or real name needed. You can keep playing as a guest.',
      )
      button(body, 'Sign in with passkey', () => signIn('login'), 'accent campus-wide')
      const create = row(body)
      const name = field(create, 'Choose a username', 15)
      button(create, 'Register', () => signIn('register', name.value))
      hint(body, 'Use 2–15 letters, digits, underscores or dashes. Start with a letter.')
    }
    for (const item of profile.peers) {
      const line = row(body)
      add(line, 'strong', '', item.name || 'Guest ' + item.id.slice(0, 4))
      if (item.kind === 'request') button(line, 'Accept', () => friend('accept', item.id))
      if (item.kind === 'sent') add(line, 'small', '', 'Pending')
      if (item.invite) button(line, 'Join', () => join({ mode: 'private', room: item.invite }), 'accent')
      if (item.kind === 'friend' && state.me?.private)
        button(line, 'Invite', () => friend('invite', item.id))
      button(
        line,
        { blocked: 'Unblock', sent: 'Cancel', request: 'Decline' }[item.kind] || 'Remove',
        () => friend('remove', item.id),
      )
    }
  }
  function render() {
    if (!current) return
    if (!state.me && state.tab === 'chat') state.tab = 'campus'
    const pos = state.tab === previous ? body.scrollTop : 0
    previous = state.tab
    body.replaceChildren()
    tabs.replaceChildren()
    for (const [id, label] of [
      ['campus', 'Campus'],
      ['servers', 'Servers'],
      ['friends', 'Friends'],
      ['chat', 'Chat'],
    ]) {
      if (id === 'chat' && !state.me) continue
      const tab = button(
        tabs,
        label + (id === 'chat' && state.tab !== id && state.unread ? ' · ' + state.unread : ''),
        () => change(id),
      )
      tab.setAttribute('aria-pressed', String(id === state.tab))
    }
    if (state.tab === 'servers') browse()
    else if (state.tab === 'friends') friends()
    else if (state.tab === 'chat') chat()
    else if (state.me) active()
    else start()
    if (loading) setLoading(true)
    body.scrollTop = pos
    showNotice()
  }
  function showNotice() {
    if (state.notice || state.error) message(state.notice || state.error)
    state.notice = ''
  }
  function refresh() {
    if (!current) return
    // Keep the active field, its selection, and any IME composition intact
    // when somebody else moves, joins, or writes a message.
    if (state.me && state.tab === previous && state.tab === 'chat') {
      refreshChat?.()
      showNotice()
      return
    }
    if (state.tab === previous && state.tab === 'friends' && body.contains(document.activeElement)) {
      showNotice()
      return
    }
    render()
  }
  render()
  if (state.tab === 'friends') loadFriends()
  if (state.tab === 'servers') loadServers()
  return {
    refresh,
    dispose() {
      current = false
    },
  }
}
