// Exercise the packaged site with two isolated profiles and virtual passkeys.
import { launch } from './browser.mjs'
import { site } from './online-client.mjs'
import assert from 'node:assert/strict'
import { connect } from 'node:tls'
import { createHash } from 'node:crypto'
import { once } from 'node:events'

// Trust only the local Wrangler fixture's test key in this browser.
async function localTestKey() {
  const { hostname, port } = new URL(site)
  const socket = connect({
    host: hostname,
    port: Number(port),
    servername: 'localhost',
    rejectUnauthorized: false,
  })
  try {
    await once(socket, 'secureConnect', { signal: AbortSignal.timeout(5000) })
    const key = socket.getPeerX509Certificate().publicKey.export({ type: 'spki', format: 'der' })
    return createHash('sha256').update(key).digest('base64')
  } finally {
    socket.destroy()
  }
}
const secure = site.startsWith('https:')
const browser = await launch({ trustedLocalKey: secure ? await localTestKey() : undefined })
const errors = []
const suffix = Date.now().toString(36).slice(-6)
const aName = 'Ant' + suffix,
  bName = 'Bay' + suffix
async function open(touch, url = site.replace('127.0.0.1', 'localhost')) {
  const context = await browser.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 780 },
    hasTouch: touch,
    isMobile: touch,
  })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message.slice(0, 300))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 260))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname)
  })
  page.setDefaultTimeout(23000)
  const el = (s) => page.locator(s)
  const click = async (locator) => (touch ? locator.tap() : locator.click())
  const hit = (s) => click(el(s).first())
  const btn = (label) => click(page.getByRole('button', { name: label, exact: true }).first())
  const see = (s, text) => el(s).filter({ hasText: text }).first().waitFor({ state: 'visible' })
  const capture = (label) =>
    page.screenshot({
      animations: 'disabled',
      path: 'ref/hosted-' + label + '.jpg',
      quality: 90,
      mask: [el('input[readonly]')],
    })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready, null, { timeout: 80000 })
  await el('#loading').waitFor({ state: 'hidden' })
  async function signup(name) {
    await btn('Friends')
    await page.getByPlaceholder('Choose a username').fill(name)
    await btn('Register')
    await see('.campus-row', name)
    const cookies = await context.cookies(url)
    assert.equal(cookies.length, 1)
    const [cookie] = cookies
    assert.equal(cookie.name, secure ? '__Host-sfu' : 'sfu')
    assert.ok(
      cookie.httpOnly && cookie.secure === secure && cookie.path === '/' && cookie.sameSite === 'Strict',
    )
  }
  async function classroom() {
    await hit('.locator')
    await el('#finder').fill('AQ 3182')
    await el('[data-pick="0"]').waitFor()
    await el('#finder').press('Enter')
    await see('#spot', 'AQ 3182')
  }
  return { page, context, el, btn, hit, see, capture, signup, classroom }
}
try {
  const a = await open(false)
  await a.capture('home')
  await a.hit('.online-start')
  await a.capture('choices')
  await a.signup(aName)
  console.log('Passkey registration passed')
  await a.btn('Campus')
  await a.btn('Create private party')
  await a.see('.cloud-party', '1 / 8')
  await a.hit('.cloud-party')
  const link = await a.el('input[readonly]').inputValue()
  assert.ok(link.includes('#room='))
  const b = await open(true, link)
  await b.capture('mobile-home')
  await b.hit('.online-start')
  await b.capture('mobile-invite')
  await b.signup(bName)
  await b.btn('Campus')
  await b.btn('Join friends')
  await a.see('.campus-panel', '2 / 8')
  await b.see('.cloud-party', '2 / 8')
  await b.capture('mobile-hud')
  await a.see('.campus-person', bName)
  await a.hit('.campus-person')
  await a.capture('player')
  await a.btn('Add friend')
  await a.see('.campus-note', 'sent')
  await b.hit('.cloud-party')
  await b.btn('Friends')
  await b.btn('Accept')
  await b.see('.campus-note', 'updated')
  await b.btn('Invite')
  await b.see('.campus-note', 'sent')
  await a.btn('Friends')
  await a.see('.campus-row', 'Join')
  console.log('Private invite and mutual friend actions passed')
  await a.btn('Chat')
  await b.hit('.campus-tabs button:last-child')
  const draft = b.el('.campus-row input')
  await draft.pressSequentially('Meet after class')
  await draft.evaluate((input) => input.setSelectionRange(5, 10))
  await a.el('.campus-row input').fill('Meet at the pond')
  await a.btn('Send')
  await b.see('.campus-chat', 'Meet at the pond')
  assert.deepEqual(
    await draft.evaluate((input) => [
      input.value,
      input === document.activeElement,
      input.selectionStart,
      input.selectionEnd,
    ]),
    ['Meet after class', true, 5, 10],
  )
  await b.capture('mobile-chat')
  await b.el('.campus-row input').fill('<img>')
  await b.btn('Send')
  await b.see('.campus-note', 'Message not sent')
  await a.hit('.dismiss')
  await a.classroom()
  await b.btn('Campus')
  await b.hit('.campus-person')
  await b.btn('Meet')
  await b.see('#spot', '3182')
  for (const q of [a, b]) {
    await q.hit('.cloud-party')
    await q.btn('View shared board')
    await q.see('.campus-panel', 'Edit board')
    await q.hit('.dismiss')
  }
  // Both players begin on an empty board. The second editor gets a
  // preview of both labels before deciding whether to publish the update.
  for (const [q, text] of [
    [a, 'Meet in AQ 3182'],
    [b, 'Bring your notes'],
  ]) {
    await q.page.keyboard.press('k')
    await q.hit('[data-tool=type]')
    await q.el('.type-box input').fill(text)
  }
  await b.btn('Share')
  await b.el('.board-editor .paper').waitFor({ state: 'detached' })
  await a.btn('Share')
  await a.see('.share-status', 'Board changed')
  await a.btn('Share')
  await b.see('#message', aName + ' shared a board')
  await b.page.keyboard.press('k')
  await b.hit('.undo-stroke')
  assert.equal(await b.el('.undo-stroke').isDisabled(), false)
  await b.capture('board')
  await b.hit('.dismiss')
  await b.hit('.cloud-party')
  await b.hit('.campus-person')
  await b.el('select[aria-label="Report reason"]').selectOption('Inappropriate board')
  await b.btn('Report')
  await b.see('.campus-note', 'Report sent')
  await b.btn('Leave')
  await b.hit('.dismiss')
  await a.see('.cloud-party', '1 / 8')
  await b.page.keyboard.press('k')
  assert.equal(await b.el('.undo-stroke').isDisabled(), true)
  console.log('Moderated nearby chat, cross-floor Meet, shared board and solo restoration passed')
  await a.hit('.cloud-party')
  const releaseProfile = Promise.withResolvers()
  await a.page.route(
    '**/api/profile',
    async (route) => {
      await releaseProfile.promise
      await route.continue()
    },
    { times: 1 },
  )
  try {
    const requested = a.page.waitForRequest('**/api/profile')
    await a.btn('Friends')
    await requested
    const invite = a.page.getByRole('button', { name: 'Invite', exact: true })
    await invite.waitFor()
    assert.ok(await invite.isDisabled(), 'A cached invitation must wait for the active refresh')
  } finally {
    releaseProfile.resolve()
  }
  await a.btn('Invite')
  await a.see('.campus-note', 'Invitation sent')
  await b.hit('.dismiss')
  await b.hit('.cloud-party')
  await b.btn('Friends')
  await b.see('.campus-row', 'Join')
  await b.btn('Join')
  await b.see('.cloud-party', '2 / 8')
  await b.page.keyboard.press('u')
  await b.see('.campus-chat', 'No messages nearby')
  await b.btn('Campus')
  await b.hit('.campus-person')
  await b.btn('Mute')
  await b.btn('Chat')
  await a.btn('Chat')
  const field = a.el('.campus-row input')
  await field.fill('Library after class')
  await field.press('Enter')
  await a.see('.campus-chat', 'Library after class')
  await b.see('.campus-chat', 'No messages nearby')
  await b.btn('Campus')
  await b.hit('.campus-person')
  await b.btn('Unmute')
  await b.btn('Chat')
  await a.page.waitForTimeout(1250)
  await field.fill('See you next time')
  await field.press('Enter')
  await b.see('.campus-chat', 'See you next time')
  assert.ok(!(await b.el('.campus-chat').innerText()).includes('Library after class'))
  console.log('Friend invitation rejoin, empty chat history, keyboard chat, mute and unmute passed')
  await b.hit('.dismiss')
  await b.classroom()
  await b.hit('.cloud-party')
  await b.btn('Campus')
  await b.btn('View shared board')
  await b.btn('Edit board')
  assert.equal(await b.el('.undo-stroke').isDisabled(), false)
  await a.btn('Campus')
  await a.hit('.campus-person')
  await a.btn('Block')
  await b.see('#message', 'Your personal board is back')
  await b.el('.board-editor .paper').waitFor({ state: 'detached' })
  await b.page.keyboard.press('k')
  await b.see('.apply-marks', 'Done')
  assert.equal(await b.el('.undo-stroke').isDisabled(), true)
  await b.hit('.dismiss')
  await b.hit('.cloud-party')
  await b.btn('Leave')
  await a.btn('Friends')
  console.log('Blocking closed the other player’s editor and restored their own drawing')
  await a.btn('Sign out')
  await a.see('.cloud-party', 'Online')
  await a.hit('.cloud-party')
  await a.btn('Friends')
  await a.btn('Sign in with passkey')
  await a.see('.campus-row', aName)
  console.log('Passkey reauthentication passed')
  assert.deepEqual(errors, [])
} catch (e) {
  for (const context of browser.contexts()) {
    const page = context.pages()[0]
    console.log((await page.locator('body').innerText()).slice(-550))
    await page.screenshot({
      path: 'ref/hosted-error-' + browser.contexts().indexOf(context) + '.jpg',
      mask: [page.locator('input')],
    })
  }
  throw e
} finally {
  await browser.close()
}
