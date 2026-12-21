import * as T from 'three'
import { random } from './world.js'

const ease = (t) => T.MathUtils.smoothstep(t, 0, 1)
export const looseNut = new T.Vector3(1.09, 0.027, 1.63)

// A shallow grain bin, sliding gate and inclined screen. Only the nut is
// too large to fall through the bars into the receiving hopper.
export function sieve(scene, box, wood, dark, iron, nut) {
  const rand = random(844)
  const x = 1.04
  for (const sign of [-1, 1]) {
    box(wood, x + sign * 0.21, 0.336, 0.985, 0.032, 0.4, 0.26)
    box(dark, x + sign * 0.19, 0.112, 1.168, 0.035, 0.15, 0.44, 0.32)
    box(wood, x + sign * 0.176, 0.078, 1.18, 0.025, 0.156, 0.34)
    for (const z of [0.94, 1.06])
      box(iron, x + sign * 0.183, 0.44, z, 0.023, 0.02, 0.02)
  }
  box(dark, x, 0.35, 0.9, 0.42, 0.35, 0.023)
  box(wood, x, 0.343, 1.1, 0.42, 0.163, 0.023)
  box(dark, x, 0.181, 0.984, 0.4, 0.037, 0.19)
  box(dark, x, 0.027, 1.18, 0.34, 0.03, 0.34)
  box(dark, x, 0.065, 1.34, 0.36, 0.13, 0.025)
  for (let i = -9; i <= 9; i++)
    box(iron, x + i * 0.018, 0.16, 1.185, 0.007, 0.008, 0.45, 0.32)
  const gate = new T.Mesh(new T.BoxGeometry(0.4, 0.062, 0.025), wood)
  gate.position.set(x, 0.197, 1.096)
  scene.add(gate)
  const wheat = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshStandardMaterial({ roughness: 0.8 }),
    1400
  )
  const temp = new T.Object3D()
  wheat.frustumCulled = false
  scene.add(wheat)
  const grains = Array.from({ length: wheat.count }, (_, i) => {
    wheat.setColorAt(
      i,
      new T.Color().setHSL(
        0.087 + 0.026 * rand(),
        0.48 + 0.23 * rand(),
        0.44 + 0.27 * rand()
      )
    )
    const dx = ((i % 40) + rand() - 20) * 0.00945
    const z = 0.92 + (Math.floor(i / 40) + rand()) * 0.00465
    return {
      dx,
      z,
      delay: rand() * 0.65 + (0.1 + Math.abs(dx)) * 3,
      spin: rand() * 6.28,
      size: 0.8 + 0.4 * rand(),
    }
  })
  const bulk = new T.Mesh(
    new T.BoxGeometry(0.383, 1, 0.17),
    new T.MeshStandardMaterial({ color: 0xb48443 })
  )
  scene.add(bulk)
  function draw(t) {
    const level = 0.245 * (1 - ease(t / 3.6))
    gate.position.y = 0.222 + 0.078 * ease(t / 0.45)
    bulk.scale.y = Math.max(0.001, level)
    bulk.position.set(x, 0.207 + level * 0.5, 1.001)
    bulk.visible = t < 3.6
    let count = 0
    for (const g of grains) {
      const { dx, z, delay, spin, size } = g
      const age = t - (3.42 * ((spin * 13.527) % 1) + delay * 0.18)
      const top =
        0.21 +
        level +
        level * (0.11 - 0.5 * Math.abs(dx)) +
        0.004 * Math.sin(spin)
      if (age < 0) {
        temp.position.set(x + dx, top, z)
        temp.rotation.set(spin, 0.22 * Math.sin(spin), spin * 2)
      } else {
        // Draw down toward the opening, slide, then tumble through the grate.
        const slide = ease(age / 0.45)
        const fall = Math.max(0, age - 0.45)
        const run = fall * (0.34 + delay * 0.25)
        const y =
          top +
          (0.193 - top) * slide -
          0.33 * run -
          4.9 * Math.max(0, fall - 0.07 - delay * 0.07) ** 2
        if (y < 0.03) continue
        temp.position.set(
          x +
            dx * (1 - 0.18 * slide) +
            0.009 * Math.sin(spin + age * 18) * slide,
          y,
          z + (1.11 - z) * slide ** 4 + run
        )
        temp.rotation.set(spin + age * 17, spin, age * 9)
      }
      temp.scale.set(0.005 * size, 0.0038 * size, 0.009 * size)
      temp.updateMatrix()
      wheat.setMatrixAt(count++, temp.matrix)
    }
    wheat.count = count
    wheat.instanceMatrix.needsUpdate = true
    const slide = ease((t - 3.32) / 0.57),
      fall = Math.max(0, t - 3.89),
      roll = 1 - (1 - Math.min(1, fall / 0.86)) ** 2
    nut.position.set(
      x + 0.05 * roll,
      0.227 + level - 0.108 * slide,
      1.025 + 0.37 * slide + 0.235 * roll
    )
    if (fall > 0)
      nut.position.y =
        0.027 +
        Math.max(0, 0.092 - 4.9 * fall * fall) +
        0.023 *
          Math.abs(Math.sin(Math.max(0, fall - 0.14) * 22)) *
          Math.exp(-7 * Math.max(0, fall - 0.14))
    nut.rotation.set((nut.position.z - 1.025) / 0.025, roll * 0.36, roll * 0.3)
  }
  return draw
}
