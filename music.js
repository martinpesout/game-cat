export function soundtrack(player) {
  const sources = [player.src, 'assets/chase-2.mp3']
  let track = 0,
    active = false
  player.volume = 0.24
  function play() {
    active = true
    player.play().catch((error) => {
      if (error.name !== 'AbortError')
        console.warn('Hudba se nespustila', error)
    })
  }
  player.onended = () => {
    track = (track + 1) % sources.length
    player.src = sources[track]
    if (active) play()
  }
  return {
    play,
    pause() {
      active = false
      player.pause()
    },
    restart() {
      track = 0
      player.src = sources[track]
    },
  }
}

// Two calls in the supplied clip, with a quiet gap between them.
export function kittenVoice(context) {
  const calls = [
    { offset: 0.025, duration: 0.53, gain: 3.6 },
    { offset: 1.31, duration: 0.67, gain: 6.1 },
  ]
  return animalCalls(context, 'assets/meow.mp3', calls)
}

export function mouseVoice(context) {
  return animalCalls(context, 'assets/squeak.mp3', [
    { offset: 0, duration: 0.72, gain: 1.15 },
  ])
}

function animalCalls(context, url, calls) {
  const clip = fetch(url)
    .then((response) => response.arrayBuffer())
    .then((data) => context.decodeAudioData(data))
    .catch((error) => console.warn('Zvuk se nepodařilo načíst', url, error))
  let next = 0,
    current = null
  return {
    async play(onStart) {
      if (current) return
      const source = context.createBufferSource()
      current = source
      const buffer = await clip
      if (current !== source) return
      if (!buffer) {
        current = null
        return
      }
      const { offset, duration, gain } = calls[next]
      next = (next + 1) % calls.length
      const volume = context.createGain()
      const now = context.currentTime
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime(gain, now + 0.015)
      volume.gain.setValueAtTime(gain, now + duration - 0.04)
      volume.gain.linearRampToValueAtTime(0, now + duration)
      source.buffer = buffer
      source.connect(volume).connect(context.destination)
      source.onended = () => {
        if (current === source) current = null
      }
      source.start(now, offset, duration)
      onStart?.(now, duration)
    },
    stop() {
      if (current?.buffer) current.stop()
      current = null
    },
  }
}

// Let the garden sound carry through the open door.
export function gardenSounds(context) {
  const birds = new Audio('assets/birds.mp3')
  birds.loop = true
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  const volume = context.createGain()
  volume.gain.value = 0
  context
    .createMediaElementSource(birds)
    .connect(filter)
    .connect(volume)
    .connect(context.destination)
  let last
  function move(z) {
    const inside = Math.min(1, Math.max(0, (-z - 15.6) / 2.4))
    if (last === inside) return
    last = inside
    const now = context.currentTime
    filter.frequency.setTargetAtTime(16500 - 13700 * inside, now, 0.15)
    volume.gain.setTargetAtTime(1.75 - 1.15 * inside, now, 0.18)
  }
  return {
    move,
    play(z) {
      move(z)
      birds.play().catch((error) => {
        if (error.name !== 'AbortError')
          console.warn('Ptáky se nepodařilo přehrát', error)
      })
    },
    pause() {
      birds.pause()
    },
  }
}
