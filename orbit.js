import { boundaries, groundAt } from './country.js'
import { pit } from './pit.js?stone'
import { MathUtils, Vector3 } from 'three'
import { boxes } from './world.js?story'

import { loftAt, ladderBlocks } from './loft.js?hay'
const { PI, sin, cos, abs } = Math
export const gardenBlocks = boxes
  .filter((b) => !(b.x === 9 && Math.abs(b.z + 4) < 1))
  .concat(boundaries, ladderBlocks, {
    ...pit,
    y: 0.45,
    w: 2 * pit.radius,
    h: 0.9,
    d: 2 * pit.radius,
    solid: true,
  })
const turns = 96
const step = (2 * PI) / turns
export const idleDelay = 12
export const dozeDelay = 3
export const dozeDuration = 4.35
// Two increasingly heavy blinks, then a slow close that hides the cut.
export function eyelids(t) {
  const ease = (a, b) => MathUtils.smoothstep(t, a, b)
  return (
    0.62 * (ease(0, 0.31) - ease(0.36, 0.86)) +
    0.17 * ease(1.13, 1.65) +
    0.75 * (ease(1.13, 1.69) - ease(1.89, 2.67)) +
    0.83 * ease(2.94, dozeDuration - 0.14)
  )
}

// Test a ring of sight lines once when entering the view. Near walls or
// hedges travel back and forth along the clear arc instead of crossing them.
export function orbitPath(position, yaw, aspect) {
  const radius = MathUtils.clamp(1.05 / aspect, 1.06, 1.72)
  const nearby = (loftAt(position)?.walls ?? gardenBlocks).filter(
    (b) =>
      b.solid &&
      b.y + b.h / 2 > position.y + 0.26 &&
      b.y - b.h / 2 < position.y + 0.69 &&
      abs(position.x - b.x) < radius + b.w / 2 + 0.1 &&
      abs(position.z - b.z) < radius + b.d / 2 + 0.1
  )
  const front = yaw + PI
  const clear = Array.from({ length: turns }, (_, i) => {
    const a = front + i * step
    for (let d = 0.08; d < radius + 0.08; d += 0.04) {
      const x = position.x + d * sin(a)
      const z = position.z + d * cos(a)
      if (
        nearby.some(
          (b) =>
            abs(x - b.x) < b.w / 2 + 0.065 && abs(z - b.z) < b.d / 2 + 0.065
        )
      )
        return false
    }
    return true
  })
  if (clear.every(Boolean))
    return (t, idle) => {
      if (!idle) return front - 0.44 + t * 0.52
      // Finish the first orbit facing the washing paw, then drift across the face.
      const turn = Math.min(1, t / 16)
      return (
        front +
        2 * PI * (1 - (1 - turn) ** 1.5) +
        0.58 * sin((t - 16) * 0.24) +
        0.7 * idle.stretch
      )
    }
  let best = 0,
    start = 0,
    run = 0
  for (let i = 0; i < 2 * turns; i++) {
    run = clear[i % turns] ? run + 1 : 0
    if (run > best) {
      best = run
      start = i - run + 1
    }
  }
  const span = Math.max(0, ((best - 1) * step) / 2)
  const center = start * step + span
  const desired = Math.atan2(sin(-center), cos(-center))
  const phase = Math.asin(
    MathUtils.clamp(desired / Math.max(0.01, span), -0.9, 0.9)
  )
  return (t) =>
    front + center + span * sin(phase + (t * 0.55) / Math.max(1, span))
}

export function portrait(
  camera,
  cat,
  position,
  yaw,
  seated,
  still,
  sleeping = false
) {
  // Stage the portrait on the clear patch of floor in front of the tiles.
  // Leave the actual player pose untouched for waking and saving.
  const origin = sleeping ? new Vector3(-6.19, 0, -19.13) : position
  const angle = sleeping
    ? (t) => 0.93 + 0.36 * sin(t * 0.31)
    : orbitPath(position, yaw, camera.aspect)
  const radius = MathUtils.clamp(1.05 / camera.aspect, 1.06, 1.72)
  const center = origin.clone()
  center.y += 0.3
  const facing = sleeping ? 0.45 : yaw + PI
  cat.root.position.copy(origin)
  cat.root.rotation.y = facing
  cat.root.visible = true
  return (t, call = 0, wash = -1, orbitTime = t, idle = null) => {
    const a = angle(still ? 0 : orbitTime, still ? null : idle)
    const nap = idle
      ? idle.nap
      : sleeping && wash < 0
      ? MathUtils.smoothstep(t, 1.55, 3.25)
      : 0
    const sit = idle
      ? idle.sit
      : seated
      ? MathUtils.smoothstep(t, 0, 0.82) * (1 - nap)
      : 0
    center.y = origin.y + 0.3 - nap * 0.12
    camera.position.set(
      center.x + radius * sin(a),
      center.y + 0.075 + 0.115 * (1 - cos(a - facing)),
      center.z + radius * cos(a)
    )
    if (position.x > 9.5)
      camera.position.y = Math.max(
        camera.position.y,
        groundAt(camera.position.x, camera.position.z) + 0.23
      )
    camera.lookAt(center)
    cat.animate(
      t,
      sit,
      MathUtils.clamp(sin(a - facing) * 0.52, -0.48, 0.48),
      true,
      call,
      idle?.wash ?? wash,
      nap,
      idle ?? {}
    )
  }
}
