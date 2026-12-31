import { MathUtils, Vector3 } from 'three'
import { bowl, groundAt, inHideaway } from './country.js?hideaways'
import { gardenBlocks } from './orbit.js?moments'
import { mouseHole } from './world.js?story'
import { pondRadius } from './pond-layout.js'
import { CONTACT_TIME } from './paws.js'

const { sin, cos, PI, abs } = Math
const { smoothstep, clamp } = MathUtils
export const farewellDuration = 3.56
const beats = [0.56, 0.78, 1.01, 1.4, 1.62, 1.86]
const lengths = {
  mouse: 0.54,
  farewell: farewellDuration,
  drink: 2.45,
  frog: 1.24,
  yarn: 0.62,
  door: 1.04,
  jump: 1.36,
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
      inHideaway(p)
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
  // Story endings have their own timing, independent of incidental shots.
  function farewell(time, mouse) {
    shot = { kind: 'farewell', time, mouse, held: new Set() }
    next = time + lengths.farewell + 2
  }
  function drink(time, sip) {
    shot = { kind: 'drink', time, sip, count: 0, held: new Set() }
  }
  function frog(time, camera, perch, insect) {
    if (shot) return false
    const direction = insect.clone().sub(perch).setY(0).normalize()
    const center = perch.clone().lerp(insect, .37)
    center.y = perch.y + .10
    const side = new Vector3(direction.z, 0, -direction.x)
    const back = center.clone().addScaledVector(direction, -.075)
    const left = back.clone().addScaledVector(side, .45)
    const right = back.clone().addScaledVector(side, -.45)
    if (pondRadius(left.x, left.z) > pondRadius(right.x, right.z)) side.negate()
    shot = {
      kind: 'frog',
      time,
      center,
      side,
      direction,
      held: new Set(),
      returnPosition: camera.position.clone(),
      returnQuaternion: camera.quaternion.clone(),
    }
    return true
  }
  function frame(time, camera, cat, p, speed, step, call, grounded, vy) {
    if (!shot) return false
    const { kind, facing, nearby, target, origin } = shot
    const t = time - shot.time
    if (kind === 'frog') {
      if (t >= lengths.frog) {
        camera.position.copy(shot.returnPosition)
        camera.quaternion.copy(shot.returnQuaternion)
        camera.updateMatrixWorld()
        cancel()
        return false
      }
      const dolly = smoothstep(t, 0, lengths.frog)
      const width = Math.max(1, .94 / camera.aspect)
      camera.position
        .copy(shot.center)
        .addScaledVector(shot.side, (.52 - .045 * dolly) * width)
        .addScaledVector(shot.direction, -.075 + .03 * dolly)
      camera.position.y += .065
      camera.lookAt(shot.center)
      camera.updateMatrixWorld()
      return true
    }
    const jumping = kind === 'jump'
    // A short jump can touch the beam before dropping to the path.
    if (jumping) {
      if (grounded) shot.touchdown ??= t
      else shot.touchdown = null
    }
    const sinceContact = t - (shot.touchdown ?? Infinity)
    if (
      t >= lengths[kind] ||
      sinceContact >= 0.18 ||
      (kind !== 'farewell' && inHideaway(p))
    ) {
      cancel()
      return false
    }
    if (kind === 'drink') {
      // Six laps with a short pause to swallow. Use the same contacts
      // for tongue extension, sound and the rings on the milk.
      const dip = smoothstep(t, 0.02, 0.45) - smoothstep(t, 1.97, 2.4)
      let lap = 0
      for (const beat of beats)
        lap = Math.max(lap, 1 - smoothstep(Math.abs(t - beat), 0.012, 0.1))
      if (t >= beats[shot.count]) {
        shot.count++
        shot.sip()
      }
      cat.root.visible = true
      cat.root.position.set(bowl.x, 0.009, bowl.z - 0.39)
      cat.root.rotation.y = 0
      cat.animate(time, 0, 0, true, 0, -1, 0, { dip, lap })
      const radius = Math.max(1, 0.86 / camera.aspect)
      camera.position.set(bowl.x - 0.56 * radius, 0.276, bowl.z + 0.18 * radius)
      camera.lookAt(bowl.x, 0.212, bowl.z - 0.135)
      camera.updateMatrixWorld()
      return true
    }
    if (kind === 'farewell') {
      // Follow the dash from the stove side, then hold the opening in
      // frame through the empty beat, peek and retreat.
      const { x, z } = mouseHole
      const dolly = smoothstep(t, 0.21, 2.12)
      const focus = smoothstep(t, 0.43, 1.04)
      const distance = (2.12 - 1.44 * dolly) * Math.max(1, 0.76 / camera.aspect)
      camera.position.set(
        x + distance,
        0.46 - 0.285 * dolly,
        z - 0.73 + 0.81 * dolly
      )
      camera.lookAt(MathUtils.lerp(shot.mouse.x, x + 0.06, focus), 0.144, z)
      camera.updateMatrixWorld()
      return true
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
    const radius = jumping
      ? 1.37 * Math.max(1, 0.85 / camera.aspect)
      : (detail ? 0.55 : target ? 1.02 : 1.28) * Math.max(1, 1 / camera.aspect)
    // Pan from beside the obstacle. Keep the horizon steady so the
    // kitten travels through the frame instead of carrying the camera.
    if (jumping) {
      center.y = origin.y + 0.55 + 0.39 * (p.y - origin.y)
      center.addScaledVector(forward, 0.09)
    }
    function place(side) {
      if (door) {
        eye.set(-4.69, 0.42, Math.min(-17.55, p.z - 1.05))
      } else if (jumping) {
        eye
          .copy(origin)
          .lerp(p, 0.35)
          .addScaledVector(forward, 0.36)
          .addScaledVector(new Vector3(forward.z, 0, -forward.x), side * radius)
        eye.y = origin.y + 1.44
      } else {
        const a = facing + side * (detail ? 1.25 : 1.54)
        eye.copy(center).addScaledVector(new Vector3(sin(a), 0, cos(a)), radius)
        eye.y += detail ? 0.14 : 0.24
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
    const air = jumping && !grounded ? smoothstep(p.y - origin.y, 0, 0.48) : 0
    const descent = jumping ? smoothstep(-(vy ?? 0), -2.7, 2.7) : 0
    const stride = Math.min(1, speed) * sin(step * 1.6) * (1 - air) * (1 - hit)
    const landing = jumping
      ? smoothstep(sinceContact, 0, 0.06) - smoothstep(sinceContact, 0.06, 0.18)
      : kind === 'leaves' || kind === 'splash'
      ? 1 - smoothstep(t, 0.055, 0.35)
      : 0
    cat.root.visible = true
    cat.root.position.copy(body)
    cat.root.rotation.y = facing
    cat.animate(time, 0, 0, true, call, -1, 0, {
      air,
      descent,
      stride: jumping ? stride * smoothstep(sinceContact, 0.06, 0.18) : stride,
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
    farewell,
    frog,
    get watchingFrog() {
      return shot?.kind === 'frog'
    },
    drink,
    get drinking() {
      return shot?.kind === 'drink'
    },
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
      if (
        !shot ||
        shot.kind === 'door' ||
        shot.kind === 'farewell' ||
        shot.kind === 'drink' ||
        shot.kind === 'frog'
      )
        return 1
      return shot.kind === 'jump' ? 0.84 : 0.58
    },
  }
}
