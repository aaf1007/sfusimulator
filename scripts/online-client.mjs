import WebSocket from 'ws'
import { once } from 'node:events'

export const site = process.env.CAMPUS_SITE || 'http://127.0.0.1:8792'
if (!['localhost', '127.0.0.1'].includes(new URL(site).hostname)) throw Error('Use a local test Worker.')
export const pond = {
  x: -20.8,
  y: 0,
  z: 11,
  a: 0,
  look: 0,
  stride: 0,
  speed: 0,
  tilt: 0,
  air: 0,
  level: '',
  room: '',
  mode: 0,
  wear: [0, 1, 2, 3, 1, 0, 0, 0],
  wave: 0,
}
export class Player {
  constructor() {
    this.cookie = ''
    this.roster = []
    this.peers = []
    this.frames = 0
    this.messages = []
  }
  async post(path, data = {}, origin = site) {
    const response = await fetch(site + '/api/' + path, {
      method: 'POST',
      headers: { Origin: origin, Cookie: this.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    })
    const set = response.headers.get('Set-Cookie')
    if (set) this.cookie = set.split(';')[0]
    const json = await response.json()
    return { ...json, status: response.status }
  }
  async enter(request) {
    const grant = await this.post('join', request)
    if (grant.status !== 200) throw Error('Could not join (' + grant.status + '): ' + grant.error)
    this.grant = grant
    this.closed = this.error = null
    this.roster = []
    this.peers = []
    const socket = (this.socket = new WebSocket(
      site.replace(/^http/, 'ws') + '/api/socket',
      ['campus-v1', grant.lease],
      {
        headers: { Origin: site, Cookie: this.cookie },
        handshakeTimeout: 18000,
        perMessageDeflate: false,
      },
    ))
    socket.on('message', (bytes) => {
      if (socket !== this.socket) return
      const m = JSON.parse(bytes)
      if (m.type === 'frame') {
        this.frames++
        this.peers = m.peers
      } else if (m.type === 'roster') {
        this.roster = m.players
        this.count = m.count
      } else if (m.type === 'welcome') {
        this.identity = m
        socket.emit('ready')
      } else this.messages.push(m)
    })
    socket.on('error', (e) => {
      if (socket === this.socket) this.error = e.message
    })
    socket.on('close', (code) => {
      if (socket === this.socket) this.closed = code
    })
    await once(socket, 'ready', { signal: AbortSignal.timeout(20000) })
    this.send({ type: 'pose', pose: pond })
    return grant
  }
  send(m) {
    if (this.socket.readyState === 1) this.socket.send(JSON.stringify(m))
  }
  leave() {
    this.socket?.close()
  }
}
