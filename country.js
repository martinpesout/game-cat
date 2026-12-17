import { cottageLoft, gardenLoft } from './loft.js?hay'
import { path } from './world.js?story'
const { sin, cos, abs, min, max } = Math
function ease(t) {
  t = min(1, max(0, t))
  return t * t * (3 - 2 * t)
}
export const meadowEnd = 53.7
export const spruce = { x: 45, z: 2.6 }
export const hives = [
  [43, -6.3],
  [44.25, -6.5],
  [45.5, -6.45],
  [46.75, -6.2],
]
export const gateZ = -4,
  bridgeZ = -2
export const river = (z) =>
  19.75 + 0.48 * sin(0.36 * z) - 0.84 * ease((z - 1) / 4)
export const lane = (x) =>
  x < 18
    ? -4 + 2 * ease((x - 9) / 9)
    : x < 22
    ? -2
    : -2 +
      2.6 * ease((x - 22) / 10) -
      3.3 * ease((x - 31) / 10) +
      4.2 * ease((x - 42) / 11)
export function terrain(x, z) {
  const hills =
    ease((x - 21) / 5) *
    (0.64 +
      0.36 * sin(x * 0.53 + z * 0.13) +
      0.29 * cos(z * 0.65) +
      0.18 * sin(z * 0.95 - x * 0.32))
  const level = max(
    1 - ease((Math.hypot(x - 26, z + 6) - 2) / 2),
    1 - ease((Math.hypot(x - 34, z - 3) - 4) / 2)
  )
  const bank = abs(x - river(z))
  const bed =
    hills * (1 - level) + 0.55 * level - 0.63 * (1 - ease((bank - 0.76) / 0.72))
  // Cut the side channel through the inside of the bend.
  const race =
    ease((z - 0.62) / 0.78) *
    (1 - ease((z - 5.3) / 0.6)) *
    (1 - ease((abs(x - 18.74) - 0.44) / 0.28))
  return race > 0 ? min(bed, -0.42 * race) : bed
}
export function bridge(x, z) {
  return x >= 17.7 && x <= 21.8 && abs(z - bridgeZ) < 1.07
}
export function groundAt(x, z) {
  return bridge(x, z)
    ? 0.065 + 0.12 * sin((Math.PI * (x - 17.7)) / 4.1)
    : terrain(x, z)
}
export function accessible(x, z) {
  if (x <= 8.62) return true
  if (x < 9.5) return abs(z - gateZ) < 0.235
  if (x > meadowEnd || z < -9 || z > 10.9) return false
  if (z > 0.64 && z < 5.4 && x > 18.04 && x < 19.29) return false
  if (abs(x - river(z)) < 1.32 && !bridge(x, z)) return false
  if (x >= 29.8 && x <= 38.2 && z >= 0.8 && z <= 7.2) return false
  return true
}
export const cartons = [
  [-6.58, 0, -14.02],
  [-1.42, 0, -17.24],
  [-1.54, cottageLoft.deck, -17.85],
  [-13.1, gardenLoft.deck, -2.75],
  [15, 0, 1.98],
]
export const puddle = { x: path(10), z: 10, rx: 0.76, rz: 0.38 }
export const rope = { x: 26, y: 0.98, z: -6 }
export const resting = (p) =>
  p.y < 0.15 && Math.hypot(p.x + 6.32, p.z + 19.82) < 1.02
export const insideCarton = (p) =>
  cartons.some(
    ([x, y, z]) =>
      Math.abs(p.y - y) < 0.12 && abs(p.x - x) < 0.4 && abs(p.z - z) < 0.34
  )
export const boundaries = []
function block(x, y, z, w, h, d) {
  boundaries.push({ x, y: y + h / 2, z, w, h, d, solid: true })
}
block(spruce.x, terrain(spruce.x, spruce.z) - 0.2, spruce.z, 0.52, 12, 0.52)
for (const [x, z] of hives) block(x, terrain(x, z) - 0.14, z, 0.66, 1.33, 0.78)
for (const [x, y, z] of cartons) {
  for (const s of [-1, 1]) {
    block(x + s * 0.4, y, z, 0.022, 0.44, 0.69)
    block(x, y, z + s * 0.34, 0.82, 0.44, 0.022)
  }
}
for (const z of [-10, 6]) block(13.56, 0, z, 8.15, 4, 6.17)
for (const s of [-1, 1]) {
  block(26 + s * 1.14, 0.55, -6, 0.24, 3, 2.52)
  block(26 + s * 0.86, 0.55, -4.86, 0.8, 3, 0.24)
  block(19.75, 0, -2 + s * 1.02, 4.14, 1.04, 0.1)
}
block(26, 0.55, -7.14, 2.5, 3, 0.24)
