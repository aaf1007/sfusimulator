// A 120 bpm, 18-bar cue for the game cut. All oscillator voices, percussion,
// ambient sounds and scene accents are synthesized at 48 kHz in stereo.
import { spawnSync } from 'node:child_process'
import { renameSync, writeFileSync } from 'node:fs'
import { sequence } from './launch-scenes.mjs'

const work = 'ref/launch/work'
const sr = 48000,
  tau = Math.PI * 2
const seconds = sequence.reduce((length, s) => length + s.beats * 0.5, 0)
const length = seconds * sr
const dry = new Float32Array(length * 2),
  echo = new Float32Array(length * 2)
const sin = Math.sin,
  exp = Math.exp,
  min = Math.min
let seed = 3182
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2147483648 - 1
}
const hz = (note) => 440 * 2 ** ((note - 69) / 12)
function mix(start, span, volume, pan, space, wave, attack = 0.003, release = 0.045) {
  const pos = Math.round(start * sr)
  const left = volume * Math.cos(((pan + 1) * tau) / 8),
    right = volume * Math.sin(((pan + 1) * tau) / 8)
  for (let i = 0; i < span * sr && i + pos < length; i++) {
    const t = i / sr
    const value = wave(t) * min(1, t / attack, (span - t) / release)
    const k = (i + pos) * 2
    dry[k] += value * left
    dry[k + 1] += value * right
    echo[k] += value * left * space
    echo[k + 1] += value * right * space
  }
}
// Plucked tine with a brief bell overtone and slightly detuned pair.
function keys(beat, note, gain, decay = 1) {
  const f = hz(note) * tau
  mix(
    beat * 0.5,
    decay * 2.6,
    gain,
    (note - 65) * 0.021,
    0.41,
    (t) => {
      const p = f * t
      const strike = sin(2.004 * p) * exp(-t * 11) * 0.93
      const body =
        0.57 * sin(p + strike) + 0.36 * sin(p * 1.0012 + strike + 0.17) + 0.15 * sin(3 * p) * exp(-t * 6)
      return body * exp((-t * 2.6) / decay)
    },
    0.005,
    0.19,
  )
}
function bass(beat, note, duration) {
  const f = hz(note) * tau
  mix(
    beat * 0.5,
    duration * 0.5,
    0.19,
    0,
    0.042,
    (t) => {
      const p = f * t + 0.44 * (1 - exp(-36 * t))
      return (
        Math.tanh(1.56 * (sin(p) + 0.27 * sin(2 * p) + 0.13 * sin(3 * p) * exp(-t * 6))) * exp(-0.87 * t)
      )
    },
    0.009,
    0.085,
  )
}
function kick(beat, gain = 0.27) {
  mix(
    beat * 0.5,
    0.428,
    gain,
    0,
    0.04,
    (t) => {
      const p = tau * (55 * t + 2.22 * (1 - exp(-t * 30)) + 0.139 * (1 - exp(-t * 270)))
      return Math.tanh(1.6 * sin(p) * exp(-t * 11)) + 0.108 * noise() * exp(-t * 173)
    },
    0.001,
    0.06,
  )
}
function clap(beat, gain = 0.099) {
  let prior = 0
  mix(
    beat * 0.5 + 0.01,
    0.274,
    gain,
    0.08,
    0.44,
    (t) => {
      const n = noise()
      const a = n - 0.46 * prior
      prior = n
      const roll = t < 0.024 ? exp(-(t % 0.008) * 210) : exp(-(t - 0.024) * 22)
      return 1.19 * a * roll + 0.48 * sin(194 * tau * t) * exp(-43 * t)
    },
    0.001,
    0.038,
  )
}
function hat(beat, gain = 0.029, open = false) {
  let prior = 0
  mix(
    beat * 0.5,
    open ? 0.23 : 0.104,
    gain,
    0.39 * noise(),
    0.2,
    (t) => {
      const n = noise(),
        metal = n - prior + 0.22 * sin(6761 * tau * t) * sin(3134 * tau * t)
      prior = n
      return metal * exp(-t * (open ? 18 : 58))
    },
    0.001,
    0.019,
  )
}

// Harmony and counter-melody. Leave the snow and last two bars sparse.
const D = [38, 54, 57, 61, 64],
  Bm = [35, 54, 57, 59, 62],
  G = [31, 55, 59, 62, 69],
  A = [33, 55, 57, 62, 64]
