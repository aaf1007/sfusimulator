import { boardIn, setBoard } from './boards.js'

// Switching off collaboration restores the exact local drawing, including
// the projection screen position. Shared edits never include those marks.
export function sharedBoard(game, send, notify, canWrite) {
  const p = game.p
  let current = null
  let nextRequest = 0
  const key = () => (p.room && p.level ? p.level + '/' + p.room.id : null)
  function leave() {
    if (!current) return
    const { target, notes, local, closeEditor } = current
    send({ type: 'watch', key: current.key, on: false })
    if (target === boardIn(target.room)) setBoard(target, local.strokes, local.raised)
    else Object.assign(notes, local)
    current.pending?.('Sharing interrupted.')
    current.receipts.clear()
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
      receipts: new Map(),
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
  function result(m) {
    current?.receipts.get(m.request)?.(m.error)
  }
  function submit(source, packet, accepted) {
    return new Promise((resolve) => {
      // A timeout unlocks the tools, but a late receipt can still confirm
      // this draft. It must never dismiss a newer editor or its pending share.
      const timeout = setTimeout(
        () => finish('No reply yet. Check your connection and try again.'),
        8000,
      )
      function finish(error) {
        clearTimeout(timeout)
        if (source.pending === finish) source.pending = null
        resolve(error)
      }
      function receipt(error) {
        source.receipts.delete(packet.request)
        if (!error) accepted(source.pending !== finish)
        finish(error)
      }
      source.pending = finish
      source.receipts.set(packet.request, receipt)
      if (!send(packet)) receipt('Could not send. Check your connection and try again.')
    })
  }
  function editor(closeEditor) {
    if (!current?.received || key() !== current.key || !canWrite()) return null
    if (closeEditor) current.closeEditor = closeEditor
    const source = current
    let revision = source.revision
    let base = new Set(source.target.notes.strokes)
    let saved
    function confirmed(strokes, raised) {
      return (
        saved &&
        source.revision === saved.revision &&
        raised === saved.raised &&
        strokes.length === saved.strokes.length &&
        strokes.every((stroke, index) => stroke === saved.strokes[index])
      )
    }
    // The editor starts with a shallow copy. Carry just the marks added
    // here onto the newer drawing and require another explicit Share.
    function preview(strokes, raised) {
      const added = strokes.filter((stroke) => !base.has(stroke))
      const latest = source.target.notes
      base = new Set(latest.strokes)
      revision = source.revision
      return {
        strokes: [...latest.strokes, ...added],
        raised: added.length ? raised : latest.raised,
        error: 'Board changed. Review the update before sharing again.',
      }
    }
    return async (strokes, raised, onLateShare) => {
      if (current !== source || key() !== source.key) return { error: 'This board is closed.' }
      if (source.pending) return { error: 'Waiting for the previous share.' }
      if (confirmed(strokes, raised)) return {}
      if (source.revision !== revision) return preview(strokes, raised)
      const lines = strokes.map((line) => ({
        ...line,
        points: line.points.map((q) => Number(q.toFixed(4))),
      }))
      const { width, height } = source.target.surface
      const packet = {
        type: 'board',
        key: source.key,
        request: ++nextRequest,
        strokes: lines,
        raised,
        revision,
        aspect: width / height,
      }
      if (lines.length > 90 || JSON.stringify(packet).length > 48000)
        return { error: 'Drawing too large. Share fewer strokes.' }
      const error = await submit(source, packet, (late) => {
        revision = source.revision
        base = new Set(strokes)
        saved = { strokes, raised, revision }
        if (late) onLateShare?.()
      })
      if (confirmed(strokes, raised)) return {}
      if (error && source === current && source.revision !== revision) return preview(strokes, raised)
      return { error }
    }
  }
  return {
    watch,
    leave,
    editor,
    receive,
    result,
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
