import { MathUtils } from 'three'

const { smoothstep, clamp, lerp } = MathUtils

// Local time starts when the idle camera takes over, 12 seconds into the pause.
export function idleRoutine(random = Math.random) {
  const turn = random() < 0.5 ? 1 : -1
  const look = 3 + random() * 2
  const sit = 10 + random() * 3
  const wash = 16 + random() * 4
  const stretch = 27 + random() * 4
  const yawn = stretch + (random() < 0.5 ? -2.6 : 2.8)
  const rest = 40 + random() * 5
  const sleep = 54 + random() * 7
  let gaze = 0,
    tilt = 0
  return (t, origin, facing, flock, dt) => {
    const ease = (start, length) => smoothstep(t, start, start + length)
    const attention = ease(look, 1.3) - ease(sit, 1.6)
    let target = turn * 0.48 * Math.cos((t - look) * 0.68),
      pitch = 0
    if (attention > 0) {
      let nearest = 4
      for (const { position: p } of flock) {
        const x = p.x - origin.x,
          z = p.z - origin.z
        const d = Math.hypot(x, z)
        const a = Math.atan2(x, z) - facing
        if (d >= nearest || Math.cos(a) < 0.35 || Math.abs(p.y - origin.y) > 2)
          continue
        nearest = d
        target = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.72, 0.72)
        pitch = clamp(Math.atan2(origin.y + 0.34 - p.y, d), -0.45, 0.26)
      }
    }
    const follow = 1 - Math.exp(-dt * 5)
    gaze = lerp(gaze, target, follow)
    tilt = lerp(tilt, pitch, follow)
    const nap = ease(rest, 2.4)
    return {
      attention,
      gaze,
      tilt,
      sit: ease(sit, 1.15) * (1 - ease(stretch - 1.6, 1.3)),
      wash: t >= wash && t < wash + 3.16 ? t - wash : -1,
      stretch: ease(stretch, 1.3) - ease(stretch + 2.2, 1.3),
      yawn: ease(yawn, 0.88) - ease(yawn + 1.26, 0.73),
      nap,
      sleep: ease(sleep - 3, 3),
    }
  }
}
