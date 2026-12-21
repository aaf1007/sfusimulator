import { DurableObject } from 'cloudflare:workers'
import { Walk } from './walk.js'

// Rooms are transient. Stop the timer and release every seat as soon as
// the last socket closes. No coordinate stream is written to storage.
export class Campus extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.walk = new Walk({
      release: (p) => this.background(this.directory().release(this.room, p.id, p.lease)),
      report: (...args) => this.directory().report(...args),
    })
    this.arrivals = new Set()
    this.heartbeat = 0
    this.timer = null
  }
  directory() {
    return this.env.LOBBY.getByName('directory')
  }
  background(request) {
    this.ctx.waitUntil(request.catch(() => console.warn('Campus directory unavailable')))
  }
  blocks(id, blocked) {
    for (const arriving of this.arrivals) if (arriving.id === id) arriving.blocked = blocked
    this.walk.blocks(id, blocked)
  }
  kick(id) {
    for (const arriving of this.arrivals) if (arriving.id === id) this.arrivals.delete(arriving)
    this.walk.leave(this.walk.players.get(id), 'Session ended', 4003)
  }
  async fetch(request) {
    const grant = JSON.parse(request.headers.get('X-Campus-Grant'))
    this.room = grant.room
    // Keep a concurrent block or sign-out ahead of the directory reply.
    // No welcome, roster or board is sent until the seat is confirmed.
    const arriving = { id: grant.id }
    this.arrivals.add(arriving)
    try {
      const blocked = await this.directory().confirmSeat(grant.room, grant.id, grant.lease)
      if (!blocked || !this.arrivals.has(arriving) || Date.now() >= grant.expires)
        return new Response('Seat expired', { status: 403 })
      // An older confirmation must not evict a replacement that won the race.
      for (const pending of this.arrivals) {
        if (pending === arriving) break
        if (pending.id === grant.id) this.arrivals.delete(pending)
      }
      grant.blocked = arriving.blocked ?? blocked
    } catch {
      this.background(this.directory().release(grant.room, grant.id, grant.lease))
      return new Response('Campus unavailable', { status: 503 })
    } finally {
      this.arrivals.delete(arriving)
    }
    const [client, socket] = Object.values(new WebSocketPair())
    socket.accept()
    const send = (data) => {
      if (socket.readyState === 1) socket.send(JSON.stringify(data))
    }
    const close = (code, reason) => {
      if (socket.readyState < 2) socket.close(code, reason)
    }
    const p = this.walk.join(grant, send, close, Date.now())
    if (!p) {
      this.background(this.directory().release(this.room, grant.id, grant.lease))
      close(4004, 'Campus full')
    } else {
      p.sessionExpires = grant.sessionExpires
      socket.addEventListener('message', (event) => this.walk.receive(p, event.data, Date.now()))
      const leave = () => this.walk.leave(p, 'Disconnected')
      socket.addEventListener('close', leave)
      socket.addEventListener('error', leave)
      if (!this.timer) this.timer = setInterval(() => this.tick(), 100)
      await this.walk.checkDrawings(p, async (ids) => {
        try {
          return await this.directory().blockedAuthors(p.id, ids)
        } catch {
          // Keep the room playable while withholding unverified drawings.
          console.warn('Unable to check classroom drawings')
          return ids
        }
      })
    }
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { 'Sec-WebSocket-Protocol': 'campus-v1' },
    })
  }
  async renew() {
    // Only confirmed leases extend a socket's deadline. If the directory
    // goes away, Walk times out the socket and the client can reconnect.
    const players = [...this.walk.players.values()]
    const renewed = await this.directory().keep(
      this.room,
      players.map((p) => p.lease),
    )
    for (const p of players) {
      if (this.walk.players.get(p.id) !== p) continue
      if (renewed.leases.includes(p.lease)) {
        p.expires = Math.max(p.expires, Math.min(p.sessionExpires, renewed.expires))
        continue
      }
      // Confirmation can swap the lease while its reply is in flight.
      // Let join replace the socket without extending its old deadline.
      if (![...this.arrivals].some((arrival) => arrival.id === p.id))
        this.walk.leave(p, 'Seat closed', 4001)
    }
  }
  tick() {
    const now = Date.now()
    this.walk.tick(now)
    if (!this.walk.players.size) {
      clearInterval(this.timer)
      this.timer = null
    } else if (now >= this.heartbeat) {
      this.heartbeat = now + 40000
      this.background(this.renew())
    }
  }
}
