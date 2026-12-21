import * as T from 'three'
import { createMouse } from './mouse.js?eyes'
import { coat } from './coat.js'

const { sin, cos } = Math
function silver(t, a) {
  const y = sin(a)
  return new T.Color(0x524c4a)
    .lerp(new T.Color(0x948e88), 1 - Math.max(0, y))
    .lerp(
      new T.Color(0xffefd7),
      T.MathUtils.smoothstep(-y + 0.04 * sin(t * 14 + a * 7), 0.12, 0.42)
    )
}
function tail(root) {
  const plume = new T.Group()
  root.add(plume)
  coat(
    plume,
    [
      [-0.45, 0.097, 0, 0],
      [-0.4, 0.086, 0.038, 0.036],
      [-0.33, 0.068, 0.052, 0.054],
      [-0.22, 0.044, 0.041, 0.039],
      [-0.12, 0.056, 0.031, 0.034],
      [-0.05, 0.075, 0.025, 0.024],
      [0.02, 0.09, 0, 0],
    ],
    1,
    9800,
    false,
    (t, a) =>
      new T.Color(0x6a6060).lerp(
        new T.Color(0xb8afa7),
        0.27 + 0.24 * sin(a) + t * 0.29
      )
  )
  plume.position.z = -0.158
  return (t, phase, run, jump, bob) => {
    plume.position.y = bob
    plume.rotation.set(
      0.035 + 0.19 * run + 0.06 * sin(phase) * run,
      0.3 + 0.22 * sin(1.53 * t) + 0.18 * run * sin(phase * 0.5),
      0
    )
  }
}
export function dormouse() {
  const animal = createMouse({
    body: silver,
    tail,
    face: (t, a) => {
      const mask = Math.exp(-((t - 0.57) ** 2 * 64 + (sin(a) - 0.35) ** 2 * 14))
      return silver(t, a).lerp(new T.Color(0x1d1719), Math.min(1, mask * 1.35))
    },
  })
  animal.root.scale.set(0.56, 0.54, 0.49)
  animal.head.scale.set(1.08, 1.08, 0.82)
  return animal
}
