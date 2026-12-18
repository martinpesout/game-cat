import * as T from 'three'
import { createChick } from './chick.js?calls'
import { boxes, mouseHole } from './world.js?story'
import { pitDistance } from './pit.js?stone'

import { coop, coopFloor } from './coop.js'
const lost = new T.Vector3(-3.85, 0.01, 10.72)
const home = new T.Vector3(coop.x, 0.01, coop.z - 0.93)
const trail = home.clone().sub(lost).normalize()

export function rescue(scene, add) {
  const chick = createChick()
  const { root } = chick,
    p = root.position
  root.scale.setScalar(0.81)
  scene.add(root)
  const { x, z } = coop
  // Small weatherboard coop with a dark pop-hole, braced door and ramp.
  for (let i = -5; i <= 5; i++) {
    const h = 1.012 - Math.abs(i) * 0.049
    add(
      'plank',
      x + i * 0.12,
      h / 2,
      z + 0.43,
      0.119,
      h,
      0.047,
      0,
      0,
      0,
      0.49 + 0.08 * Math.sin(i * 12)
    )
    add(
      'plank',
      x + i * 0.12,
      0.063,
      z,
      0.119,
      0.054,
      0.87,
      0,
      0,
      0,
      0.42 + 0.09 * Math.sin(i * 6)
    )
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      add(
        'plank',
        x + side * 0.65,
        0.06 + i * 0.102,
        z,
        0.053,
        0.099,
        0.83,
        0,
        0,
        0,
        0.5 + 0.13 * Math.cos(i * 7)
      )
    add('timber', x + side * 0.59, 0.37, z + 0.38, 0.072, 0.74, 0.07)
    add('timber', x + side * 0.28, 0.83, z, 0.07, 0.07, 1.02)
    add(
      'bale',
      x + side * 0.423,
      0.115,
      z + 0.09,
      0.38,
      0.073,
      0.51,
      0,
      0,
      0,
      0.71
    )
    add('timber', x + side * 0.222, 0.126, z + 0.09, 0.027, 0.09, 0.55)
    add('timber', x + side * 0.414, 0.12, z - 0.17, 0.41, 0.068, 0.025)
  }
  add('timber', x, 0.53, z + 0.395, 1.25, 0.075, 0.05)
  for (let i = 0; i < 46; i++) {
    const a = 2.4 * i,
      r = 0.12 + (0.4 * ((i * 23) % 47)) / 47
    add(
      'cord',
      x + Math.sin(a) * r,
      0.095 + 0.004 * Math.cos(i),
      z + 0.29 * Math.cos(a),
      0.004,
      0.003,
      0.067 + 0.04 * Math.sin(i),
      a + 0.6
    )
  }
  for (let i = -5; i <= 5; i++) {
    const h = 1.012 - Math.abs(i) * 0.049
    const base = Math.abs(i) < 3 ? 0.63 : 0
    add(
      'plank',
      x + i * 0.12,
      (base + h) / 2,
      z - 0.43,
      0.116,
      h - base,
      0.05,
      0,
      0,
      0,
      0.59 + 0.14 * Math.cos(i * 13)
    )
  }
  for (const s of [-1, 1]) {
    add('timber', x + s * 0.296, 0.32, z - 0.47, 0.045, 0.64, 0.06)
    add('tile', x + s * 0.36, 0.874, z, 0.81, 0.065, 1.11, 0, 0, -s * 0.386)
    add(
      'timber',
      x + s * 0.36,
      0.86,
      z - 0.56,
      0.8,
      0.076,
      0.05,
      0,
      0,
      -s * 0.386
    )
  }
  add('timber', x, 0.653, z - 0.47, 0.65, 0.065, 0.057)
  add('plank', x, 0.033, z - 0.68, 0.53, 0.027, 0.47, 0, -0.193)
  for (let i = 0; i < 4; i++)
    add('timber', x, 0.1 - i * 0.017, z - 0.51 - i * 0.095, 0.38, 0.024, 0.026)
  let phase = 0,
    flight = 0,
    wait = 0
  const state = { active: false, called: false, home, p, scared: false }
  function reset() {
    state.active = state.called = state.scared = false
    root.visible = false
    p.copy(lost)
    phase = flight = wait = 0
  }
  reset()
  function start(saved) {
    state.active = true
    root.visible = true
    root.rotation.y = 0.6
    if (saved) {
      state.called = saved.called
      p.set(saved.x, 0.01, saved.z)
    }
  }
  function complete() {
    state.active = false
    root.visible = true
    root.rotation.y = -2.38
    p.set(x + 0.41, 0.155, z + 0.09)
  }
  function call(cat) {
    if (state.active && p.distanceTo(cat) < 1.9 && !state.scared)
      state.called = true
  }
  function update(t, dt, cat, speed, peep) {
    if (!root.visible) return false
    const distance = p.distanceTo(cat)
    wait -= dt
    if (wait <= 0 && (state.active || distance < 2.8)) {
      peep(distance, !state.active)
      wait = !state.active ? 6 + Math.random() * 4 : state.called ? 3.4 : 2.1
    }
    if (state.active && distance < 1.45 && speed > 1.55 && flight === 0) {
      flight = 0.8
      peep(distance)
    }
    flight = Math.max(0, flight - dt)
    state.scared = flight > 0
    const altitude = 0.28 * Math.sin((Math.PI * flight) / 0.8)
    const settling = !state.active && p.z < z + 0.09
    const walk = state.active && state.called && distance < 2.55 && !flight
    if (walk) {
      const step = Math.min(0.87 * dt, p.distanceTo(home))
      p.addScaledVector(trail, step)
      phase += step * 22
    }
    if (settling) {
      p.z = Math.min(z + 0.09, p.z + dt * 0.52)
      p.x = x + 0.41 * T.MathUtils.smoothstep(p.z, z - 0.23, z + 0.09)
      phase += dt * 12
    }
    p.y = state.active
      ? 0.01 + altitude
      : 0.01 +
        coopFloor(p.x, p.z) +
        0.055 * T.MathUtils.smoothstep(p.z, z - 0.18, z + 0.08)
    const angle =
      !state.active && !settling && distance > 1.3
        ? -2.38
        : settling
        ? p.z > z - 0.25
          ? 0.84
          : 0
        : walk
        ? Math.atan2(trail.x, trail.z)
        : Math.atan2(cat.x - p.x, cat.z - p.z)
    const turn = angle - root.rotation.y
    root.rotation.y +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
    chick.pose(
      t,
      walk || settling ? 1 : 0,
      phase,
      walk || settling ? 0 : Math.max(0, Math.sin(t * 3)) ** 5,
      altitude
    )
    if (state.active && p.distanceTo(home) < 0.075) {
      state.active = false
      return true
    }
    return false
  }
  return Object.assign(state, { start, reset, call, update, complete })
}

