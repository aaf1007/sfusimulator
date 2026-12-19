// Touch smoke test with a second browser engine. This still runs on the host GPU.
import { webkit, devices } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import { Player, site } from './online-client.mjs'

if (!['localhost', '127.0.0.1'].includes(new URL(site).hostname)) throw Error('Use a local Worker.')
const browser = await webkit.launch()
const phone = await browser.newPage({ ...devices['iPhone 13'] })
const peer = new Player()
const faults = [],
  traffic = []
phone.setDefaultTimeout(20000)
phone.on('pageerror', (err) => faults.push(err.message))
phone.on('request', (req) => {
  if (/^https?:/.test(req.url())) traffic.push(new URL(req.url()).pathname)
})
phone.on('console', (msg) => {
  if (msg.type() === 'error') console.log(msg.text().slice(0, 170))
})
const tap = (selector) => phone.locator(selector).first().tap()
const button = (name) => phone.getByRole('button', { name, exact: true }).first().tap()
const load = async (url) => {
  await phone.goto(url, { waitUntil: 'domcontentloaded' })
  await phone.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await phone.locator('#loading').waitFor({ state: 'hidden' })
}
try {
  await load(pathToFileURL(resolve('SFU-Simulator.html')).href)
  await tap('.home-games')
  await tap('[data-game=skate]')
  await phone
    .locator('.interact')
    .filter({ hasText: /Step off|Dismount/ })
    .waitFor()
  await tap('.interact')
  assert.deepEqual(traffic, [])
  assert.equal(await phone.locator('.online-start').count(), 0)
  console.log('Standalone WebKit touch play passed without network traffic')
  await peer.enter({ mode: 'create' })
  await load(site + '/#room=' + peer.grant.room)
  const covers = phone.waitForResponse((r) => r.url().endsWith('/games.webp'))
  await tap('.home-games')
  assert.ok((await covers).ok(), 'Missing game covers')
  await tap('.dismiss')
  await tap('.online-start')
  await button('Join friends')
  await phone.locator('.cloud-party').filter({ hasText: '2 / 8' }).waitFor()
  await phone.locator('.companion').waitFor()
  await tap('.cloud-party')
  await tap('.campus-person')
  await button('Meet')
  await tap('.cloud-party')
  await button('Leave')
  await tap('.dismiss')
  await phone.locator('.companion').waitFor({ state: 'detached' })
  await tap('.locator')
  await phone.locator('#finder').fill('AQ 3182')
  await tap('[data-pick="0"]')
  await phone.locator('#spot').filter({ hasText: '3182' }).waitFor()
  assert.deepEqual(faults, [])
  console.log('WebKit mobile invite, Meet, Leave and classroom search passed')
} catch (error) {
  console.log(faults, (await phone.locator('body').innerText()).slice(-320))
  mkdirSync('ref', { recursive: true })
  await phone.screenshot({ path: 'ref/webkit-error.jpg', mask: [phone.locator('input')] })
  throw error
} finally {
  peer.leave()
  await browser.close()
}