const score = [
  G,
  D,
  Bm,
  G,
  A,
  [33, 55, 57, 61, 64],
  D,
  [30, 52, 54, 57, 61],
  G,
  Bm,
  A,
  [30, 54, 57, 62, 64],
  G,
  D,
  Bm,
  G,
  A,
  D,
]
for (const [bar, [root, ...chord]] of score.entries()) {
  const beat = bar * 4
  const sparse = [0, 5, 10, 12, 15, 16, 17].includes(bar)
  const onset = beat === 64 ? 1 : 0
  for (const [i, pitch] of chord.entries()) {
    keys(beat + onset + i * 0.051, pitch, 0.078, 1.33)
    if (!sparse) keys(beat + 2.51 + i * 0.014, pitch, 0.046, 0.5)
    const f = tau * hz(pitch)
    mix(
      (beat + onset) * 0.5,
      2.35,
      0.027,
      (i - 1.5) * 0.43,
      0.47,
      (t) => {
        const p = f * t + 0.24 * sin(4.1 * t + i)
        return 0.51 * sin(p * 1.003) + 0.62 * sin(p * 0.997) + 0.23 * sin(2 * p)
      },
      0.396,
      0.61,
    )
  }
  if (bar === 0) continue
  bass(beat + onset, root, sparse ? 2.39 : 1.26)
  if (bar === 17) break
  if (!sparse) {
    bass(beat + 1.49, root + 12, 0.48)
    bass(beat + 2.19, root + 7, 0.71)
    bass(beat + 3.46, root, 0.45)
  }
  if ([5, 12, 15].includes(bar)) continue
  kick(beat + onset)
  if (sparse) continue
  kick(beat + (bar % 2 === 0 ? 2.5 : 2))
  if (bar % 2 === 0) kick(beat + 1.75, 0.17)
  clap(beat + 1)
  clap(beat + 3)
  for (let i = 0; i < 8; i++)
    hat(beat + i * 0.5 + (i % 2) * 0.017, i % 2 === 0 ? 0.027 : 0.045, i === 7 && bar % 2 === 0)
  if (bar % 2 === 1) hat(beat + 3.75, 0.021)
}
const hook = [
  [0, 76],
  [0.5, 78],
  [1.25, 81],
  [2.5, 78],
  [3, 76],
  [3.5, 74],
  [4.75, 71],
  [5.25, 74],
  [6, 76],
  [7, 74],
  [7.5, 69],
  [8, 71],
  [9.25, 74],
  [9.75, 78],
  [10.5, 76],
  [11.5, 74],
  [12, 69],
  [13, 71],
  [13.5, 73],
  [14, 76],
]
for (const beat of [4, 24, 52])
  for (const [offset, key] of hook) {
    if (beat === 52 && offset >= 7.5) break
    keys(beat + offset, key, 0.107, offset % 4 === 0 ? 1.16 : 0.68)
  }
for (const [start, note] of [
  [0, 86],
  [0.55, 81],
  [1.5, 83],
  [2.02, 86],
  [3.5, 81],
  [21, 74],
  [22.24, 76],
  [23.1, 78],
  [41, 83],
  [43, 76],
  [43.5, 78],
  [44.5, 81],
  [45.5, 74],
  [46.75, 78],
  [48, 83],
  [50, 81],
  [59.5, 81],
  [60, 83],
  [61, 86],
  [62.5, 81],
  [63, 78],
  [64, 76],
  [65, 74],
  [66, 78],
  [67.5, 81],
  [68, 86],
]) {
  keys(start, note, 0.094, start >= 59 ? 1.43 : 0.9)
}

// Small diegetic accents, positioned by their corresponding shot.
const at = {}
let current = 0
for (const shot of sequence) {
  at[shot.name] = current
  current += shot.beats * 0.5
}
function air(when, duration, gain, pan, rate) {
  let low = 0,
    high = 0
  mix(when, duration, gain, pan, 0.3, (t) => {
    low += rate * (noise() - low)
    high += rate * 0.17 * (low - high)
    return (low - high) * Math.sin((t * Math.PI) / duration) ** 1.6
  })
}
function bell(when, pitch) {
  for (const [offset, f] of [
    [0, pitch],
    [0.11, pitch * 1.5],
  ]) {
    mix(
      when + offset,
      0.64,
      0.044,
      0.24,
      0.5,
      (t) => (sin(tau * t * f) + 0.46 * sin(tau * t * 2.021 * f)) * exp(-t * 6.5),
    )
  }
}
for (const [i, start] of [0.15, 0.26, 0.69, 0.88, 1.07].entries()) {
  const f = i % 2 ? 1360 : 1620
  mix(
    start,
    0.128,
    0.044,
    -0.37,
    0.53,
    (t) => sin(tau * (f * t + 3760 * t * t - 23800 * t * t * t)),
    0.024,
    0.074,
  )
}
for (const cut of [at.pond, at.flight, at.bike, at.lava, at.friends, at.evening])
  air(cut - 0.42, 0.73, 0.24, -0.19, 0.042)
