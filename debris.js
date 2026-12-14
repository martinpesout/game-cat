import { pitDistance } from './pit.js?stone'
import { random, path } from './world.js'
const r = random(320)
const leaves = [],
  grass = []
for (let i = 0; i < 2400; i++) {
  const x = r() * 18 - 9,
    z = r() * 30 - 15
  if (Math.abs(x - path(z)) > 1.04 || r() < 0.32)
    leaves.push([x, z, 0.075 + r() * 0.13, r() * 6.28, r()])
}
for (let i = 0; i < 13000; i++) {
  const x = r() * 18 - 9,
    z = r() * 30 - 15
  const verge = Math.abs(x - path(z)) - 1
  if (verge < -0.04) continue
  const patch =
    0.5 + 0.24 * Math.sin(x * 3 + Math.sin(z * 2)) + 0.23 * Math.cos(z * 4 - x)
  const tall = 0.085 + 0.1 * patch + 0.105 * r() ** 4
  const chick = Math.hypot(x - 1.34, z - 11.44) < 0.94
  const size = chick
    ? 0.048 + r() * 0.035
    : tall * Math.min(1, 0.51 + verge * 2.2)
  grass.push([x, z, size, r() * 6.28, r()])
}
const clear = ([x, z]) => pitDistance(x, z) > 0.68
postMessage({ leaves: leaves.filter(clear), grass: grass.filter(clear) })
