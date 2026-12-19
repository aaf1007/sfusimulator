// Only commit a transfer once the whole building is ready. If a player backs
// out, the completed download may warm the cache, but must never move them.
export function visitWhenReady(atlas, { pause, resume }) {
  let waiting = false
  return function visit(levels, proceed) {
    if (waiting) return
    const pending = levels.filter((level) => !atlas.interiors.ready(level))
    if (!pending.length) return proceed()
    waiting = true
    pause()
    const dialog = document.createElement('dialog')
    dialog.className = 'building-wait'
    dialog.setAttribute('aria-labelledby', 'building-wait-title')
    dialog.innerHTML = `<strong id="building-wait-title"></strong><p role="status"></p><div><button type="button">Cancel</button><button type="button" class="accent" hidden>Retry</button></div>`
    const [cancel, retry] = dialog.querySelectorAll('button')
    const message = dialog.querySelector('p')
    dialog.querySelector('strong').textContent =
      pending.length > 1 ? 'Campus tour' : atlas.indoors[pending[0]].name
    function dismiss() {
      if (!dialog.isConnected) return
      dialog.close()
      dialog.remove()
      waiting = false
      resume()
    }
    async function load() {
      retry.hidden = true
      message.textContent = pending.length > 1 ? 'Loading tour stops…' : 'Loading the interior…'
      try {
        await Promise.all(pending.map(atlas.interiors.load))
      } catch {
        if (!dialog.isConnected) return
        message.textContent = 'The interior couldn’t load. Check your connection and try again.'
        retry.hidden = false
        retry.focus()
        return
      }
      if (!dialog.isConnected) return
      dismiss()
      proceed()
    }
    dialog.oncancel = cancel.onclick = dismiss
    retry.onclick = load
    document.body.append(dialog)
    dialog.showModal()
    load()
  }
}
