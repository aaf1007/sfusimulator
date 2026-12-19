import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

export const site = process.env.SITE || 'http://localhost:5188/'
export const testSite = new URL('?test=1', site).href
export async function launch({ trustedLocalKey } = {}) {
  mkdirSync('ref', { recursive: true })
  const args = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader']
  if (process.env.SOFTWARE) args.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader')
  if (trustedLocalKey) args.push('--ignore-certificate-errors-spki-list=' + trustedLocalKey)
  args.push('--disable-background-timer-throttling')
  const options = { headless: true, args }
  try {
    return await chromium.launch({ ...options, channel: 'chrome' })
  } catch (err) {
    if (!/executable|not found|not installed|distribution/i.test(err.message)) throw err
    return chromium.launch(options)
  }
}