// Pick an escape line rather than a fixed side. Check its full length so
// the mouse cannot cut through a table leg or disappear behind the fence.
function clear(x, z) {
  return (
    Math.abs(x) < 8.4 &&
    z < 14.42 &&
    z > -21.45 &&
    pitDistance(x, z) > 0.68 &&
    !boxes.some(
      (b) =>
        b.solid &&
        b.y - b.h / 2 < 0.22 &&
        Math.abs(b.x - x) < b.w / 2 + 0.12 &&
        Math.abs(b.z - z) < b.d / 2 + 0.12
    )
  )
}
// Run into the wall, then peek out once. A completed save starts at home.
export function mouseFarewell(mouse, elapsed) {
  const { x, z } = mouseHole
  const { smoothstep } = T.MathUtils
  if (elapsed >= 3.25) {
    mouse.visible = false
    mouse.position.set(x - 0.3, 0.009, z)
    return { distance: 0, leap: 0 }
  }
  const previous = mouse.position.x
  const run = smoothstep(elapsed, 0.38, 1.25)
  const peek = smoothstep(elapsed, 1.63, 2.03) - smoothstep(elapsed, 2.96, 3.25)
  mouse.visible = run < 1 || peek > 0
  if (run < 1) {
    const turn = -Math.PI / 2 - mouse.userData.lastYaw
    mouse.rotation.y =
      mouse.userData.lastYaw +
      Math.atan2(Math.sin(turn), Math.cos(turn)) *
        smoothstep(elapsed, 0.12, 0.43)
    mouse.position.x = T.MathUtils.lerp(
      mouse.userData.lastCatch.x,
      x - 0.57,
      run
    )
    mouse.position.z = T.MathUtils.lerp(mouse.userData.lastCatch.z, z, run)
  } else {
    mouse.position.set(x - 0.3 + 0.24 * peek, 0.009, z)
    mouse.rotation.y = Math.PI / 2 + 0.16 * Math.sin((elapsed - 2) * 5) * peek
  }
  return {
    distance: run < 1 ? Math.abs(mouse.position.x - previous) : 0,
    leap: 0,
  }
}

