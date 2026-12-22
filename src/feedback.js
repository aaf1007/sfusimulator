import { topics, devices, noteLimit } from './feedback-schema.mjs'
import './feedback.css'

const options = (choices) =>
  Object.entries(choices)
    .map(([key, label]) => `<option value="${key}">${label}</option>`)
    .join('')

// This form is shared with the lightweight page for visitors whose device
// couldn't load the 3D scene. Neither entry point needs a player profile.
export function mountFeedback(root, close) {
  const finish = close
    ? '<button class="visit-submit" type="button">Resume game</button>'
    : '<a class="visit-submit" href="/">Visit campus</a>'
  root.innerHTML = `<div class="visit-card">
    ${close ? '<button class="visit-close" type="button" aria-label="Close feedback">×</button>' : ''}
    <div class="visit-brand">SFU Simulator</div>
    <h2 id="panel-title">How was your visit?</h2>
    <form autocomplete="off">
      <fieldset>
        <legend>Rate your experience</legend>
        <div class="visit-ratings">${['Poor', 'Fair', 'Okay', 'Good', 'Great'].map((label, i) => `<label><input type="radio" name="rating" value="${i + 1}" required aria-label="${i + 1} out of 5, ${label}"><span>${i + 1}</span></label>`).join('')}</div>
        <div class="visit-range" aria-hidden="true"><span>Poor</span><span>Great</span></div>
      </fieldset>
      <div class="visit-selects">
        <label>Topic<select name="topic"><option value="">Optional</option>${options(topics)}</select></label>
        <label>Device<select name="device"><option value="">Optional</option>${options(devices)}</select></label>
      </div>
      <label>What stood out or got in the way?
        <textarea name="note" maxlength="${noteLimit}" rows="3" placeholder="Optional · up to ${noteLimit} characters" aria-describedby="visit-privacy"></textarea>
      </label>
      <p id="visit-privacy">Leave out names, contact details and student numbers. Feedback goes privately to the developer without your session cookie and expires after 14 days.</p>
      <p role="alert" hidden></p>
      <button class="visit-submit" type="submit">Send feedback</button>
    </form></div>`
  const form = root.querySelector('form')
  const heading = root.querySelector('h2')
  const send = form.querySelector('button')
  const alert = form.querySelector('[role=alert]')
  const cancel = root.querySelector('.visit-close')
  if (cancel) cancel.onclick = close
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (send.disabled) return
    const data = Object.fromEntries(new FormData(form))
    data.rating = Number(data.rating)
    send.disabled = true
    send.textContent = 'Sending…'
    alert.hidden = true
    let message = 'Couldn’t send feedback. Check your connection and try again.'
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify(data),
      })
      if (response.status === 429) message = 'Please wait a minute before trying again.'
      const result = await response.json()
      if (response.ok && result.ok === true) {
        if (!form.isConnected) return
        heading.textContent = 'Thanks for playing!'
        heading.tabIndex = -1
        form.innerHTML = `<p role="status">Your feedback was sent.</p>${finish}`
        if (close) form.querySelector('button').onclick = close
        heading.focus()
        return
      }
      if ([400, 429].includes(response.status) && typeof result.error === 'string')
        message = result.error
    } catch {
      // Keep the draft on screen until a retry succeeds or the player closes it.
    }
    if (!form.isConnected) return
    alert.textContent = message
    alert.hidden = false
    send.disabled = false
    send.textContent = 'Try again'
    alert.scrollIntoView({ block: 'nearest' })
  }
}
