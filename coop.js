import { boxes } from './world.js?story'

export const coop = boxes.find((b) => b.mat === 'coop')
const { x, z, w, d } = coop
const door = z - d / 2
export const inCoop = (p) =>
  Math.abs(p.x - x) < w / 2 && Math.abs(p.z - z) < d / 2 && p.y < 0.7
export const byCoop = (p) =>
  Math.abs(p.x - x) < 0.86 && Math.abs(p.z - z) < 1.17
export function coopFloor(px, pz) {
  if (Math.abs(px - x) < w / 2 && pz >= door && pz < z + d / 2) return 0.09
  if (Math.abs(px - x) < 0.26 && pz > door - 0.46 && pz < door)
    return 0.09 * (1 + (pz - door) / 0.46)
  return 0
}
const wall = (x, z, w, d) => ({ x, z, w, d, y: 0.54, h: 1.08 })
export const coopWalls = [wall(x, z + d / 2, w, 0.06)]
for (const side of [-1, 1]) {
  coopWalls.push(wall(x + (side * w) / 2, z, 0.06, d))
  coopWalls.push({
    x: x + side * 0.435,
    z: z + 0.09,
    w: 0.385,
    d: 0.5,
    y: 0.09,
    h: 0.18,
  })
  coopWalls.push(wall(x + (side * (w + 0.55)) / 4, door, (w - 0.55) / 2, 0.07))
}
// Lintel and ceiling keep even a running jump under the pitched roof.
coopWalls.push(
  { x, z: door, w: 0.55, d: 0.075, y: 0.85, h: 0.46 },
  { x, z, w, d, y: 0.89, h: 0.32 }
)
