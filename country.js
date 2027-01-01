import { willowSites } from './willow-sites.js'
import { pond, pondRadius } from './pond-layout.js'
import { hayShelter,barn } from './hay-shelter.js'
import { coop, inCoop } from './coop.js'
import { sluice, hatch } from './mill-story.js'
import { cottageLoft, gardenLoft } from './loft.js?hay'
import { path, gardenRoute } from './world.js?story'
const { sin, cos, abs, min, max } = Math
function ease(t) {
  t = min(1, max(0, t))
  return t * t * (3 - 2 * t)
}
export const meadowEnd = 70.7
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
      4.2 * ease((x - 42) / 11) -
      3 * ease((x - 54) / 8) + 4 * ease((x - 62) / 9) -
      4 * ease((x - 71) / 6)
function naturalGround(x, z) {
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
  if (abs(x-54)<.2 && (z<.24 || z>2.76)) return false
  if (x > 56 && pondRadius(x, z) < .96) return false
  if (x > meadowEnd || z < -9 || z > 10.9) return false
  if (z > 0.64 && z < 5.4 && x > 18.04 && x < 19.29) return false
  if (abs(x - river(z)) < 1.32 && !bridge(x, z)) return false
  if (x >= 29.8 && x <= 38.2 && z >= 0.8 && z <= 7.2) return false
  return true
}
// The first three indices are also used by existing player saves.
export const leafSites = [
  ...gardenRoute.filter((stop) => stop[2] === 'leaves'),
  [-3.4, 12.4],
  [4.4, 4.35],
  [5, -6.6],
]
// x, floor, z, half width, half depth, rim height, type, camera side.
// Order is the bit order in album.hideaway. The chick sleeps on the right.
export const hideaways = [
  [-6.58, 0, -14.02, .32, .28, .295, 'apple', 1],
  [-1.42, 0, -17.24, .33, .29, .33, 'linen', -1],
  [-1.54, cottageLoft.deck, -17.85, .36, .29, .26, 'case', -1],
  [-13.48, gardenLoft.deck, -2.91, .34, .31, .23, 'hay', -1],
  [coop.x - .42, .18, coop.z + .09, .18, .24, .08, 'coop', 0],
]
export function nearbyHideaway(p, yaw) {
  return hideaways.findIndex(([x,y,z,w,d,h,kind,side]) => {
    if (kind === 'coop') return inCoop(p) && p.y < .21
    const dx = p.x-x, dz = p.z-z, dist = Math.hypot(dx,dz)
    return abs(p.y-y) < .1 && dist <= 1.07 &&
      (dx*sin(yaw)+dz*cos(yaw)) > dist*.35 &&
      (kind !== 'case' || dz * side > -.02)
  })
}
const groundHides = hideaways.filter(([, y]) => y === 0)
export function hideawayClearance(x, z) {
  let distance = Infinity
  for (const [cx, , cz, w, d] of groundHides) {
    const dx = abs(x - cx) - w - .03,
      dz = abs(z - cz) - d - .03
    if (dx < distance && dz < distance)
      distance = Math.min(distance, Math.hypot(max(0, dx), max(0, dz)))
  }
  return distance
}
export const puddle = {
  x: path(10),
  z: 10,
  y: 0,
  rx: 0.76,
  rz: 0.38,
  depth: 0.013,
}
function lanePool(x, offset, rx, rz) {
  const z = lane(x) + offset
  return { x, z, y: naturalGround(x, z) - 0.025, rx, rz, depth: 0.023 }
}
export const puddles = [
  puddle,
  lanePool(43.9, 0.08, 1.06, 0.65),
  lanePool(51.5, -0.07, 0.8, 0.51),
]
export function shore(a) {
  return 1 + 0.059 * sin(3 * a) + 0.045 * cos(5 * a) + 0.022 * sin(9 * a)
}
export function poolRadius(pool, x, z) {
  const u = (x - pool.x) / pool.rx,
    v = (z - pool.z) / pool.rz
  return Math.hypot(u, v) / shore(Math.atan2(v, u))
}
export function terrain(x, z) {
  const y = naturalGround(x, z)
  if (x > 56 && z > 3) {
    const radius = pondRadius(x, z)
    if (radius < 1.27) {
      const bank = pond.y + (radius < 1
        ? -.56 * ease((1 - radius) / .48)
        : .29 * ease((radius - 1) / .22))
      return bank + (y - bank) * ease((radius - 1.11) / .16)
    }
  }
  if (x > 54 && x < 60 && z < -1.5) {
    const d=max(abs(x-barn.x)-1.6,abs(z-barn.z)-1.2)
    if(d<.9)return barn.y+(y-barn.y)*ease(d/.9)
  }
  if (x < 41 || Math.abs(z) > 5) return y
  // A level basin keeps the water horizontal even on the sloping lane.
  for (const pool of puddles) {
    if (Math.abs(x - pool.x) > 2.8) continue
    const radius = poolRadius(pool, x, z)
    if (radius < 2.4) return pool.y + (y - pool.y) * ease((radius - 1.3) / 1.1)
  }
  return y
}
export const rope = { x: 26.24, y: 0.98, z: -6 }
export const bed = { x: -2.96, z: -17.04, height: 0.085 }
export const bowl = { x: bed.x - 0.79, z: bed.z - 0.16 }
export const resting = (p) =>
  p.y < 0.15 && Math.hypot((p.x - bed.x) / 0.52, (p.z - bed.z) / 0.44) < 1