export function mouseMind() {
  const anchor = new T.Vector3(),
    target = new T.Vector3()
  let mode, pile, diverted, still, alert, returning, arrived
  function reset(stop, piles) {
    const [x, z, kind] = stop
    mode = kind
    anchor.set(x, 0.02, z)
    target.copy(anchor)
    pile = piles.find((l) => l.p.x === x && l.p.z === z)
    diverted = returning = arrived = false
    still = alert = 0
  }
  function react(mouse, cat, speed, dt) {
    const d = mouse.distanceTo(cat)
    if (mouse.distanceTo(anchor) < 0.18) arrived = true
    if (!arrived) return
    if (pile && !pile.opened && d < 4) pile.stir += dt
    still = speed < 0.09 && d < 3 ? still + dt : 0
    alert = Math.max(0, alert - dt)
    if (mode !== 'shy') return
    if (!diverted && d < 1.64 && speed > 0.78) {
      const angle = Math.atan2(mouse.x - cat.x, mouse.z - cat.z)
      const side = Math.sin(cat.x * 4 + cat.z * 5) > 0 ? 1 : -1
      for (const delta of [0.92, -0.92, 0, 1.6, -1.6]) {
        const dx = 0.18 * Math.sin(angle + side * delta),
          dz = 0.18 * Math.cos(angle + side * delta)
        let steps = 0
        while (
          steps < 8 &&
          clear(anchor.x + dx * (steps + 1), anchor.z + dz * (steps + 1))
        )
          steps++
        if (steps >= 5) {
          target.set(anchor.x + dx * steps, 0.02, anchor.z + dz * steps)
          diverted = true
          alert = 0.9
          break
        }
      }
    }
    if (still > 1.3 && !returning && !alert && d > 0.78) {
      const toward = cat
        .clone()
        .sub(mouse)
        .multiplyScalar(Math.min(0.46, 0.67 / d) / 5)
      target.copy(mouse)
      for (let i = 0; i < 5; i++) {
        if (!clear(target.x + toward.x, target.z + toward.z)) break
        target.add(toward)
      }
      target.y = 0.02
      returning = true
    }
  }
  return {
    reset,
    react,
    anchor,
    target,
    get mode() {
      return mode
    },
    get hidden() {
      return arrived && !!pile && !pile.opened
    },
    get peek() {
      return still > 1.1 && (still - 1.1) % 3 < 0.83
    },
    get lift() {
      return Math.sin((Math.PI * ((still - 1.1) % 3)) / 0.83) ** 2
    },
    get ready() {
      return arrived && !alert && (!pile || pile.age > 0.46)
    },
    get startled() {
      return diverted && !returning
    },
    get detour() {
      return diverted || returning
    },
  }
}

// A visit is local to the cottage. It never advances the saved chase.
export function houseMouse(random = Math.random) {
  let phase, age, wait, outing, reach, startX, startZ, startYaw
  const { x, z } = mouseHole
  const { smoothstep, lerp } = T.MathUtils
  function enter(next) {
    phase = next
    age = 0
  }
  function hide() {
    enter('hidden')
    wait = 5 + random() * 8
  }
  function reset() {
    hide()
    outing = false
  }
  function retreat(mouse) {
    startX = mouse.position.x
    startZ = mouse.position.z
    startYaw = mouse.rotation.y
    enter('return')
  }
  reset()
  return {
    reset,
    catch(mouse) {
      if (phase !== 'outside' || age <= 0.54) return false
      retreat(mouse)
      return true
    },
    update(mouse, cat, dt) {
      if (phase === 'hidden') {
        mouse.visible = false
        if (
          cat.y > 1 ||
          cat.z > -16.3 ||
          cat.x < -7.7 ||
          Math.hypot(cat.x - x, cat.z - z) > 6
        )
          return 0
      }
      age += dt
      const previous = mouse.position.x
      if (phase === 'hidden') {
        if (age < wait) return 0
        enter('peek')
        mouse.position.set(x - 0.31, 0.009, z)
      }
      mouse.visible = true
      if (phase === 'peek') {
        const peek =
          smoothstep(age, 0, 0.38) - (outing ? 0 : smoothstep(age, 1.18, 1.52))
        mouse.position.x = x - 0.31 + 0.25 * peek
        mouse.rotation.y = Math.PI / 2 + 0.21 * Math.sin(age * 5)
        if (outing && age >= 1.1) {
          reach = 1.45 + random() * 1.23
          enter('outside')
        } else if (!outing && age >= 1.52) {
          outing = true
          hide()
        }
        return 0
      }
      if (phase === 'outside') {
        const u = smoothstep(age, 0, 1.46)
        mouse.position.x = x - 0.06 + reach * u
        mouse.position.z = z + 0.12 * Math.sin(u * Math.PI)
        mouse.rotation.y =
          Math.PI / 2 -
          0.24 * Math.cos(u * Math.PI) +
          0.16 * Math.sin(age * 3.2)
        if (age > 4.7) retreat(mouse)
      } else {
        const turn = -Math.PI / 2 - startYaw
        mouse.rotation.y =
          startYaw +
          Math.atan2(Math.sin(turn), Math.cos(turn)) *
            smoothstep(age, 0.18, 0.46)
        const u = smoothstep(age, 0.37, 0.37 + (startX - x + 0.62) / 2.05)
        mouse.position.x = lerp(startX, x - 0.62, u)
        mouse.position.z = lerp(startZ, z, u)
        if (u === 1) {
          mouse.visible = false
          outing = false
          hide()
        }
      }
      return Math.abs(mouse.position.x - previous)
    },
    get catchable() {
      return phase === 'outside' && age > 0.54
    },
  }
}
