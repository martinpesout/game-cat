import { hives, river } from './country.js'
export function beeVolume(p) {
  let distance = 6
  for (const [x, z] of hives)
    distance = Math.min(distance, Math.hypot(p.x - x, p.z - z))
  const t = Math.min(1, (6 - distance) / 5)
  return 2.2 * t * t * (3 - 2 * t)
}

export function brookVolume(p) {
  const d = Math.abs(p.x - river(p.z))
  const t = Math.max(0, 1 - d / 6)
  return 0.85 * t * t * (3 - 2 * t)
}

export function foley(audio) {
  const bus = audio.createGain()
  bus.connect(audio.destination)
  const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function filtered(f) {
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain()
    source.buffer = noise
    filter.type = 'bandpass'
    filter.frequency.value = f
    filter.Q.value = 0.72
    source.connect(filter).connect(gain).connect(bus)
    gain.gain.value = 0
    source.start()
    return { source, gain: gain.gain, filter }
  }
  async function load(file) {
    try {
      const response = await fetch('assets/' + file)
      return await audio.decodeAudioData(await response.arrayBuffer())
    } catch (error) {
      console.warn('Zvuk se nepodařilo načíst', file, error)
    }
  }
  // The recordings have crossfaded seams. Keep them running across camera changes.
  function recording(file) {
    const gain = audio.createGain()
    gain.gain.value = 0
    gain.connect(bus)
    load(file).then((buffer) => {
      if (!buffer) return
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(gain)
      source.start()
    })
    let last = 0
    return (level, fade = 0.12) => {
      if (last === level) return
      last = level
      gain.gain.setTargetAtTime(level, audio.currentTime, fade)
    }
  }
  const purr = recording('purr.wav')
  const brook = recording('brook.mp3')
  const bees = recording('bees.mp3')
  let water,
    step = 0
  load('splash.mp3').then((buffer) => {
    water = buffer
  })
  function splash(jump) {
    // Separate the two light steps from the longer slosh in the same take.
    const offset = jump ? 0.47 : step++ % 2 ? 1.17 : 0
    const duration = jump ? 0.54 : 0.32
    const source = audio.createBufferSource(),
      gain = audio.createGain()
    const t = audio.currentTime
    source.buffer = water
    source.playbackRate.value = jump ? 1 : 1.14
    const end = t + duration / source.playbackRate.value
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(jump ? 1.36 : 0.69, t + 0.008)
    gain.gain.setTargetAtTime(0, end - 0.07, 0.013)
    source.connect(gain).connect(bus)
    source.start(t, offset, duration)
  }

  function effect(kind) {
    const t = audio.currentTime
    if (water && (kind === 'water' || kind === 'splash'))
      return splash(kind === 'splash')
    if (kind === 'sip') {
      const { source, gain, filter } = filtered(920 + Math.random() * 160)
      filter.Q.value = 3.4
      filter.frequency.exponentialRampToValueAtTime(2550, t + 0.056)
      gain.linearRampToValueAtTime(0.09, t + 0.022)
      gain.exponentialRampToValueAtTime(0.0001, t + 0.094)
      source.stop(t + 0.1)
      return
    }
    if (kind === 'cup' || kind === 'bell') {
      const bell = kind === 'bell'
      const parts = bell
        ? [0.5, 1, 1.19, 1.5, 2.01, 2.68, 3.98]
        : [1, 1.47, 2.38]
      for (const delay of bell ? [0, 0.49] : [0, 0.13, 0.26]) {
        parts.forEach((f, i) => {
          const now = t + delay,
            o = audio.createOscillator(),
            g = audio.createGain(),
            length = (bell ? 4.6 : 0.53) / (1 + 0.23 * i)
          o.frequency.value = f * (bell ? 481 : 1520)
          g.gain.setValueAtTime(0, now)
          g.gain.linearRampToValueAtTime(
            ((bell ? 0.1 : 0.055) * Math.exp(-delay * (bell ? 1.5 : 9))) /
              (1 + i * 0.36),
            now + 0.004
          )
          g.gain.exponentialRampToValueAtTime(0.00001, now + length)
          o.connect(g).connect(bus)
          o.start(now)
          o.stop(now + length)
        })
      }
    } else {
      const jump = kind === 'splash'
      const wet = jump || kind === 'water'
      const { source, gain, filter } = filtered(wet ? 2400 : 440)
      gain.linearRampToValueAtTime(jump ? 0.26 : wet ? 0.14 : 0.064, t + 0.023)
      gain.exponentialRampToValueAtTime(0.0001, t + (jump ? 0.55 : 0.32))
      filter.frequency.exponentialRampToValueAtTime(wet ? 530 : 230, t + 0.24)
      source.stop(t + (jump ? 0.59 : 0.36))
    }
  }
  function update(p, purring) {
    brook(brookVolume(p))
    bees(beeVolume(p))
    purr(purring ? 0.72 : 0, purring ? 0.24 : 0.105)
  }
  return {
    effect,
    update,
    enable(on) {
      if (!on) {
        purr(0)
        bees(0)
        brook(0)
      }
      bus.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, 0.015)
    },
  }
}
