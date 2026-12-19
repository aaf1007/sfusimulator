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
    this.walk.blocks(id, blocked)
  }
  kick(id) {
    this.walk.leave(this.walk.players.get(id), 'Session ended', 4003)
  }
  fetch(request) {
    const grant = JSON.parse(request.headers.get('X-Campus-Grant'))
    this.room = grant.room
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
      socket.addEventListener('message', (event) => this.walk.receive(p, event.data, Date.now()))
      const leave = () => this.walk.leave(p, 'Disconnected')
      socket.addEventListener('close', leave)
      socket.addEventListener('error', leave)
      if (!this.timer) this.timer = setInterval(() => this.tick(), 100)
    }
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { 'Sec-WebSocket-Protocol': 'campus-v1' },
    })
  }
  tick() {
    const now = Date.now()
    this.walk.tick(now)
    if (!this.walk.players.size) {
      clearInterval(this.timer)
      this.timer = null
    } else if (now >= this.heartbeat) {
      this.heartbeat = now + 40000
      this.background(
        this.directory().keep(
          this.room,
          Array.from(this.walk.players.values(), (p) => p.lease),
        ),
      )
    }
  }
}
