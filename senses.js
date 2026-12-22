import { rack, tunes } from './bells.js'
import { Vector3 } from 'three'
import { bed, bowl, hideaways, puddles, rope, gateZ, bridgeZ } from './country.js?hideaways'
import { lofts } from './loft.js?hay'

// Only look through playthings on demand. Live positions follow rolling toys.
export function discoveries(player, toys, origin) {
  const found = []
  function add(id, p, i = 0) {
    if (player.album?.[id] & (1 << i)) return
    const distance = origin.distanceTo(p)
    found.push({ id, p, distance })
  }
  let apple,
    nearest = Infinity
  for (const ball of toys.balls) {
    if (ball.yarn) continue
    const d = origin.distanceToSquared(ball.p)
    if (d < nearest) {
      nearest = d
      apple = ball.p
    }
  }
  if (apple) add('apple', apple)
  add('yarn', toys.wool.p)
  toys.piles.forEach((pile, i) => {
    if (!pile.opened) add('pile', pile.p, i)
  })
  puddles.forEach(({ x, y, z }, i) => add('puddle', new Vector3(x, y, z), i))
  hideaways.forEach(([x, y, z], i) => {
    const loft = y > 1 && lofts.find((l) => l.deck === y)
    add('hideaway', loft ? loft.foot : new Vector3(x, y, z), i)
  })
  lofts.forEach((room, i) => add('loft', room.foot, i))
  for (let i = 0; i < tunes.length; i++) {
    if (!(player.album?.melody & (1 << i))) {
      add('melody', rack, i)
      break
    }
  }
  add('bell', new Vector3(rope.x, rope.y, rope.z))
  add('milk', new Vector3(bowl.x, 0.1, bowl.z))
  add('bed', new Vector3(bed.x, bed.height, bed.z))
  return found.sort((a, b) => a.distance - b.distance)
}

// Lead through the doorway, loose pickets and bridge instead of pointing into walls.
export function waypoint(from, to) {
  const outward = to.x > from.x
  const crossings = [
    {
      inside: (p) => p.z < -16.12 && p.x < 0,
      x: -4.95,
      z: -16.12,
      dx: 0,
      dz: 1,
    },
    { inside: (p) => p.x < 9, x: 9, z: gateZ, dx: 1, dz: 0 },
    { inside: (p) => p.x < 17.7, x: 17.7, z: bridgeZ, dx: 1, dz: 0 },
    { inside: (p) => p.x < 21.8, x: 21.8, z: bridgeZ, dx: 1, dz: 0 },
  ]
  if (!outward) crossings.reverse()
  for (const { inside, x, z, dx, dz } of crossings) {
    if (inside(from) === inside(to)) continue
    const sign = inside(from) ? 1 : -1
    const aligned = Math.abs((from.x - x) * dz + (from.z - z) * dx) < 0.22
    const step = sign * (aligned ? 0.86 : -0.45)
    return new Vector3(x + dx * step, 0, z + dz * step)
  }
  return to
}

export function turnTo(from, yaw, pitch, target) {
  const dx = target.x - from.x,
    dz = target.z - from.z
  const angle = Math.atan2(-dx, -dz) - yaw
  const delta = Math.atan2(Math.sin(angle), Math.cos(angle))
  const tilt = Math.atan2(
    target.y - from.y - 0.18,
    Math.max(0.65, Math.hypot(dx, dz))
  )
  const duration = 0.46 + Math.abs(delta) * 0.23
  return (age) => {
    const t = Math.min(1, age / duration)
    const ease = t * t * (3 - 2 * t)
    return {
      yaw: yaw + delta * ease,
      pitch: pitch + (tilt - pitch) * ease,
      done: t === 1,
    }
  }
}

export function pawMarkers(root) {
  const nodes = Array.from(root.children)
  const point = new Vector3()
  let used = 0
  function place(camera, p, height, label = '', guide = false) {
    point.copy(p)
    point.y += height
    point.applyMatrix4(camera.matrixWorldInverse)
    const behind = point.z >= -0.01
    const left = point.x < 0
    point.applyMatrix4(camera.projectionMatrix)
    const edge = behind || Math.abs(point.x) > 0.88 || Math.abs(point.y) > 0.78
    if (edge && !guide) return
    const node = nodes[used++]
    const x = behind
      ? left
        ? 6
        : 94
      : Math.max(6, Math.min(94, 50 + point.x * 50))
    const y = behind ? 50 : Math.max(12, Math.min(84, 50 - point.y * 50))
    node.style.left = x + '%'
    node.style.top = y + '%'
    if (node.hidden) node.hidden = false
    const text = edge
      ? x < 12
        ? '←'
        : x > 88
        ? '→'
        : point.y > 0
        ? '↑'
        : '↓'
      : label
    if (node.lastElementChild.textContent !== text)
      node.lastElementChild.textContent = text
  }
  return {
    place,
    finish() {
      for (let i = used; i < nodes.length; i++)
        if (!nodes[i].hidden) nodes[i].hidden = true
      used = 0
    },
  }
}
