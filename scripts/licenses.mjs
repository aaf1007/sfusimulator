import { readFileSync, writeFileSync } from 'node:fs'

const copyrights = ['WALKABLE SFU  /  SOFTWARE AND TYPE LICENCES\n']
for (const name of [
  'three',
  'earcut',
  'lucide',
  '@fontsource-variable/archivo',
  '@fontsource-variable/manrope',
  '@fontsource/ibm-plex-mono',
]) {
  const folder = 'node_modules/' + name
  const { version } = JSON.parse(readFileSync(folder + '/package.json', 'utf8'))
  const license = readFileSync(folder + '/LICENSE', 'utf8')
  copyrights.push(name + ' ' + version + '\n' + '-'.repeat(55) + '\n' + license.trim() + '\n')
}
writeFileSync('public/licenses.txt', copyrights.join('\n'))
