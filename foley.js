import { underRoof } from './hay-shelter.js'
import { hives, river, spruce } from './country.js'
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

export function henVolume(distance) {
  const u = Math.max(0, Math.min(1, (7 - distance) / 5.5))
  return u * u * (3 - 2 * u)
}

export function windVolume(p) {
  if (p.x < 38) return 0
  const tree = Math.max(0, 1 - Math.hypot(p.x - spruce.x, p.z - spruce.z) / 7)
  const forest = Math.min(1, Math.max(0, (p.x - 47) / 12))
  return Math.max(0.52 * tree ** 2, forest * forest * (3 - 2 * forest)) *
    (underRoof(p.x, p.z) ? 0.38 : 0.86)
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
  const wind = recording('spruce-wind.mp3')
  let hooves, breath, nextSnort = 0, hoof = 0
  load('hoofsteps.mp3').then(buffer => { hooves = buffer })
  load('horse-snort.mp3').then(buffer => { breath = buffer })
  const strikes = [3.55, 4.04, 5.15, 5.65, 6.25, 2.85, 6.89, 2.27]
  function horseSound(kind, distance) {
    if (!enabled || distance >= 8) return
    const level = Math.min(1, (8 - distance) / 6) ** 2
    if (kind === 'hoof') {
      if (hooves) sample(hooves, strikes[hoof++ % strikes.length], 0.29, 0.94 + Math.random() * 0.08, level * 0.85)
    } else if (breath && audio.currentTime >= nextSnort) {
      // End before the incidental steps in the second half of the take.
      sample(breath, 0.04, 1.29, 0.97 + Math.random() * 0.06, level * 0.53)
      nextSnort = audio.currentTime + 12
    }
  }
  // Individual croaks separated by the silences in the supplied take.
  const croaks = [[.25,.36],[.83,.41],[1.89,.42],[2.43,.41],[2.88,.42],[3.48,.46]]
  let frogClip, nextCroak = 0, croak = 0
  let frogPan
  load('frog-croak.mp3').then(buffer => { frogClip = buffer })
  function frogCall(frog, player, yaw) {
    const dx = frog.x - player.x, dz = frog.z - player.z
    const distance = Math.hypot(dx, dz)
    if (!enabled || !frogClip || distance >= 7 || audio.currentTime < nextCroak) return 0
    const [offset, duration] = croaks[croak++ % croaks.length]
    const rate = .96 + Math.random() * .08
    if (!frogPan) {
      frogPan = audio.createStereoPanner()
      frogPan.connect(bus)
    }
    frogPan.pan.value = .80 * (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, distance)
    const level = Math.min(1, (7 - distance) / 5.5) ** 2 * .33
    sample(frogClip, offset, duration, rate, level, frogPan)
    nextCroak = audio.currentTime + 8 + Math.random() * 6
    return duration / rate
  }
  // Isolated contacts from the supplied take, in seconds.
  const contacts = [2.01, 4.86, 3.16, 5.37, 4.27, 6.96, 6.47, 9.67]
  let footsteps, contact = 0
  load('pawsteps.mp3').then((buffer) => {
    footsteps = buffer
  })
  function pawstep(speed, sneak, indoors) {
    if (!footsteps || speed < 0.08) return
    const offset = contacts[contact++ % contacts.length]
    const run = Math.min(1, Math.max(0, (speed - 1.17) / 0.95))
    const level = (sneak ? 0.48 : 2.45 + 0.7 * run) * (indoors ? 0.55 : 1)
    sample(footsteps, offset, 0.255, 1 + 0.28 * run, level)
  }
  // Short, quiet phrases for foraging and two louder calls for a sudden dash.
  const clucks = [[13.38, 0.79], [14.44, 1.29], [16.93, 1.14], [1.04, 0.97]]
  const alarms = [[7.35, 1.47], [11.53, 1.35]]
  const henGain = audio.createGain()
  henGain.gain.value = 0
  henGain.connect(bus)
  let chickClip, squirrelClip, nextPeep = 0, nextChitter = 0
  load('chick.mp3').then(buffer => { chickClip = buffer })
  load('squirrel.mp3').then(buffer => { squirrelClip = buffer })
  // Short phrases separated at the quiet gaps in the recording.
  const calls = [[0, 0.45], [0.435, 0.68], [1.09, 0.54], [1.6, 0.4]]
  function peep(distance, settled = false) {
    if (!enabled || !chickClip || distance >= 10 || audio.currentTime < nextPeep) return
    const [offset, duration] = calls[Math.floor(Math.random() * calls.length)]
    const gain = (settled ? 0.054 : 0.115) * (1 - distance / 10) / (1 + distance * 0.23)
    sample(chickClip, offset, duration, 0.97 + Math.random() * 0.06, gain)
    nextPeep = audio.currentTime + 0.8
  }
  function chitter(distance, reaction) {
    if (!enabled || !squirrelClip || distance >= 7 || audio.currentTime < nextChitter) return
    const rate = reaction === 'hop' ? 1.07 : 0.96 + Math.random() * 0.07
    sample(squirrelClip, 0, squirrelClip.duration, rate, 0.18 * henVolume(distance))
    nextChitter = audio.currentTime + 0.65
  }

  let henClip, enabled = false, nearby = false, cluck = 0, alarm = 0
  let nextCall = 0, nextAlarm = 0, level = 0
  load('hen.mp3').then(buffer => { henClip = buffer })
  function hen(distance, rushing) {
    if (!enabled || !henClip) return
    const now = audio.currentTime
    const volume = henVolume(distance)
    if (level !== volume) {
      level = volume
      henGain.gain.setTargetAtTime(level, now, 0.08)
    }
    const startled = rushing && !nearby && now >= nextAlarm
    if (rushing) nearby = true
    else if (distance > 2.4) nearby = false
    if (!volume || (!startled && now < nextCall)) return
    const [offset, duration] = startled
      ? alarms[alarm++ % alarms.length]
      : clucks[cluck++ % clucks.length]
    sample(henClip, offset, duration, 1, startled ? 0.74 : 2.1, henGain)
    nextCall = now + duration + 2.4 + Math.random() * 3.2
    if (startled) nextAlarm = now + 6
  }
  let water,
    step = 0
  load('splash.mp3').then((buffer) => {
    water = buffer
  })
  function splash(jump) {
    // Separate the two light steps from the longer slosh in the same take.
    const offset = jump ? 0.47 : step++ % 2 ? 1.17 : 0
    sample(water, offset, jump ? 0.54 : 0.32, jump ? 1 : 1.14, jump ? 1.36 : 0.69)
  }
  function sample(buffer, offset, duration, rate, level, output = bus) {
    const source = audio.createBufferSource(),
      gain = audio.createGain()
    const t = audio.currentTime
    source.buffer = buffer
    source.playbackRate.value = rate
    const end = t + duration / source.playbackRate.value
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + 0.008)
    gain.gain.setTargetAtTime(0, end - 0.07, 0.013)
    source.connect(gain).connect(output)
    source.start(t, offset, duration)
    return gain.gain
  }

  let winClip, bridgeClip, loadingMill, taps, mesh, drive
  let grainShift, grainPour, grainGain, hazelnut
  function prepareMill() {
    loadingMill ??= Promise.all([
      load('puzzle-win.mp3').then(buffer => { winClip = buffer }),
      load('hazelnut.mp3').then(buffer => { hazelnut = buffer }),
      load('grain-shift.mp3').then(buffer => { grainShift = buffer }),
      load('grain-pour.mp3').then(buffer => { grainPour = buffer }),
      load('gear-taps.mp3').then(buffer => { taps = buffer }),
      load('gear-mesh.mp3').then(buffer => { mesh = buffer }),
      load('gear-drive.mp3').then(buffer => { drive = buffer }),
      load('mill-bridge.mp3').then(buffer => { bridgeClip = buffer }),
    ])
    return loadingMill
  }
  function playCue(clip, level) {
    if (!enabled || !clip) return false
    sample(clip, 0, clip.duration, 1, level)
    return true
  }
  // The larger wheels land lower. Only teeth connected to the axle rattle.
  function gearContact(teeth, engaged) {
    if (!enabled || !taps) return false
    const rate = 1.08 - (teeth - 12) * 0.02
    sample(taps, engaged ? 0.07 : 0.67, 0.25, rate, 0.82)
    if (engaged && mesh) sample(mesh, 0, 0.62, rate, 0.25)
    return true
  }
  function gearNote(index) {
    if (!enabled) return
    const hz = [262, 330, 392, 349, 392, 523][index]
    const now = audio.currentTime
    if (taps) sample(taps, .07, .19, hz / 350, .32)
    for (const harmonic of [1, 2, 3.94]) {
      const o = audio.createOscillator(), gain = audio.createGain()
      o.frequency.value = hz * harmonic
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(.085 / harmonic, now + .006)
      gain.gain.exponentialRampToValueAtTime(.0001, now + .68 / harmonic)
      o.connect(gain).connect(bus)
      o.start(now)
      o.stop(now + .7)
    }
  }
  let driveGain
  function runDrive() {
    if (enabled && drive) driveGain = sample(drive, 0, drive.duration, .86, .23)
  }
  function stopDrive() {
    if (!driveGain) return
    const now = audio.currentTime
    driveGain.cancelScheduledValues(now)
    driveGain.setTargetAtTime(0, now, .045)
    driveGain = null
  }
  function stopGrain() {
    if (!grainGain) return
    const now = audio.currentTime
    grainGain.cancelScheduledValues(now)
    grainGain.setTargetAtTime(0, now, 0.012)
    grainGain = null
  }
  function pourGrain(chute, solved) {
    stopGrain()
    const clip = solved ? grainPour : grainShift
    if (!enabled || !clip) return false
    // Let the full pour settle before the success cue.
    grainGain = solved
      ? sample(clip, 0.28, 4.65, 1, 3.2)
      : sample(clip, [0.72, 1.71, 2.18, 2.85][chute], 0.53, 1.04 - chute * 0.05, 2.8)
    return true
  }
  function lowerBridge() {
    // The drive layer winds down just as the bridge hits its stops.
    playCue(drive, 0.17)
    return playCue(bridgeClip, 0.21)
  }
  function effect(kind) {
    const t = audio.currentTime
    if (water && (kind === 'water' || kind === 'splash'))
      return splash(kind === 'splash')
    if (kind === 'flyCatch') {
      const { source, gain, filter } = filtered(1300)
      filter.frequency.exponentialRampToValueAtTime(360, t + .056)
      gain.linearRampToValueAtTime(.14, t + .009)
      gain.exponentialRampToValueAtTime(.0001, t + .09)
      source.stop(t + .10)
      return
    }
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
    wind(windVolume(p), 0.65)
    brook(brookVolume(p))
    bees(beeVolume(p))
    purr(purring ? 0.72 : 0, purring ? 0.24 : 0.105)
  }
  return {
    effect,
    prepareMill,
    puzzleWin: () => playCue(winClip, 0.48),
    gearContact,
    gearNote,
    runDrive,
    stopDrive,
    horseSound,
    frogCall,
    leaveGarden() {
      wind(0)
      brook(0)
      bees(0)
      purr(0)
    },
    fullStream() {
      if (enabled) brook(1.32, .62)
    },
    nutTap() {
      if (enabled && taps) sample(taps, .07, .14, 1.24, .33)
    },
    crunch: () => playCue(hazelnut, 0.38),
    pourGrain,
    stopGrain,
    lowerBridge,
    pawstep,
    hen,
    peep,
    chitter,
    update,
    enable(on) {
      enabled = on
      if (!on) {
        stopDrive()
        stopGrain()
        purr(0)
        wind(0)
        bees(0)
        brook(0)
      }
      bus.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, 0.015)
    },
  }
}
