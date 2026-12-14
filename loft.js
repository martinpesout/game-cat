import { MathUtils, Vector3 } from 'three'
import { cottages } from './world.js'

export const baleHeight = 0.53
function block(x, z, w, d, y, h = 3) {
  return { x, z, w, d, y: y + h / 2, h, solid: true }
}
function loft(house, deck, foot, lip, landing, base, bales) {
  const [x, z, height, rise] = house
  const outside = foot.x !== lip.x
  const span = Math.min(2.16, ((height + rise - deck - 0.77) * 3) / rise)
  const walls = [
    block(x + 2, z + 0.64, 0.58, 0.58, deck),
    ...bales.map(([bx, bz, w, d, row = 0]) =>
      block(bx, bz, w, d, deck + row * baleHeight, baleHeight)
    ),
  ]
  for (const s of [-1, 1]) {
    walls.push(
      block(x + s * 4, z, 0.3, 6, deck),
      block(x, z + s * (span + 0.3), 8, 0.35, deck)
    )
  }
  if (!outside) walls.push(block(-7, -17.2, 1.04, 1.42, deck))
  return {
    x,
    z,
    height,
    rise,
    deck,
    foot,
    lip,
    landing,
    base,
    bales,
    walls,
    outside,
  }
}
export const cottageLoft = loft(
  cottages[0],
  3.14,
  new Vector3(-7, 0, -18.58),
  new Vector3(-7, 3.14, -17.22),
  new Vector3(-6, 3.14, -17.56),
  new Vector3(-6.34, 0, -18.99),
  [
    [-6.83, -20.28, 1.18, 0.67],
    [-5.59, -20.3, 1.18, 0.67],
    [-6.45, -20.29, 1.18, 0.67, 1],
    [-4.26, -17.64, 1.18, 0.67],
    [-3.02, -17.63, 1.18, 0.67],
    [-3.88, -17.64, 1.18, 0.67, 1],
    [-1.04, -19.87, 0.67, 1.18],
    [-3.46, -20.51, 1.18, 0.67],
  ]
)
export const gardenLoft = loft(
  cottages[3],
  3.26,
  new Vector3(-7.52, 0, -4),
  new Vector3(-9.57, 3.26, -4),
  new Vector3(-10.52, 3.26, -4),
  new Vector3(-6.69, 0, -4),
  [
    [-11.42, -5.22, 1.18, 0.67],
    [-12.68, -5.21, 1.18, 0.67],
    [-14.45, -2.83, 1.18, 0.67],
    [-15.72, -2.84, 1.18, 0.67],
    [-15.04, -2.83, 1.18, 0.67, 1],
    [-16.87, -4.76, 0.67, 1.18],
    [-14.73, -5.19, 1.18, 0.67],
    [-13.43, -4.6, 0.67, 1.18],
  ]
)
export const lofts = [cottageLoft, gardenLoft]
export const ladderBlocks = lofts.flatMap(({ foot, lip, deck, outside }) =>
  Array.from({ length: 12 }, (_, i) => {
    const p = foot.clone().lerp(lip, (i + 0.5) / 12)
    return block(
      p.x,
      p.z,
      outside ? 0.18 : 0.68,
      outside ? 0.68 : 0.15,
      p.y - deck / 24,
      deck / 12
    )
  })
)
export function loftAt(p) {
  return lofts.find(
    (l) => p.y >= l.deck && Math.abs(p.x - l.x) < 4 && Math.abs(p.z - l.z) < 3
  )
}
export function atLadder(p) {
  return lofts.find(
    (l) => p.distanceTo(l.landing) < 0.96 || p.distanceTo(l.foot) < 1.17
  )
}
export function climbPose(p, t, entry, exit, { foot, lip }) {
  if (t < 0.18) p.lerpVectors(entry, foot, MathUtils.smoothstep(t, 0, 0.18))
  else if (t < 0.8) p.lerpVectors(foot, lip, MathUtils.smoothstep(t, 0.18, 0.8))
  else p.lerpVectors(lip, exit, MathUtils.smoothstep(t, 0.8, 1))
}
