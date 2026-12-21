import { boardIn, setBoard } from './boards.js'

// Switching off collaboration restores the exact local drawing, including
// the projection screen position. Shared edits never include those marks.
export function sharedBoard(game, send, notify, canWrite) {
  const p = game.p
  let current = null
  const key = () => (p.room && p.level ? p.level + '/' + p.room.id : null)
  function leave() {
    if (!current) return
    const { target, notes, local, closeEditor } = current
    send({ type: 'watch', key: current.key, on: false })
    if (target === boardIn(target.room)) setBoard(target, local.strokes, local.raised)
    else Object.assign(notes, local)
    current = null
    // The editor has a separate working copy of the shared strokes.
    closeEditor?.()
  }
  function watch() {
    const target = boardIn(p.room)
    if (!key() || !target?.surface) return
    const local = { ...target.notes }
    current = {
      key: key(),
      target,
      notes: target.notes,
      local,
      revision: null,
      received: false,
      lastRequest: performance.now(),
      attempts: 1,
    }
    send({ type: 'watch', key: current.key, on: true })
    notify('Joining the shared board…')
  }
  function receive(m) {
    if (!current || current.key !== m.key || key() !== m.key) return
    if (m.unavailable) {
      leave()
      notify('Shared drawing unavailable. Your personal board is back.')
      return
    }
    current.revision = m.revision
    current.received = true
    current.author = m.id
    setBoard(current.target, m.strokes, m.raised ?? current.local.raised)
    notify(
      m.name
        ? m.name + ' shared a board'
        : canWrite()
          ? 'Shared board ready · K to edit'
          : 'Shared board ready · View only',
    )
  }
  function editor(closeEditor) {
    if (!current?.received || key() !== current.key || !canWrite()) return null
    if (closeEditor) current.closeEditor = closeEditor
    const source = current
    const revision = source.revision
    return (strokes, raised) => {
      if (current !== source || current.revision !== revision) {
        notify('Board changed. Reopen to see the latest version.')
        return
      }
      const lines = strokes.map((line) => ({
        ...line,
        points: line.points.map((q) => Number(q.toFixed(4))),
      }))
      const { width, height } = source.target.surface
      const packet = {
        type: 'board',
        key: source.key,
        strokes: lines,
        raised,
        revision,
        aspect: width / height,
      }
      if (JSON.stringify(packet).length > 48000 || lines.length > 90)
        notify('Drawing too large. Share fewer strokes.')
      else send(packet)
    }
  }
  return {
    watch,
    leave,
    editor,
    receive,
    get active() {
      return !!current
    },
    get ready() {
      return !!current?.received
    },
    get author() {
      return current?.author
    },
    get available() {
      return !!boardIn(p.room)?.surface
    },
    update(now) {
      if (!current) return
      if (current.key !== key() || current.target !== boardIn(p.room)) return leave()
      if (current.received || now - current.lastRequest < 1400) return
      // A watch may reach the server before the first pose on this floor.
      if (current.attempts >= 4) {
        leave()
        notify('Could not join. Your personal board is still here.')
        return
      }
      current.attempts++
      current.lastRequest = now
      send({ type: 'watch', key: current.key, on: true })
    },
  }
}
