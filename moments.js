import { MathUtils, Vector3 } from 'three'
import { groundAt, insideCarton } from './country.js'
import { gardenBlocks } from './orbit.js?moments'
import { CONTACT_TIME } from './paws.js'

const { sin, cos, PI, abs } = Math
const { smoothstep, clamp } = MathUtils
const lengths = {
  mouse: 0.54,
  yarn: 0.62,
  door: 1.04,
  jump: 0.78,
  leaves: 0.49,
  splash: 0.49,
}

function clear(from, to, nearby) {
  for (let i = 1; i <= 16; i++) {
    const u = i / 16,
      x = from.x + (to.x - from.x) * u,
      y = from.y + (to.y - from.y) * u,
      z = from.z + (to.z - from.z) * u
    if (
      y < groundAt(x, z) + 0.065 ||
      nearby.some(
        (b) =>
          abs(x - b.x) < b.w / 2 + 0.065 &&
          abs(y - b.y) < b.h / 2 + 0.05 &&
          abs(z - b.z) < b.d / 2 + 0.065
      )
    )
      return false
  }
  return true
}

export function moments() {
  let shot = null,
    next = 0
  const repeat = new Map()
  const cancel = () => {
    shot = null
  }
  function start(kind, time, p, yaw, target, keys = []) {
    if (
      shot ||
      time < next ||
      time < (repeat.get(kind) ?? 0) ||
      insideCarton(p)
    )
      return
    const facing = target
      ? Math.atan2(target.x - p.x, target.z - p.z)
      : yaw + PI
    const nearby = gardenBlocks.filter(
      (b) =>
        b.solid && abs(p.x - b.x) < b.w / 2 + 4 && abs(p.z - b.z) < b.d / 2 + 4
    )
    shot = {
      kind,
      time,
      facing,
      nearby,
      target: target?.clone(),
      side: 0,
      origin: p.clone(),
      held: new Set(keys),
    }
  }
  function frame(time, camera, cat, p, speed, step, call) {
    if (!shot) return false
    const { kind, facing, nearby, target, origin } = shot
    const t = time - shot.time
    if (t >= lengths[kind] || insideCarton(p)) {
      cancel()
      return false
    }
    const door = kind === 'door',
      detail = kind === 'yarn'
    const forward = new Vector3(sin(facing), 0, cos(facing))
    const body = p.clone()
    const hit = target
      ? smoothstep(t, 0, CONTACT_TIME) - smoothstep(t, CONTACT_TIME, 0.46)
      : 0
    if (target) {
      const offset = clamp(
        forward.dot(target.clone().sub(p)) - 0.49,
        -0.14,
        0.32
      )
      body.addScaledVector(forward, offset * hit)
    }
    const center = body
      .clone()
      .addScaledVector(forward, detail ? 0.37 : target ? 0.23 : 0)
    center.y += detail ? 0.135 : target ? 0.22 : 0.29
    const eye = new Vector3()
    const radius =
      kind === 'jump'
        ? 0.875
        : (detail ? 0.55 : target ? 1.02 : 1.28) *
          Math.max(1, 1 / camera.aspect)
    function place(side) {
      if (door) {
        eye.set(-4.69, 0.42, Math.min(-17.55, p.z - 1.05))
      } else {
        const a = facing + side * (detail ? 1.25 : 1.54)
        eye.copy(center).addScaledVector(new Vector3(sin(a), 0, cos(a)), radius)
        eye.y += detail
          ? 0.14
          : kind === 'jump'
          ? 0.35 - 0.39 * (p.y - origin.y)
          : 0.24
      }
      return (
        clear(center, eye, nearby) &&
        clear(body.clone().add(new Vector3(0, 0.27, 0)), center, nearby)
      )
    }
    if (!shot.side) {
      shot.side = place(1) ? 1 : place(-1) ? -1 : 0
      if (!shot.side) {
        cancel()
        return false
      }
      next = time + 8
      repeat.set(kind, time + 38)
    } else if (!place(shot.side)) {
      cancel()
      return false
    }
    const air = kind === 'jump' ? clamp((p.y - origin.y) * 2, 0, 1) : 0
    const stride = Math.min(1, speed) * sin(step * 1.6) * (1 - air) * (1 - hit)
    const landing =
      kind === 'leaves' || kind === 'splash'
        ? 1 - smoothstep(t, 0.055, 0.35)
        : 0
    cat.root.visible = true
    cat.root.position.copy(body)
    cat.root.rotation.y = facing
    cat.animate(time, 0, 0, true, call, -1, 0, {
      air,
      stride,
      swat: hit,
      landing,
    })
    camera.position.copy(eye)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    return true
  }
  return {
    start,
    frame,
    cancel,
    reset() {
      cancel()
      next = 0
      repeat.clear()
    },
    get active() {
      return !!shot
    },
    // Preserve the approach to a jump or doorway. New directions take effect
    // on return to first person, and releasing a key always stops movement.
    held(key, keys) {
      return keys.has(key) && (!shot || shot.held.has(key))
    },
    get rate() {
      return !shot || shot.kind === 'door' ? 1 : 0.58
    },
  }
}
