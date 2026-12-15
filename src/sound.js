import { conditions } from './weather.js'
// All effects are synthesized locally. No audio is started before a user gesture.
export function sound(settings) {
  let ac,
    master,
    wind,
    air,
    hum,
    drops,
    fountain,
    noise,
    nextBird = 0,
    nextNote = 0,
    bar = 0,
    inside = false
  const r = (a, b) => a + (b - a) * Math.random()
  function start() {
    if (!settings.sound) return
    if (!ac) {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return
      ac = new Audio()
      master = ac.createGain()
      master.gain.value = 0
      master.connect(ac.destination)
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 5), ac.sampleRate)
      const data = noise.getChannelData(0)
      for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
      const src = ac.createBufferSource()
      src.buffer = noise
      src.loop = true
      src.start()
      const layer = (freq, kind = 'lowpass') => {
        const filter = ac.createBiquadFilter()
        filter.type = kind
        filter.frequency.value = freq
        const gain = ac.createGain()
        gain.gain.value = 0
        src.connect(filter)
        filter.connect(gain)
        gain.connect(master)
        return gain
      }
      wind = layer(385)
      air = layer(2100, 'bandpass')
      hum = layer(120)
      drops = layer(5500, 'bandpass')
      fountain = layer(2196, 'bandpass')
      nextBird = ac.currentTime + r(0.6, 2.6)
      nextNote = ac.currentTime + 0.3
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {})
    volume()
  }
  function volume() {
    if (ac)
      master.gain.setTargetAtTime(
        settings.sound && !document.hidden ? settings.volume * 0.64 : 0,
        ac.currentTime,
        0.115,
      )
  }
  function mode(on) {
    settings.sound = on
    if (on) start()
    volume()
  }
  document.addEventListener('visibilitychange', volume)
  const audible = () => ac && settings.sound && !document.hidden && ac.state === 'running'
  function tone(freq, end, time, length, vol, type = 'sine', pan = 0, rise = 0.018) {
    const oscillator = ac.createOscillator(),
      amp = ac.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(freq, time)
    oscillator.frequency.exponentialRampToValueAtTime(end, time + length)
    amp.gain.setValueAtTime(0.00002, time)
    amp.gain.exponentialRampToValueAtTime(vol, time + rise)
    amp.gain.exponentialRampToValueAtTime(0.00001, time + length)
    oscillator.connect(amp)
    if (ac.createStereoPanner) {
      const output = ac.createStereoPanner()
      output.pan.value = pan
      amp.connect(output)
      output.connect(master)
    } else amp.connect(master)
    oscillator.start(time)
    oscillator.stop(time + length + 0.016)
  }
  function rustle(time, length, amp, hz) {
    const n = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      gain = ac.createGain()
    n.buffer = noise
    f.type = 'lowpass'
    f.frequency.value = hz
    gain.gain.setValueAtTime(amp, time)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length)
    n.connect(f)
    f.connect(gain)
    gain.connect(master)
    n.start(time, r(0, 4), length)
  }
  function step(kind, run = 0) {
    if (!audible()) return
    const time = ac.currentTime,
      land = kind === 'land',
      grass = kind === 'grass'
    const v = (land ? 0.27 : 0.125) + run * 0.045
    tone(r(87, 126), 45, time, 0.123, v, 'sine', r(-0.21, 0.21), 0.007)
    rustle(time, 0.19, v * 1.12, grass ? 2280 : kind === 'inside' ? 870 : 1330)
    rustle(time + 0.039, 0.123, v * 0.48, grass ? 2600 : 1270)
  }
  function tap(big = false) {
    if (!audible()) return
    let t = ac.currentTime
    tone(big ? 440 : 640, big ? 440 : 524, t, 0.133, 0.054)
    if (big) tone(659.25, 659.25, t + 0.081, 0.423, 0.06)
  }
  function update(interior, day, distance = Infinity) {
    if (!audible()) return
    const t = ac.currentTime
    inside = interior
    const rain = conditions.value.y
    const water = Math.max(0, 1 - distance / 22) ** 2
    fountain.gain.setTargetAtTime(
      water * (0.147 + 0.013 * Math.sin(t * 3.64) + 0.009 * Math.sin(t * 2.41)),
      t,
      0.16,
    )
    drops.gain.setTargetAtTime(rain * (inside ? 0.011 : 0.062 + 0.006 * Math.sin(1.21 * t)), t, 0.271)
    wind.gain.setTargetAtTime(inside ? 0.014 : 0.061 + 0.031 * Math.sin(t * 0.53), t, 0.45)
    air.gain.setTargetAtTime(inside ? 0.0027 : 0.009 + 0.0038 * Math.sin(t * 0.27), t, 0.43)
    hum.gain.setTargetAtTime(inside ? 0.081 : 0.039, t, 0.67)
    if (!inside && t > nextBird && rain < 0.25 && conditions.value.z < 0.24) {
      const pan = r(-0.9, 0.9)
      if (day < 3.46) {
        const base = r(1720, 2960)
        for (let i = 0; i < r(2, 4); i++) {
          const at = t + i * 0.181,
            n = base * r(0.82, 1.13)
          tone(n, n * 1.47, at, 0.102, 0.024, 'sine', pan)
          tone(n * 1.47, n * 1.18, at + 0.062, 0.14, 0.019, 'sine', pan)
        }
      } else for (let i = 0; i < 6; i++) tone(4310, 4060, t + i * 0.109, 0.087, 0.008, 'sine', pan)
      nextBird = t + r(4.4, 12.1)
    }
    if (settings.music && t > nextNote) {
      const chords = [
        [50, 57, 61, 64, 69],
        [47, 54, 59, 62, 66],
        [43, 50, 54, 57, 62],
        [45, 52, 57, 59, 64],
      ]
      const chord = chords[Math.floor(bar / 2) % 4]
      for (let i = 0; i < (bar % 2 === 0 ? 3 : 2); i++) {
        let note = chord[i + (bar % 2) * 2],
          freq = 440 * 2 ** ((note - 69) / 12),
          at = t + 0.27 * i
        tone(freq, freq * 0.999, at, 4.61, 0.032, 'sine', -0.27 + i * 0.23, 0.16)
        tone(freq * 2.003, freq * 2, at, 2.11, 0.012, 'sine', 0.28, 0.036)
      }
      nextNote = t + 2.61
      bar++
    }
  }
  return { start, volume, mode, step, tap, update }
}
