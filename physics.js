import { coopWalls, coopFloor } from './coop.js'
import { tree, radius } from './walnut.js'
import { meadowEnd, accessible, groundAt, boundaries } from './country.js?woodland1'
import { pit, pitDistance } from './pit.js?stone'
import * as T from 'three'
import { boxes } from './world.js?story'
import { loftAt, ladderBlocks } from './loft.js?hay'
const obstacles = boxes
  .filter((b) => b.solid && !['rail', 'picket', 'coop'].includes(b.mat))
  .concat(ladderBlocks, boundaries, coopWalls)

const headroom = (room, z) =>
  room.height + room.rise - 0.75 - (room.rise / 3) * Math.abs(z - room.z)

export function advance(position, velocity, vy, dt) {
  let landed = false,
    floor = false
  const upstairs = loftAt(position)
  const near = (
    upstairs ? upstairs.walls.concat(boundaries) : obstacles
  ).filter(
    (b) =>
      Math.abs(position.x - b.x) < b.w / 2 + 0.5 &&
      Math.abs(position.z - b.z) < b.d / 2 + 0.5
  )
  const hits = (b) =>
    Math.abs(position.x - b.x) < b.w / 2 + 0.125 &&
    Math.abs(position.z - b.z) < b.d / 2 + 0.125
  for (const a of ['x', 'z']) {
    const old = position[a],
      bound = a === 'x' ? meadowEnd : 14.62
    position[a] = upstairs
      ? old + velocity[a] * dt
      : T.MathUtils.clamp(
          old + velocity[a] * dt,
          a === 'z' ? -21.56 : -8.62,
          bound
        )
    if (!upstairs && !accessible(position.x, position.z)) position[a] = old
    if (upstairs && position.y > headroom(upstairs, position.z))
      position[a] = old
    if (
      Math.abs(position.x - tree.x) < 0.72 &&
      Math.hypot(position.x - tree.x, position.z - tree.z) <
        radius(position.y - tree.y) + 0.14 &&
      Math.abs(position[a] - tree[a]) < Math.abs(old - tree[a])
    )
      position[a] = old
    if (pitDistance(position.x, position.z) < pit.radius + 0.18)
      position[a] = old
    // The short passage joins the fence to the open kitchen door.
    if (
      !upstairs &&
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
  let ground = upstairs
    ? upstairs.deck
    : coopFloor(position.x, position.z) || groundAt(position.x, position.z)
  for (const b of near)
    if (hits(b) && position.y + 0.01 >= b.y + b.h / 2)
      ground = Math.max(ground, b.y + b.h / 2)
  const followingGround = vy === 0 && position.y - ground < 0.012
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
  if (upstairs) {
    // Clearance beneath sloping rafters, including the kitten's head.
    const limit = headroom(upstairs, position.z)
    if (position.y > limit) {
      position.y = limit
      vy = Math.min(0, vy)
    }
  }
  floor = followingGround || position.y <= ground
  if (floor) {
    landed = vy < -1.5
    position.y = ground
    vy = 0
  }
  return { vy, floor, landed }
}
