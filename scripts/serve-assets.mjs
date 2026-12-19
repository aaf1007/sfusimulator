import { extname, resolve, sep } from 'node:path'
import { mimeTypes, packageAssets, publishAssets } from './campus-assets.mjs'

// npm run dev uses the same packed layers as a hosted build. The survey
// tools can still fetch the editable originals by their public names.
export function serveAssets() {
  let current
  async function prepare() {
    const files = new Map()
    const manifest = publishAssets(await packageAssets(), (path, bytes) => {
      if (path.startsWith('assets/')) files.set('/' + path, bytes)
    })
    return { files, manifest }
  }
  return {
    name: 'campus-assets',
    apply: 'serve',
    configureServer(server) {
      const directory = resolve(server.config.publicDir) + sep
      server.watcher.on('all', (_, file) => {
        if (file.startsWith(directory)) current = null
      })
      server.middlewares.use(async (request, response, next) => {
        const path = request.url.split('?')[0]
        if (!current || !path.startsWith('/assets/')) return next()
        try {
          const data = (await current).files.get(path)
          if (!data) return next()
          response.setHeader('Content-Type', mimeTypes[extname(path)])
          response.setHeader('Cache-Control', 'public,max-age=31536000,immutable')
          response.end(data)
        } catch (error) {
          next(error)
        }
      })
    },
    async transformIndexHtml(html, context) {
      const query = new URL(context.originalUrl || context.path, 'http://localhost').searchParams
      if (query.has('test') || query.has('source')) return html
      current ??= prepare().catch((error) => {
        current = null
        throw error
      })
      const { manifest } = await current
      return html.replace(
        '<head>',
        `<head><script type="application/json" id="campus-assets">${manifest}</script>`,
      )
    },
  }
}
