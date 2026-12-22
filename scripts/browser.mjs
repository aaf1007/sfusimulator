import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

// Geometry checks and baking scripts jump synchronously between arbitrary
// floors. Ask Vite for the editable layers, as opposed to a packaged visit.
export const devSite = process.env.SITE || 'http://localhost:5188/'
const source = new URL(devSite)
source.searchParams.set('source', '1')
export const site = source.href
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
