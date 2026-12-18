import * as T from 'three'
import { chimes } from './country.js'
import { random } from './world.js'

// C major pentatonic. Only the order matters, never the child's timing.
export const tunes = [[1, 3], [3, 2, 1], [1, 1, 3, 5], [5, 4, 3, 2, 1], [1, 3, 5, 5, 3, 1]]
export const rack = new T.Vector3(chimes.x, chimes.y, chimes.z)
export function byBells(p) {
  return p.x < rack.x && Math.abs(p.z - rack.z) < 0.86 &&
    p.distanceTo(rack) < 1.4
}

// Allow repeated notes, but keep at least three distinct pitches and avoid
// giving the same challenge twice in a row, even across visits.
let previous = ''
function challenge() {
  const notes = []
  for (let i = 0; i < 5; i++) {
    const choices = [1, 2, 3, 4, 5].filter(n => {
      if (n === notes[i - 1] && n === notes[i - 2]) return false
      if (new Set([...notes, n]).size + 4 - i < 3) return false
      return i < 4 || notes.join('') + n !== previous
    })
    notes.push(choices[Math.floor(Math.random() * choices.length)])
  }
  previous = notes.join('')
  return notes
}

export function lesson(start, ring, earned, reward = () => {}) {
  const returning = start >= tunes.length
  let round = Math.min(start, tunes.length)
  let melody = tunes[round] ?? challenge()
  let phase, step, wait
  function listen() {
    phase = 'listen'
    step = 0
    wait = 0.52
  }
  listen()
  return {
    get round() { return round },
    get phase() { return phase },
    get step() { return step },
    get length() { return melody.length },
    get returning() { return returning },
    get bonus() { return round === tunes.length },
    replay() {
      if (phase === 'won' || phase === 'complete') return
      if (phase === 'free') {
        if (!returning) return
        melody = challenge()
      }
      listen()
    },
    free() {
      if (round !== tunes.length) return
      phase = 'free'
      step = 0
    },
    restart() {
      if (phase !== 'free') return
      round = 0
      melody = tunes[0]
      listen()
    },
    update(dt) {
      if (phase === 'play' || phase === 'free') return
      wait -= dt
      if (wait > 0) return
      if (phase === 'retry') {
        listen()
      } else if (phase === 'won' || phase === 'complete') {
        if (round < tunes.length) round++
        if (round === tunes.length) return this.free()
        melody = tunes[round]
        listen()
      } else if (step < melody.length) {
        ring(melody[step++])
        wait = 0.73
      } else {
        phase = 'play'
        step = 0
      }
    },
    hit(n) {
      if (phase !== 'play' && phase !== 'free') return
      ring(n)
      if (phase === 'free') return
      if (n !== melody[step]) {
        phase = 'retry'
        step = 0
        wait = 1.1
        return
      }
      if (++step < melody.length) return
      const complete = round === tunes.length - 1
      phase = complete ? 'complete' : 'won'
      wait = complete ? 3.2 : 1.65
      if (round < tunes.length) earned(round)
      reward(complete)
    },
  }
}

