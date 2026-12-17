import { terrain, river } from './country.js'
import { Vector3 } from 'three'
import { cottages, random } from './world.js'

// Two staggered belts, with gaps for the roofs and the open hay loft.
export function villageGrove(branch, foliage) {
  const r = random(6793)
  const roots = []
  for (let i = 0; i < 72; i++) {
    const far = i >= 30
    const a = i * 2.4 + r() * 0.13
    const extra = (far ? 13 : 3) + r() * 6
    const x = Math.sin(a) * (14 + extra)
    const z = Math.cos(a) * (21 + extra)
    if (roots.some((p) => Math.hypot(p.x - x, p.z - z) < 3.8)) continue
    const upright = r() < 0.28
    const h = (upright ? 10 : 6) + r() * 5 + (far ? 1 : 0)
    const width = h * (upright ? 0.105 : 0.24)
    const clearance = width + 0.17 * h
    if (
      cottages.some(
        ([cx, cz]) =>
          Math.abs(x - cx) < 4.4 + clearance &&
          Math.abs(z - cz) < 3.5 + clearance,
      )
    )
      continue
    const bz = x > 18 && Math.abs(z + 3) < 2 ? -13 : z
    const bx = Math.abs(x - river(bz)) < 1.85 ? river(bz) + 2.35 : x
    const base = new Vector3(bx, terrain(bx, bz) - 0.1, bz)
    roots.push(base)
    const lean = r() * Math.PI * 2
    const copper = r() ** 2
    const density = 0.58 + 0.42 * r()
    const offset = (p, angle, reach, rise) =>
      new Vector3(
        p.x + Math.sin(angle) * reach,
        p.y + rise,
        p.z + Math.cos(angle) * reach,
      )
    let joint = offset(base, lean, h * 0.026, h * 0.26)
    branch(base, joint, h * 0.025)
    // Spiral tiers of forks. The broad crowns spread low, while tall
    // poplars carry shorter, more vertical boughs along the leader.
    for (let tier = 0; tier < 4; tier++) {
      const next = offset(joint, lean + tier * 1.9, h * 0.033, h * 0.16)
      branch(joint, next, h * (0.021 - 0.004 * tier))
      for (let j = 0; j < 3; j++) {
        const angle = lean + (tier * 3 + j) * 2.4 + r() * 0.45
        const reach = width * (0.72 + 0.36 * r()) * (1 - 0.055 * tier * tier)
        const start = joint.clone().lerp(next, j / 3)
        const fork = offset(start, angle, reach * 0.56, h * (0.06 + r() * 0.08))
        branch(start, fork, h * 0.009)
        for (let side = -1; side <= 1; side++) {
          const az = angle + side * 0.93
          const tip = offset(fork, az, reach * 0.58, h * (0.055 + 0.12 * r()))
          branch(fork, tip, h * 0.004)
          if (r() > density && side !== 0) continue
          const size = h * (upright ? 0.14 : 0.19) * (0.78 + 0.46 * r())
          for (let k = 0; k < (far ? 2 : 3); k++) {
            const light = 0.46 + tier * 0.12 + r() * 0.31
            foliage(
              r() < copper ? 'russet' : 'ochre',
              fork.clone().lerp(tip, 0.64 + r() * 0.4),
              size,
              size * 0.91,
              size,
              az + k * 2.35,
              0.32 + r() * 1.7,
              r() - 0.5,
              light,
            )
          }
        }
      }
      joint = next
    }
  }
  return roots
}
