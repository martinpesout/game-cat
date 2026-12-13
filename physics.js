import * as T from 'three'
import { boxes } from './world.js'
const obstacles = boxes.filter(
  (b) => b.solid && !['rail', 'picket'].includes(b.mat)
)

export function advance(position, velocity, vy, dt) {
  let landed = false,
    floor = false
  const near = obstacles.filter(
    (b) =>
      Math.abs(position.x - b.x) < b.w / 2 + 0.5 &&
      Math.abs(position.z - b.z) < b.d / 2 + 0.5
  )
  const hits = (b) =>
    Math.abs(position.x - b.x) < b.w / 2 + 0.125 &&
    Math.abs(position.z - b.z) < b.d / 2 + 0.125
  for (const a of ['x', 'z']) {
    const old = position[a],
      bound = a === 'x' ? 8.62 : 14.62
    position[a] = T.MathUtils.clamp(
      old + velocity[a] * dt,
      a === 'z' ? -21.56 : -bound,
      bound
    )
    // The short passage joins the fence to the open kitchen door.
    if (
      position.z < -14.62 &&
      position.z > -16.46 &&
      (position.x < -5.46 || position.x > -4.44)
    )
      position[a] = old
    if (
      near.some(
        (b) =>
          hits(b) &&
          b.y + b.h / 2 > position.y + 0.01 &&
          b.y - b.h / 2 < position.y + 0.46
      )
    )
      position[a] = old
  }
  let ground = 0
  for (const b of near)
    if (hits(b) && position.y + 0.01 >= b.y + b.h / 2)
      ground = Math.max(ground, b.y + b.h / 2)
  vy -= 9.5 * dt
  if (vy > 0)
    for (const b of near)
      if (
        hits(b) &&
        b.y - b.h / 2 >= position.y + 0.46 &&
        b.y - b.h / 2 < position.y + 0.46 + vy * dt
      )
        vy = 0
  position.y += vy * dt
  floor = position.y <= ground
  if (floor) {
    landed = vy < -1.5
    position.y = ground
    vy = 0
  }
  return { vy, floor, landed }
}