export function instrument(scene, add, grain) {
  const { x, y, z } = rack
  const side = -Math.PI / 2
  // Local right points south, local depth points out from the west wall.
  function part(mat, right, up, depth, w, h, d, tilt = 0, tint = 1) {
    add(mat, x - depth, y + up, z + right, w, h, d, side, tilt, 0, tint)
  }
  const pitch = 0.39
  const rng = random(754)
  for (const sign of [-1, 1]) {
    const u = sign * 0.439
    part('timber', u, 0.19, -0.162, 0.074, 0.438, 0.077)
    part('timber', u, 0.323, 0.014, 0.072, 0.061, 0.48, pitch)
    part('iron', u, 0.14, -0.116, 0.043, 0.294, 0.016)
    part('iron', u, 0.204, -0.025, 0.042, 0.021, 0.21)
    part('iron', u, 0.127, -0.044, 0.023, 0.019, 0.208, -0.78)
    part('iron', u, 0.229, 0.059, 0.043, 0.067, 0.019)
    for (const h of [0.026, 0.263])
      part('nail', u, h, -0.104, 0.011, 0.011, 0.009)
    part('nail', u, 0.236, 0.07, 0.01, 0.01, 0.007)
  }
  part('timber', 0, 0.238, 0, 1.00, 0.049, 0.095)
  part('iron', 0, 0.185, 0, 0.895, 0.018, 0.021)
  // Two overlapping courses, staggered joints and uneven split ends.
  for (const row of [0, 1]) {
    const count = 11 + row
    const width = 1.13 / count
    for (let i = 0; i < count; i++) {
      const depth = 0.111 - row * 0.171 + 0.009 * (rng() - 0.5)
      const h = 0.377 - depth * Math.tan(pitch) + row * 0.026
      const u = (i - (count - 1) / 2) * width
      part('rail', u, h, depth, width - 0.001, 0.021, 0.297 + rng() * 0.013,
        pitch + 0.018 * (rng() - 0.5), 0.6 + 0.39 * rng())
      part('nail', u, h + 0.009, depth + 0.014, 0.005, 0.005, 0.005)
    }
  }
  const root = new T.Group()
  root.position.copy(rack)
  root.rotation.y = side
  scene.add(root)
  const leather = new T.MeshStandardMaterial({
    color: 0x733e21, roughness: 0.93, bumpMap: grain, bumpScale: 0.008,
  })
  // A continuous strip folds over the rail and through the cast eye.
  const strap = new T.CylinderGeometry(1, 1, 0.021, 28, 1, true)
  const pos = strap.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const dy = pos.getX(i)
    pos.setXYZ(i, pos.getY(i), -0.042 + 0.016 * dy + 0.043 * Math.sign(dy), pos.getZ(i) * 0.017)
  }
  strap.computeVertexNormals()
  leather.side = T.DoubleSide
  const rivet = new T.SphereGeometry(0.0045, 10, 6)
  const profile = [
    [0, -0.024], [0.024, -0.028], [0.031, -0.041], [0.035, -0.064],
    [0.041, -0.085], [0.059, -0.105], [0.066, -0.106], [0.067, -0.101],
    [0.063, -0.096], [0.055, -0.092], [0.05, -0.087], [0.052, -0.084],
    [0.047, -0.082], [0.041, -0.063], [0.037, -0.039], [0.04, -0.036],
    [0.039, -0.033], [0.036, -0.032], [0.032, -0.025], [0.013, -0.018],
    [0.01, -0.012], [0, -0.012],
  ]
  const shell = new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 36)
  // Darken the hollow and polish the raised mouldings on the skirt.
  const colors = []
  for (let i = 0; i < shell.attributes.position.count; i++) {
    const row = i % profile.length
    const light = row < 6 ? 0.26 : [7, 10, 15].includes(row) ? 1.38 : 0.82
    colors.push(light, light, light)
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const loop = new T.TorusGeometry(0.014, 0.0038, 8, 20)
  const ball = new T.SphereGeometry(0.013, 12, 8)
  const pieces = pitches.map((_, i) => {
    const pivot = new T.Group()
    pivot.position.set((i - 2) * 0.155, 0.185, 0)
    root.add(pivot)
    const metal = new T.MeshStandardMaterial({
      color: 0xe7a857, roughness: 0.34, metalness: 0.38, emissive: 0xffac37, emissiveIntensity: 0,
    })
    const scale = 1.04 - 0.078 * i
    const brass = metal.clone()
    brass.vertexColors = true
    const casting = new T.Group()
    casting.position.y = -0.106
    const stud = new T.Mesh(rivet, metal)
    stud.position.set(0, -0.054, 0.017)
    pivot.add(new T.Mesh(strap, leather), stud, casting)
    const body = new T.Mesh(shell, brass)
    body.scale.setScalar(scale)
    body.castShadow = true
    casting.add(body, new T.Mesh(loop, metal))
    const hammer = new T.Mesh(ball, metal)
    hammer.position.y = -0.108 * scale
    casting.add(hammer)
    return { pivot, hammer, metal: brass, age: 10 }
  })
  return {
    root,
    ring(n) { pieces[n - 1].age = 0 },
    update(dt, reduced) {
      for (const b of pieces) {
        b.age += dt
        const swing = reduced || b.age > 1.6 ? 0 :
          0.5 * Math.sin(b.age * 21) * Math.exp(-3.2 * b.age)
        b.pivot.rotation.x = swing * 0.85
        b.pivot.rotation.z = swing * 0.16
        b.hammer.position.z = 0.052 * swing
        b.metal.emissiveIntensity = 1.5 * Math.max(0, 1 - b.age / 0.46)
      }
    },
  }
}

const pitches = [523.25, 587.33, 659.26, 783.99, 880]
function sound(ctx, n, bus) {
  const t = ctx.currentTime
  // A strong tuned partial with more rapidly decaying inharmonic overtones.
  for (const [ratio, level, duration] of [[1, .105, 1.55], [2.01, .034, .9], [2.73, .022, .52], [4.19, .013, .25], [6.8, .009, .09]]) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.value = pitches[n - 1] * ratio
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g).connect(bus)
    o.start(t)
    o.stop(t + duration)
  }
}

