import {underRoof} from './hay-shelter.js'
import { fireVolume, pit, pitDistance } from './pit.js?stone'
import { rainAt, clearingAt } from './weather.js'

// Prefer the quieter pair. On a wet day, return to A if B just ended.
export function nextSong(previous, time, random = Math.random) {
  const sunny = rainAt(time) === 0 && clearingAt(time) > 0.3
  if (sunny && random() < 0.23) {
    if (previous >= 2) return previous === 2 ? 3 : 2
    return random() < 0.5 ? 2 : 3
  }
  if (previous === 0) return 1
  if (previous === 1) return 0
  return sunny ? 0 : 1
}

export function soundtrack(player, loft, mill, random = Math.random) {
  const sources = [player.src, 'assets/morning-mist.mp3', 'assets/chase.mp3', 'assets/chase-2.mp3']
  const levels = [0.2, 0.185, 0.135, 0.125]
  let silence = 0, lastTick = null, envelope = 0
  let track = 0,
    active = false
  let mix = 0, level = 1
  let millMix = 0, millFade = null
  let journalGain = 1, fade = null
  function volume() {
    const gain = level * journalGain
    player.volume = levels[track] * envelope * (1 - mix) * (1 - millMix) * gain
    loft.volume = 0.29 * mix * (1 - millMix) * gain
    mill.volume = 0.27 * millMix * gain
  }
  volume()
  function start(track) {
    track.play().catch((error) => {
      if (error.name !== 'AbortError')
        console.warn('Hudba se nespustila', error)
    })
  }
  function play() {
    active = true
    if (millMix > 0 || millFade?.to === 1) start(mill)
    if (millMix < 1 || millFade?.to === 0) {
      if (mix < 1 && !silence) start(player)
      if (mix > 0) start(loft)
    }
  }
  player.onended = () => {
    silence = 20000 + random() * 30000
    lastTick = null
    envelope = 0
    volume()
  }
  function outdoor(now, time) {
    if (!active || mix === 1 || millMix === 1 || (silence && millFade)) {
      lastTick = null
      return
    }
    if (silence) {
      if (lastTick !== null) silence = Math.max(0, silence - Math.max(0, now - lastTick))
      lastTick = now
      if (silence) return
      track = nextSong(track, time, random)
      player.src = sources[track]
      start(player)
      return
    }
    // Follow the recording clock so pauses and buffering also stop the fades.
    const t = player.currentTime
    const left = Number.isFinite(player.duration) ? player.duration - t : Infinity
    const u = Math.max(0, Math.min(1, t / 4, left / 5))
    const next = u * u * (3 - 2 * u)
    if (next !== envelope) {
      envelope = next
      volume()
    }
  }
  return {
    play,
    inMill(inside, now = performance.now()) {
      const to = inside ? 1 : 0
      if ((millFade?.to ?? millMix) === to) return
      millFade = { start: now, from: millMix, to }
      if (active) play()
    },
    journal(open, now = performance.now()) {
      fade = { start: now, from: journalGain, to: open ? 0.75 : 1 }
    },
    update(now, time = 0) {
      outdoor(now, time)
      if (!fade && !millFade) return
      if (millFade) {
        const t = Math.max(0, Math.min(1, (now - millFade.start) / 1400))
        millMix = millFade.from + (millFade.to - millFade.from) * t * t * (3 - 2 * t)
        if (t === 1) {
          millFade = null
          if (millMix === 1) {
            player.pause()
            loft.pause()
          } else mill.pause()
        }
      }
      if (fade) {
        const t = Math.max(0, Math.min(1, (now - fade.start) / 450))
        journalGain = fade.from + (fade.to - fade.from) * t * t * (3 - 2 * t)
        if (t === 1) fade = null
      }
      volume()
    },
    duck(speaking) {
      level = speaking ? 0.28 : 1
      volume()
    },
    blend(value) {
      if (value === mix) return
      if (active && mix === 0) start(loft)
      if (active && mix === 1 && !silence) start(player)
      mix = value
      volume()
      if (mix === 1) player.pause()
      if (mix === 0) loft.pause()
    },
    pause() {
      active = false
      lastTick = null
      player.pause()
      loft.pause()
      mill.pause()
    },
    restart(inside = false) {
      millFade = null
      millMix = inside ? 1 : 0
      silence = envelope = 0
      lastTick = null
      if (mill.currentTime) mill.currentTime = 0
      volume()
      loft.currentTime = 0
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
  return sampleSequence(context, 'assets/meow.mp3', calls)
}

export function mouseVoice(context) {
  return sampleSequence(context, 'assets/squeak.mp3', [
    { offset: 0, duration: 0.72, gain: 1.15 },
  ])
}

// Separate the two creaks in the recording and balance the louder second one.
export function floorboards(context) {
  const creak = sampleSequence(context, 'assets/creak.mp3', [
    { offset: 0.235, duration: 1.055, gain: 0.88 },
    { offset: 1.315, duration: 1.1, gain: 0.43 },
  ])
  let remaining = 0.55
  return {
    squeeze() {
      creak.stop()
      creak.play(null, 1.45)
    },
    walk(distance) {
      remaining -= distance
      if (remaining > 0) return
      remaining = 2.5 + Math.random() * 1.35
      creak.play()
    },
    stop() {
      remaining = 0.55
      creak.stop()
    },
  }
}

function sampleSequence(context, url, calls) {
  const clip = fetch(url)
    .then((response) => response.arrayBuffer())
    .then((data) => context.decodeAudioData(data))
    .catch((error) => console.warn('Zvuk se nepodařilo načíst', url, error))
  let next = 0,
    current = null
  return {
    async play(onStart, level = 1) {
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
      volume.gain.linearRampToValueAtTime(gain * level, now + 0.015)
      volume.gain.setValueAtTime(gain * level, now + duration - 0.04)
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
  const background = context.createGain()
  background.connect(context.destination)
  const rain = new Audio('assets/light-rain.mp3')
  rain.loop = true
  const patter = context.createGain()
  patter.gain.value = 0
  const roof = context.createBiquadFilter()
  roof.type = 'lowpass'
  context.createMediaElementSource(rain).connect(roof).connect(patter).connect(background)
  let rainLevel = 0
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
    .connect(background)
  const crackle = new Audio('assets/fire.mp3')
  crackle.loop = true
  const fire = context.createGain()
  const pan = context.createStereoPanner()
  fire.gain.value = 0
  context
    .createMediaElementSource(crackle)
    .connect(fire)
    .connect(pan)
    .connect(background)
  let last,
    previousLevel = 0,
    previousPan = 0
  function move(z, position, yaw, time = 0) {
    const distance = position ? pitDistance(position.x, position.z) : Infinity
    const level = fireVolume(distance)
    if (level !== previousLevel) {
      fire.gain.setTargetAtTime(level, context.currentTime, 0.09)
      previousLevel = level
    }
    if (level > 0) {
      const right =
        (pit.x - position.x) * Math.cos(yaw) -
        (pit.z - position.z) * Math.sin(yaw)
      const balance = (0.72 * right) / Math.max(0.5, distance)
      if (Math.abs(balance - previousPan) > 0.001) {
        pan.pan.setTargetAtTime(balance, context.currentTime, 0.06)
        previousPan = balance
      }
    }
    const inside = Math.min(1, Math.max(0, (-z - 15.6) / 2.4))
    const wet = rainAt(time) * (0.34 - 0.26 * inside - (position && underRoof(position.x,position.z) ? .17 : 0))
    if (Math.abs(wet - rainLevel) > 0.002 || (!wet && rainLevel)) {
      patter.gain.setTargetAtTime(wet, context.currentTime, 0.35)
      rainLevel = wet
    }
    if (last === inside) return
    last = inside
    const now = context.currentTime
    roof.frequency.setTargetAtTime(15500 - 13800 * inside, now, 0.22)
    filter.frequency.setTargetAtTime(16500 - 13700 * inside, now, 0.15)
    volume.gain.setTargetAtTime(1.5 - 0.9 * inside, now, 0.18)
  }
  return {
    move,
    listen() {
      const now = context.currentTime
      background.gain.cancelScheduledValues(now)
      background.gain.setTargetAtTime(0.28, now, 0.12)
      background.gain.setTargetAtTime(1, now + 2.4, 0.6)
    },
    play(z, position, yaw, time) {
      move(z, position, yaw, time)
      rain.play().catch((error) => {
        if (error.name !== 'AbortError')
          console.warn('Déšť se nepodařilo přehrát', error)
      })
      crackle.play().catch((error) => {
        if (error.name !== 'AbortError')
          console.warn('Oheň se nepodařilo přehrát', error)
      })
      birds.play().catch((error) => {
        if (error.name !== 'AbortError')
          console.warn('Ptáky se nepodařilo přehrát', error)
      })
    },
    pause() {
      rain.pause()
      birds.pause()
      crackle.pause()
    },
  }
}
