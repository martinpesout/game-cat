import { pit } from './pit.js?stone'
import { MathUtils, Vector3 } from 'three'
import { boxes } from './world.js?story'

import { loftAt, ladderBlocks } from './loft.js?hay'
const { PI, sin, cos, abs } = Math
const gardenBlocks = boxes.concat(ladderBlocks, {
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
  if (clear.every(Boolean)) return (t) => front - 0.44 + t * 0.52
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

export function portrait(camera, cat, position, yaw, seated, still) {
  const angle = orbitPath(position, yaw, camera.aspect)
  const radius = MathUtils.clamp(1.05 / camera.aspect, 1.06, 1.72)
  const center = new Vector3().copy(position)
  center.y += 0.3
  const facing = yaw + PI
  cat.root.position.copy(position)
  cat.root.rotation.y = facing
  cat.root.visible = true
  return (t, call = 0, wash = -1, orbitTime = t) => {
    const a = angle(still ? 0 : orbitTime)
    camera.position.set(
      center.x + radius * sin(a),
      center.y + 0.075 + 0.115 * (1 - cos(a - facing)),
      center.z + radius * cos(a)
    )
    camera.lookAt(center)
    const sit = seated ? MathUtils.smoothstep(t, 0, 0.8) : 0
    cat.animate(
      t,
      sit,
      MathUtils.clamp(sin(a - facing) * 0.52, -0.48, 0.48),
      true,
      call,
      wash
    )
  }
}
