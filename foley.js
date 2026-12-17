import { river } from './country.js'
export function foley(audio) {
  const bus = audio.createGain()
  bus.connect(audio.destination)
  const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function filtered(f, loop = false) {
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain()
    source.buffer = noise
    source.loop = loop
    filter.type = 'bandpass'
    filter.frequency.value = f
    filter.Q.value = 0.72
    source.connect(filter).connect(gain).connect(bus)
    gain.gain.value = 0
    source.start()
    return { source, gain: gain.gain, filter }
  }
  const brook = filtered(760, true)
  const purr = audio.createGain()
  purr.gain.value = 0
  purr.connect(bus)
  let playing = false
  // The recording has a crossfaded seam. Keep one loop and fade it in
  // across both camera views so sitting down never restarts a breath.
  fetch('assets/purr.wav')
    .then((response) => response.arrayBuffer())
    .then((data) => audio.decodeAudioData(data))
    .then((buffer) => {
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(purr)
      source.start()
    })
    .catch((error) => console.warn('Předení se nepodařilo načíst', error))
  function setPurring(on) {
    if (playing === on) return
    playing = on
    purr.gain.setTargetAtTime(on ? 0.72 : 0, audio.currentTime, on ? 0.24 : 0.105)
  }

  function effect(kind) {
    const t = audio.currentTime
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
      const wet = kind === 'water'
      const { source, gain, filter } = filtered(wet ? 2400 : 440)
      gain.linearRampToValueAtTime(wet ? 0.14 : 0.064, t + 0.023)
      gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
      filter.frequency.exponentialRampToValueAtTime(wet ? 530 : 230, t + 0.24)
      source.stop(t + 0.36)
    }
  }
  function update(p, purring) {
    const d = Math.abs(p.x - river(p.z))
    brook.gain.setTargetAtTime(
      Math.max(0, 1 - d / 6) * 0.093,
      audio.currentTime,
      0.12
    )
    setPurring(purring)
  }
  return {
    effect,
    update,
    enable(on) {
      if (!on) setPurring(false)
      bus.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, 0.015)
    },
  }
}