export const inHideaway = (p) => hideawayIndex(p) >= 0
export const hideawayIndex = (p) =>
  hideaways.findIndex(
    ([x, y, z, w, d]) =>
      abs(p.y - y) < .07 && abs(p.x - x) < w && abs(p.z - z) < d
  )
export const boundaries = []
function block(x, y, z, w, h, d) {
  boundaries.push({ x, y: y + h / 2, z, w, h, d, solid: true })
}
block(sluice.x+.14,0,sluice.z,.18,.94,.18)
block(hatch.x,0,hatch.z,1.1,.55,.18)
block(spruce.x, terrain(spruce.x, spruce.z) - 0.2, spruce.z, 0.52, 12, 0.52)
// Same trunk centres for the renderer and collisions, including the distant bend.
hayShelter(null,block)
block(barn.x,barn.y,barn.z-1.15,2.88,1.84,.05)
export const logs=[[55.6,8.75,2.4],[62.6,-4.4,2.8],[66.7,-6.8,2.1]]
for(const [x,z,len] of logs) block(x,terrain(x,z)-.1,z,len,.44,.38)
export const woodland = [
 [55.8,-7,1],[55.6,6.2,.83],[60,-4.5,.86],[58,10.35,1.08],[61,-3.18,1.12],
 [62,-6.7,1],[63.2,11.3,.81],[65.45,-2.16,.92],[66,-4.2,1.05],
 [69,8.6,1.15],[68,-1.7,.96],[69,-8,1.08],[70,5.1,.84],[70.3,-4.3,.77],
 [72.4,.1,.84],[73,6.2,1],[74,-5,1.18],[76,2.1,1.12],[77,-2.8,.95]
]
for (const { x, z, trunk } of willowSites) block(x, terrain(x,z)-.15, z, trunk, 3.4, trunk)
for(const [x,z,s] of woodland)block(x,terrain(x,z)-.35,z,.63*s,12*s,.63*s)
for (const [x, z] of hives) block(x, terrain(x, z) - 0.14, z, 0.66, 1.33, 0.78)
for (const [x, y, z, w, d, h, kind] of hideaways) {
  if (kind === 'coop') continue // Already part of coopWalls.
  for (const s of [-1, 1]) {
    block(x + s*w, y, z, .022, h, d*2)
    block(x, y, z + s*d, w*2, kind === 'case' && s > 0 ? .78 : h, .022)
  }
}
block(bowl.x, 0, bowl.z, 0.32, 0.11, 0.32)
for (const z of [-10, 6]) block(13.56, 0, z, 8.15, 4, 6.17)
for (const s of [-1, 1]) {
  block(26 + s * 1.14, 0.55, -6, 0.24, 3, 2.52)
  block(26 + s * 0.86, 0.55, -4.86, 0.8, 3, 0.24)
  block(19.75, 0, -2 + s * 1.02, 4.14, 1.04, 0.1)
}
// The hanging bells project from the west wall, towards the footbridge.
export const chimes = { x: 24.54, y: 0.96, z: -6 }
block(chimes.x + 0.045, 0.55, chimes.z, 0.29, 0.94, 1.04)
block(26, 0.55, -7.14, 2.5, 3, 0.24)

// Front rail of the feeder, just inside the loose pickets.
export const feeder = {x: 7.12, y:.97, z:-6.94}
block(feeder.x,0,feeder.z-.18,.14,1,.14)
export function byFeeder(p) {
  return p.y<.35 && Math.hypot(p.x-feeder.x,p.z-feeder.z+.1)<1.65
}