// A soft rising chord, distinct from the five metallic notes to copy.
function celebrate(ctx, bus, complete) {
  const tones = complete ? [523.25, 659.26, 783.99, 1046.5, 1318.51, 1567.98] :
    [783.99, 1046.5, 1318.51]
  tones.forEach((frequency, i) => {
    const t = ctx.currentTime + 0.24 + i * (complete ? 0.14 : 0.085)
    const end = t + (complete ? 1.35 : 0.78)
    const o = ctx.createOscillator(), gain = ctx.createGain()
    o.frequency.value = frequency
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.055, t + 0.024)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    o.connect(gain).connect(bus)
    o.start(t)
    o.stop(end)
  })
}

export function playBells(ctx, bells, start, muted, earned, leave) {
  const dialog = document.querySelector('#melody')
  const buttons = [...dialog.querySelectorAll('.keys button')]
  const text = dialog.querySelector('strong')
  const repeat = dialog.querySelector('.repeat')
  const mode = dialog.querySelector('.mode')
  const phrase = dialog.querySelector('.phrase')
  const bus = ctx.createGain()
  bus.connect(ctx.destination)
  let flash = 0, glow = 0, last = ''
  const game = lesson(start, n => {
    flash = n
    glow = 0.41
    bells.ring(n)
    if (!muted) sound(ctx, n, bus)
  }, earned, complete => {
    if (!muted) celebrate(ctx, bus, complete)
  })
  const intro = !start && !muted ? new Audio('assets/guide/melody.mp3?v=JOb88R-v4-cs4') : null
  let speaking = !!intro, speechTime = 0
  function skip() {
    intro?.pause()
    speaking = false
  }
  if (intro) {
    intro.onended = intro.onerror = skip
    intro.play().catch(skip)
  }
  function close() {
    skip()
    bus.gain.setTargetAtTime(0, ctx.currentTime, .02)
    dialog.close()
    leave()
  }
  function replay() {
    skip()
    game.replay()
    flash = 0
  }
  buttons.forEach((b, i) => { b.onclick = () => game.hit(i + 1) })
  repeat.onclick = replay
  mode.onclick = () => {
    if (game.phase === 'free') game.restart()
    else game.free()
    flash = 0
  }
  dialog.querySelector('.back').onclick = close
  dialog.oncancel = e => { e.preventDefault(); close() }
  function keydown(e) {
    e.stopPropagation()
    const n = /^(Digit|Numpad)[1-5]$/.test(e.code) && Number(e.code.slice(-1))
    if (n || e.code === 'Space' || e.code === 'Escape') {
      e.preventDefault()
      if (e.repeat) return
      if (n) game.hit(n)
      else if (e.code === 'Space') replay()
      else close()
    }
  }
  dialog.showModal()
  return {
    keydown,
    close,
    frame(camera, dt, reduced) {
      const width = Math.min(0.88 * camera.aspect, 1.27)
      const distance = 0.775 / (2 * width * Math.tan(camera.fov * Math.PI / 360))
      camera.position.copy(rack)
      camera.position.x -= distance
      camera.rotation.set(0, -Math.PI / 2, 0)
      camera.updateMatrixWorld()
      glow -= dt
      if (speaking && (speechTime += dt) > 13) skip()
      if (!speaking) game.update(dt)
      bells.update(dt, reduced)
      const { phase, round, step } = game
      const lit = glow > 0 ? flash : 0
      const key = [speaking, phase, round, step, lit].join()
      if (key === last) return
      last = key
      const free = phase === 'free'
      const complete = phase === 'complete'
      const won = phase === 'won' || complete
      phrase.classList.toggle('success', won)
      phrase.classList.toggle('complete', complete)
      text.textContent = speaking ? 'Mína muzikantka' :
        complete ? 'Zvládla jsi všech pět melodií!' :
        won ? 'Správně! ✓' :
        free ? 'Hraj podle sebe' :
        phase === 'listen' ? 'Poslouchej a dívej se…' :
        phase === 'retry' ? 'Zkusíme to od začátku!' : 'Teď ty!'
      dialog.querySelector('small').textContent = complete ? 'Mína muzikantka' :
        free ? 'Volné hraní' : game.bonus ? 'Výzva · 5 tónů' :
        'Melodie ' + (round + 1) + ' / ' + tunes.length
      dialog.querySelector('.notes').textContent = free ? '' : won ? '✦ ★ ✦' :
        '● '.repeat(step) + '○ '.repeat(game.length - step)
      repeat.hidden = (free && !game.returning) || complete || (won && game.bonus)
      repeat.disabled = won
      repeat.textContent = speaking ? 'Začít' : free ? 'Nová výzva' :
        won ? 'Další melodie…' : '↻ Poslechnout znovu'
      mode.hidden = !game.bonus || won
      mode.textContent = free ? 'Od začátku' : 'Hrát volně'
      buttons.forEach((b, i) => {
        b.classList.toggle('lit', lit === i + 1)
        b.disabled = phase !== 'play' && !free
      })
    },
  }
}