bell(at.exchange + 1.78, 740)
bell(at.bike + 0.31, 1174.66)
for (const start of [at.skate, at.skate + 0.51, at.skate + 1.02, at.skate + 1.53]) {
  air(start, 0.087, 0.096, 0.13, 0.44)
  air(start + 0.063, 0.087, 0.082, 0.13, 0.44)
}
for (const offset of [0, 1, 2]) {
  air(at.lava + offset, 0.38, 0.108, -0.14, 0.17)
  kick(2 * (at.lava + offset + 0.638), 0.142)
}
// The ball drops onto the parquet before the player raises it to shoot.
mix(
  at.basketball + 0.076,
  0.21,
  0.121,
  -0.38,
  0.36,
  (t) => {
    const phase = tau * (129 * t + 0.49 * (1 - exp(-52 * t)))
    return (sin(phase) + 0.46 * sin(2 * phase) + noise() * 0.16) * exp(-24 * t)
  },
  0.001,
)
air(at.basketball + 0.85, 0.31, 0.089, -0.26, 0.145)
air(at.basketball + 2.105, 0.183, 0.135, 0.48, 0.612)
bell(at.speedrun + 1.62, 987.77)
air(at.snow, 2.31, 0.1, 0.19, 0.026)
for (const offset of [0.4, 1.45]) air(at.snow + offset, 0.247, 0.227, -0.24, 0.16)

// Cross-feed the two delay lines. Keep the tail inside the closing hold.
const samples = new Int16Array(dry.length)
for (let i = 0; i < length; i++) {
  for (const side of [0, 1]) {
    const idx = i * 2 + side
    const delay = i - (side ? 15331 : 18000)
    const tap = delay >= 0 ? echo[2 * delay + 1 - side] : 0
    echo[idx] += tap * 0.39
    const a = Math.tanh((dry[idx] + tap * 0.56) * 1.69)
    const volume = min(1, (length - i) / sr / 0.74, i / sr / 0.022)
    samples[idx] = Math.round(a * volume * 30400)
  }
}
const input = work + '/score.pcm'
writeFileSync(input, samples)
const raw = ['-f', 's16le', '-ar', String(sr), '-ac', '2', '-i', input]
const target = 'loudnorm=I=-14.5:TP=-1.5:LRA=9'
const analysis = spawnSync('ffmpeg', [...raw, '-af', target + ':print_format=json', '-f', 'null', '-'], {
  encoding: 'utf8',
})
if (analysis.status !== 0) throw analysis.error || Error(analysis.stderr)
const measured = JSON.parse(
  analysis.stderr.slice(analysis.stderr.lastIndexOf('{'), analysis.stderr.lastIndexOf('}') + 1),
)
const settings =
  target +
  ':linear=true:measured_I=' +
  measured.input_i +
  ':measured_TP=' +
  measured.input_tp +
  ':measured_LRA=' +
  measured.input_lra +
  ':measured_thresh=' +
  measured.input_thresh +
  ':offset=' +
  measured.target_offset
const final = work + '/release.mp4'
const mux = spawnSync(
  'ffmpeg',
  [
    '-y',
    '-v',
    'error',
    '-i',
    work + '/game.mp4',
    ...raw,
    '-map',
    '0:v',
    '-map',
    '1:a',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-ar',
    String(sr),
    '-b:a',
    '224k',
    '-af',
    settings,
    '-movflags',
    '+faststart',
    '-metadata',
    'title=SFU Simulator · Burnaby Mountain',
    '-metadata',
    'comment=Independent project. Map data © OpenStreetMap contributors, www.openstreetmap.org/copyright.',
    final,
  ],
  { stdio: 'inherit' },
)
if (mux.status !== 0) throw mux.error || Error('Could not mux soundtrack')
renameSync(final, 'ref/launch/media/SFU-Simulator.mp4')
