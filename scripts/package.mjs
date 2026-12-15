// Keep the full game, typefaces, sound synthesis, GIS layers and route
// grids in one HTML file. file:// has no permission to fetch sibling files.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'

const files = {
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.bin': 'application/octet-stream',
  '.txt': 'text/plain;charset=utf-8',
}
const data = {}
for (let file of readdirSync('public')) {
  if (file.startsWith('.')) continue
  const mime = files[extname(file)]
  if (!mime) throw Error('Unknown map asset ' + file)
  data[file] = 'data:' + mime + ';base64,' + readFileSync('public/' + file).toString('base64')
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
