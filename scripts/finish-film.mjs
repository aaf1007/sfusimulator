import { spawnSync } from 'node:child_process'
import { renameSync } from 'node:fs'

const cmd = spawnSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-i',
    'ref/tour/pictures.mp4',
    '-i',
    'ref/tour/music.wav',
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '224k',
    '-af',
    'volume=-0.7dB',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    '-metadata',
    'title=SFU Simulator · Burnaby Mountain',
    '-metadata',
    'comment=Independent simulation. Map data © OpenStreetMap contributors, www.openstreetmap.org/copyright.',
    'ref/tour/finished.mp4',
  ],
  { stdio: 'inherit' },
)
if (cmd.error) throw cmd.error
if (cmd.status) throw Error('Failed to encode soundtrack')
renameSync('ref/tour/finished.mp4', 'SFU-Simulator-Tour.mp4')
