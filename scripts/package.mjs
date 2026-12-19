// Keep the full game, typefaces, sound synthesis, GIS layers and route
// grids in one HTML file. file:// has no permission to fetch sibling files.
import { readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { packageAssets, publishAssets, mimeTypes } from './campus-assets.mjs'

const packed = await packageAssets()
const data = {}
for (const [file, bytes] of Object.entries(packed.common)) {
  const mime = mimeTypes[extname(file)]
  if (!mime) throw Error('Unknown map asset ' + file)
  data[file] = 'data:' + mime + ';base64,' + bytes.toString('base64')
}
const base = readFileSync('dist/index.html', 'utf8')
const html = base
  .replace(/href="(?:\.\/|\/)?peak\.svg"/g, 'href="' + data['peak.svg'] + '"')
  .replace('</head>', () => '<script>window.__CAMPUS__=' + JSON.stringify(data) + '</script>\n</head>')
if (
  !html.includes('window.__CAMPUS__={') ||
  /<script\b[^>]+src="/.test(html) ||
  /href="[^"]*peak\.svg"/.test(html)
)
  throw Error('One or more assets are external')
for (const file of ['dist/index.html', 'SFU-Simulator.html']) writeFileSync(file, html)
console.log(
  'SFU-Simulator.html — ' +
    (Buffer.byteLength(html) / 1e6).toFixed(2) +
    ' MB, ' +
    Object.keys(data).length +
    ' assets embedded',
)

// The network edition can cache each GIS layer separately. Only this build
// exposes the multiplayer UI. An offline file has no API origin to contact.
const manifest = publishAssets(packed, (path, bytes) => writeFileSync('dist-online/' + path, bytes))
const online = readFileSync('dist-online/index.html', 'utf8')
if (!online.includes('<head>') || !/<script\b[^>]+src="\.\/assets\//.test(online))
  throw Error('Hosted build missing its application bundle')
writeFileSync(
  'dist-online/index.html',
  online.replace(
    '<head>',
    `<head><meta name="campus-online" content="1"><script type="application/json" id="campus-assets">${manifest}</script>`,
  ),
)
writeFileSync(
  'dist-online/_headers',
  `/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`,
)
