import { mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { trace } from '../src/board-ink.js'
import { launch } from './browser.mjs'

export async function renderEvidence({ strokes, aspect }) {
  const browser = await launch()
  try {
    const width = 1600,
      height = Math.round(width / Math.max(1, Math.min(8, aspect || 2.5)))
    const page = await browser.newPage({ viewport: { width, height: height * 2 } })
    await page.route('**/*', (route) => route.abort())
    // Only the bundled renderer is executable. Reported text and freehand
    // points travel separately as structured data on a blank, offline page.
    await page.addScriptTag({ content: 'window.trace = ' + trace.toString() })
    await page.evaluate(
      ({ strokes, width, height }) => {
        document.body.style.margin = '0'
        for (const background of ['#f7f7f4', '#202426']) {
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          canvas.style.cssText = 'display:block;background:' + background
          document.body.append(canvas)
          window.trace(canvas.getContext('2d'), strokes)
        }
      },
      { strokes, width, height },
    )
    const image = await page.screenshot()
    const path = join(await mkdtemp(join(tmpdir(), 'sfu-board-')), 'drawing.png')
    await writeFile(path, image, { mode: 0o600, flag: 'wx' })
    return path
  } finally {
    await browser.close()
  }
}
