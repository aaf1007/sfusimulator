import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

mkdirSync('ref', { recursive: true })
const call = (program, args) => execFileSync(program, args, { stdio: 'inherit' })
call(process.env.CXX || 'c++', [
  '-O3',
  '-ffast-math',
  '-std=c++17',
  'scripts/clouds.cpp',
  '-o',
  'ref/clouds',
])
call('ref/clouds', process.argv.slice(2))
for (const kind of ['ambient', 'sun']) {
  const file = 'sky-' + kind
  call('cwebp', [
    '-quiet',
    '-sharp_yuv',
    '-m',
    '5',
    '-q',
    '96',
    'ref/' + file + '.ppm',
    '-o',
    'public/' + file + '.webp',
  ])
}
