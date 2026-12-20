import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage()
  // Use an isolated origin and real storage, without the running game
  // making automatic visits while testing a damaged profile.
  const url = new URL('save-test.html', site).href
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html>' }))
  await page.goto(url)
  const checks = await page.evaluate(async () => {
    const { preferences } = await import('/src/prefs.js')
    const key = 'burnaby.v1'
    const results = []
    const check = (ok, label) => {
      if (!ok) throw Error(label)
      results.push(label)
    }
    let profile = preferences()
    profile.visits.add('Library')
    profile.settings.quality = 'High'
    profile.outfit.hoodie = 2
    profile.save()
    const first = localStorage.getItem(key)
    profile = preferences()
    check(profile.visits.has('Library') && profile.outfit.hoodie === 2, 'restore visits and clothing')
    const get = Storage.prototype.getItem
    Storage.prototype.getItem = () => {
      throw new DOMException('Blocked', 'SecurityError')
    }
    profile = preferences()
    Storage.prototype.getItem = get
    profile.settings.sound = true
    profile.save()
    check(localStorage.getItem(key) === first, 'preserve progress on failed read')
    const partial = first.slice(0, -2)
    localStorage.setItem(key, partial)
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError')
    }
    profile = preferences()
    profile.visits.add('AQ')
    profile.save()
    Storage.prototype.setItem = set
    check(localStorage.getItem(key) === partial, 'keep damaged save if backup fails')
    profile.save()
    profile.save()
    check(localStorage.getItem(key + '.damaged') === partial, 'retain damaged data')
    check(preferences().visits.has('AQ'), 'new progress after recovery')
    localStorage.setItem(key, JSON.stringify({ visits: 'test', settings: { fov: 999 } }))
    profile = preferences()
    check(!profile.visits.size && profile.settings.fov === 90, 'ignore malformed visits and cap FOV')
    return results
  })
  console.log(checks)
  assert.ok(checks.length >= 6)
} finally {
  await browser.close()
}
