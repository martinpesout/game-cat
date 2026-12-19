import { terrain } from './country.js'
import { Vector3 } from 'three'
const { cos, sin, PI, atan2, abs, min, max } = Math
export const tree = new Vector3(26, terrain(26, 3.8), 3.8)
export const radial = (a, r, y) =>
  new Vector3(tree.x + r * sin(a), tree.y + y, tree.z + r * cos(a))
export const angle = (p) => atan2(p.x - tree.x, p.z - tree.z)
export const wrap = (a) => atan2(sin(a), cos(a))
export const nearTree = (p) =>
  p.distanceTo(tree) < 1.17 && Math.abs(p.y - terrain(p.x, p.z)) < 0.2
export const radius = (h) => 0.414 - 0.031 * h
// The same centre lines drive the bark mesh, paws, nuts and landing checks.
export const limbs = [
  [-1.22, 1.52, 2.54, 0.41],
  [2.67, 2.72, 2.32, -0.34],
  [0.64, 4.02, 2.42, 0.33],
  [-2.08, 1.97, 2.12, -0.33],
].map(([a, h, length, bend], i) => ({
  a,
  h,
  length,
  point(t) {
    const u = t / length
    return radial(
      a + bend * u * 0.34 * sin(PI * u),
      t,
      h + 0.24 * u + 0.12 * u * u + 0.058 * sin(6 * u + i)
    )
  },
  width(t) {
    return 0.198 - (0.097 * t) / length
  },
}))
export const nutLanes = [0, 3, 2]
export const nuts = nutLanes.map((i) => limbs[i].point(limbs[i].length - 0.32))
export const top = 4.46
const clamp = (x, l, h) => min(h, max(l, x))
export function treeInput(key) {
  return {
    forward: (key('KeyW') || key('ArrowUp')) - (key('KeyS') || key('ArrowDown')),
    side: (key('KeyD') || key('ArrowRight')) - (key('KeyA') || key('ArrowLeft')),
  }
}

export function climber() {
  let lane = -1,
    height = 0,
    az = 0,
    d = 0,
    flight = null,
    active = false,
    phase = 0,
    lock = false

  // Keep a shoulder-width corridor alongside each fork. Both lower limbs
  // share a crotch so the kitten goes around the outside of the pair.
  function steer() {
    for (const [a, low, high, span] of [
      [-1.65, 1.52, 1.97, 1.32],
      [2.67, 2.72, 2.72, 1.0],
      [0.64, 4.02, 4.02, 1.05],
    ]) {
      const t = clamp(
        1 - max(low - height - 0.42, height - high - 0.37, 0) / 0.53,
        0,
        1
      )
      const limit = span * t * t * (3 - 2 * t),
        delta = wrap(az - a)
      if (abs(delta) < limit) az = wrap(a + (delta < 0 ? -limit : limit))
    }
  }
  function target() {
    if (lane < 0) return radial(az, radius(height) + 0.023, height)
    return limbs[lane].point(d)
  }
  function leap(p, to, seconds, arc) {
    flight = {
      from: p.clone(),
      to,
      seconds,
      arc,
      age: 0,
      heading: atan2(to.x - p.x, to.z - p.z),
    }
  }
  function start(p) {
    active = true
    az = angle(p)
    lane = -1
    height = 0.59
    phase = 0
    leap(p, target(), 0.46, 0.17)
  }
  function exit(p) {
    lane = -1
    height = 0
    const ground = radial(az, 0.87, 0)
    ground.y = terrain(ground.x, ground.z)
    leap(p, ground, 0.48, 0.12)
  }
  function options(p) {
    if (!active || flight) return []
    if (lane < 0) {
      return limbs
        .flatMap((b, i) =>
          abs(height - b.h) < 0.46 && abs(wrap(az - b.a)) < 1.4
            ? [{ i, p: b.point(0.93), d: 0.93 }]
            : []
        )
        .sort((a, b) => a.p.distanceToSquared(p) - b.p.distanceToSquared(p))
    }
    const i = lane === 0 ? 3 : lane === 3 ? 0 : -1
    if (i >= 0 && d >= 1.12 && d < 2.12) {
      const q = limbs[i].point(1.43)
      if (q.distanceTo(p) < 1.86) return [{ i, p: q, d: 1.43 }]
    }
    return []
  }
  function jump(p) {
    const dest = options(p)[0]
    if (!dest) return false
    lane = dest.i
    d = dest.d
    leap(p, dest.p, 0.55, 0.31)
    return true
  }
  function move(p, dt, forward, side) {
    if (!active) return
    if (flight) {
      const f = flight
      const t = min(1, (f.age += dt) / f.seconds)
      p.lerpVectors(f.from, f.to, t)
      p.y += 4 * f.arc * t * (1 - t)
      if (t === 1) {
        flight = null
        active = height > 0
        lock = forward < 0 && lane >= 0
      }
      return
    }
    // A held back key during a jump should not immediately undo it.
    if (lock && forward < 0) return
    lock = false
    const old = target()
    if (lane < 0) {
      az = wrap(az + side * dt * 1.86)
      height = clamp(height + forward * dt * 0.86, 0.35, top)
      steer()
      if (height <= 0.35 && forward < 0) {
        exit(p)
        return
      }
    } else {
      const b = limbs[lane]
      d = clamp(d + forward * dt * 0.84, 0.71, b.length - 0.72)
      if (d <= 0.71 && forward < 0) {
        height = b.h
        az = b.a
        lane = -1
        steer()
        leap(p, target(), 0.36, 0.1)
        return
      }
    }
    p.copy(target())
    phase += p.distanceTo(old) * 13 * (forward < 0 ? -1 : 1)
  }
  return {
    start,
    move,
    options,
    jump,
    get active() {
      return active
    },
    get lane() {
      return lane
    },
    get phase() {
      return phase
    },
    get flight() {
      return flight
    },
    get height() {
      return height
    },
    get az() {
      return az
    },
  }
}
