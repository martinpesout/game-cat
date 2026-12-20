import * as T from 'three'
import { geometry } from './coat.js'
import { random } from './world.js'
import { feeder } from './country.js'
import { species } from './species.js'
const { sin, cos, PI, max, min } = Math
const { smoothstep, lerp } = T.MathUtils
const vec = (...a) => new T.Vector3(...a)
const coal = 0x171820,
  ivory = 0xfff3d9,
  blue = 0x3466b2
// back, breast, remiges, wing coverts, bill and adult size
const palettes = [
  [0x788143, 0xf5cd35, 0x293345, 0x51637a, coal, 1],
  [0x83984e, 0xffdb51, 0x223f70, blue, coal, 0.87],
  [0x302f33, 0x403f43, 0x242430, 0x39383f, 0xf49b1c, 1.52],
  [0x795338, 0xf1dcb7, 0x503729, 0x825c40, coal, 0.99],
  [0x80462a, 0xc3b7a3, 0x4c3021, 0x955734, 0x372b24, 1.01],
  [coal, ivory, 0x10121b, 0x181a1b, 0x3c3936, 1.39],
]
// Bake the coloured sections, feather vanes and markings into one mesh per joint.
function plumage(parent, rng, build) {
  const xyz = [],
    rgb = [],
    faces = []
  const c = new T.Color()
  const downNormals = []
  function shape(x, y, z, w, h, d, paint, pitch = 0, yaw = 0, steps = 12) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ'))
    const p = vec(),
      N = steps * 2
    for (let i = 0; i <= steps; i++) {
      const a = PI * (i / steps - 0.5),
        r = cos(a)
      for (let j = 0; j < N; j++) {
        const b = (2 * PI * j) / N,
          u = r * cos(b),
          v = r * sin(b),
          s = sin(a)
        // Narrow the rump and lay the long flight feathers against the flank.
        const taper = steps === 36 ? 1 + 0.21 * s : 1
        p.set(u * w * taper, v * h * taper, s * d)
        if (steps === 8 && Math.abs(x) > 0.005) {
          p.x -= Math.sign(x) * 0.007 * max(0, -s) ** 2
          p.y += 0.002 * s * s
        }
        p.applyQuaternion(q)
        const start = xyz.length / 3,
          next = start + (j === N - 1 ? 1 - N : 1)
        xyz.push(x + p.x, y + p.y, z + p.z)
        c.set(typeof paint === 'function' ? paint(u, v, s) : paint)
        c.multiplyScalar((0.81 + 0.35 * rng()) * (0.87 + 0.13 * v))
        rgb.push(c.r, c.g, c.b)
        if (i < steps)
          faces.push(start, next, start + N, next, next + N, start + N)
      }
    }
    // Short, directional contour feathers. Their normals follow the skin so
    // individual tips catch the light without turning into glitter at a distance.
    if (steps < 36) return
    const face = steps === 40
    const n = vec(),
      dir = vec(),
      side = vec(),
      tip = vec()
    for (let k = 0; k < (face ? 2100 : 3200); k++) {
      const t = rng() * 2 - 1,
        angle = rng() * 2 * PI
      const r = Math.sqrt(1 - t * t),
        u = r * cos(angle),
        v = r * sin(angle)
      const scale = face ? 1 : 1 + 0.21 * t
      p.set(w * u * scale, h * v * scale, d * t).applyQuaternion(q)
      n.set(u / w, v / h, (t - (face ? 0 : (0.21 * (1 - t * t)) / scale)) / d)
        .applyQuaternion(q)
        .normalize()
      dir.set((rng() - 0.5) * 0.24, -0.54 + 0.31 * v, -1)
      dir.addScaledVector(n, -dir.dot(n)).normalize()
      const length = (face ? 0.0029 : 0.0053) * (0.68 + 0.55 * rng())
      side.crossVectors(dir, n).multiplyScalar(length * 0.15)
      p.x += x
      p.y += y
      p.z += z
      p.addScaledVector(n, -0.00015)
      tip.copy(p).addScaledVector(dir, length).addScaledVector(n, 0.00024)
      const base = xyz.length / 3
      xyz.push(
        p.x - side.x,
        p.y - side.y,
        p.z - side.z,
        p.x + side.x,
        p.y + side.y,
        p.z + side.z,
        tip.x,
        tip.y,
        tip.z
      )
      faces.push(base, base + 1, base + 2)
      c.set(paint(u, v, t)).multiplyScalar(
        (0.62 + 0.54 * rng()) * (0.87 + 0.13 * v)
      )
      rgb.push(c.r, c.g, c.b, c.r, c.g, c.b, c.r * 1.35, c.g * 1.35, c.b * 1.35)
      downNormals.push(base, n.x, n.y, n.z)
    }
  }
  build(shape)
  const m = new T.Mesh(
    geometry(xyz, rgb, faces),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })
  )
  const normals = m.geometry.attributes.normal
  for (let k = 0; k < downNormals.length; k += 4) {
    for (let j = 0; j < 3; j++)
      normals.setXYZ(
        downNormals[k] + j,
        downNormals[k + 1],
        downNormals[k + 2],
        downNormals[k + 3]
      )
  }
  parent.add(m)
  return m
}
function bird(scene, i) {
  const [back, chest, primary, cover, bill, size] = palettes[i]
  const rng = random(247 + i)
  function joint(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    return g
  }
  const root = joint(scene),
    body = joint(root, 0, 0.053),
    head = joint(body, 0, i === 3 ? 0.029 : 0.031, i === 5 ? 0.041 : 0.034)
  head.scale.set(
    i === 2 ? 0.9 : 1,
    i === 5 ? 0.87 : i === 2 ? 0.91 : 1,
    i === 5 ? 1.12 : 1
  )
  root.scale.setScalar(size)
  const wings = [],
    tail = joint(body, 0, 0.004, -0.042)
  plumage(body, rng, (shape) => {
    shape(
      0,
      0,
      0,
      0.032,
      i === 3 ? 0.037 : 0.034,
      i === 5 ? 0.066 : i === 3 ? 0.052 : 0.057,
      (x, y, z) => {
        if (i === 5 && z < -0.56 && y < -0.22) return 0xc32217
        if (i === 0 && y < 0.05 && Math.abs(x) < 0.14 + 0.15 * max(0, z))
          return coal
        if (
          i === 3 &&
          z > 0.45 + 0.42 * y * y + 0.08 * sin(x * 24) * sin(y * 14) &&
          y > -0.63
        )
          return 0xcf5316
        if (i === 4 && z > 0.68 && Math.abs(x) < 0.34) return coal
        if (i === 1 && z > 0.67 && y > 0.1) return 0x203052
        return y > 0.18 ? back : chest
      },
      -0.38,
      0,
      36
    )
    shape(
      0,
      0.022,
      0.023,
      0.025,
      0.023,
      0.03,
      (u, v, t) =>
        t < 0 || v > 0.25 ? back : i === 3 ? 0xcd551c : i === 0 ? coal : chest,
      -0.44,
      0,
      20
    )
    for (let s of [-1, 1])
      shape(s * 0.012, -0.021, -0.004, 0.011, 0.014, 0.013, chest)
  })
  plumage(head, rng, (shape) => {
    shape(
      0,
      0,
      0,
      0.026,
      0.026,
      0.027,
      (x, y, z) => {
        if (i === 0)
          return y < 0.27 && y > -0.62 + 0.25 * z && z > -0.68 && z < 0.94
            ? ivory
            : coal
        if (i === 1)
          return y > 0.59
            ? blue
            : (Math.abs(y - 0.1) < 0.115 && z > -0.82) || y < -0.55 || z < -0.78
              ? 0x1c2a43
              : ivory
        if (i === 2) return back
        if (i === 3)
          return z > 0.04 + 0.69 * y + 0.58 * y * y + 0.025 * sin(x * 37)
            ? 0xd75c1b
            : 0x73563c
        if (i === 4)
          return y > 0.55
            ? 0x8e8378
            : y > 0.02 && z < 0.25
              ? 0x76351e
              : z > 0.6 || (Math.abs(y - 0.11) < 0.12 && z > 0)
                ? coal
                : 0xe4d6bc
        return z < -0.53 && y > 0.17 && y < 0.66
          ? 0xcf2418
          : y > 0.43 ||
              z < -0.67 ||
              Math.abs(y + 0.45 - 0.34 * z) < 0.12 ||
              z > 0.79
            ? coal
            : ivory
      },
      0,
      0,
      40
    )
    for (let s of [-1, 1]) {
      shape(
        s * 0.024,
        0.003,
        0.01,
        0.0029,
        0.00515,
        0.00515,
        i === 2 ? 0xb37426 : 0x3d3128
      )
      shape(s * 0.0245, 0.003, 0.01, 0.0036, 0.0048, 0.0048, 0x080709)
      shape(
        s * 0.0277,
        0.0049,
        0.011,
        0.00072,
        0.00088,
        0.00086,
        0xffffff,
        0,
        0,
        6
      )
    }
  })
  const lower = joint(head, 0, -0.004, 0.021)
  const reach = [0.019, 0.016, 0.027, 0.018, 0.017, 0.031][i]
  for (const s of [-1, 1]) {
    const cone = new T.Mesh(
      new T.ConeGeometry(i === 4 ? 0.008 : 0.0049, reach, 16),
      new T.MeshStandardMaterial({ color: bill, roughness: 0.52 })
    )
    cone.rotation.x = PI / 2 + s * Math.asin(0.003 / reach)
    cone.scale.z = s > 0 ? 1 : 0.63
    cone.position.set(
      0,
      s > 0 ? -0.001 : 0,
      s > 0 ? 0.021 + reach / 2 : reach / 2
    )
    ;(s > 0 ? head : lower).add(cone)
  }
  for (const s of [-1, 1]) {
    const hinge = joint(body, s * 0.019, 0.009, 0.018)
    wings.push({ hinge, s })
    plumage(hinge, rng, (shape) => {
      shape(s * 0.006, 0, -0.023, 0.008, 0.02, 0.039, cover, -0.33)
      for (let k = 0; k < 10; k++) {
        const y = 0.017 - 0.0033 * k,
          z = -0.047 + 0.0017 * k
        const edge = i === 4 ? 0xbb8452 : i < 2 ? 0x8294aa : cover
        shape(
          s * 0.009,
          y - 0.014,
          z,
          0.003,
          0.005,
          0.048 - k * 0.0026 + 0.001 * rng(),
          (u, v, t) =>
            i === 5 && Math.cos(t * 14) > 0.45 && k % 2 === 0
              ? ivory
              : Math.abs(v) > 0.65
                ? edge
                : primary,
          -0.25 - 0.018 * k,
          0,
          8
        )
        shape(
          s * (0.012 - 0.00015 * (k - 4) ** 2),
          y - 0.006,
          z + 0.025,
          0.0035,
          0.0055,
          0.023 + 0.002 * rng() - 0.0003 * (k - 4) ** 2,
          (u, v, t) =>
            (i === 5 && k < 7 && t * t + ((k - 3) / 4) ** 2 < 0.87) ||
            ((i < 2 || i === 4) && t < -0.59)
              ? ivory
              : i === 4 && k % 2
                ? 0x593426
                : cover,
          -0.21 - k * 0.026,
          0,
          8
        )
      }
    })
    plumage(root, rng, (shape) => {
      shape(s * 0.011, 0.014, -0.001, 0.0016, 0.0016, 0.016, 0x694b35, -1.23)
      for (const toe of [-1, 0, 1])
        shape(
          s * 0.011 + toe * 0.003,
          0.001,
          0.005,
          0.00077,
          0.0013,
          0.009,
          0x543322,
          0.2,
          toe * 0.36,
          6
        )
      shape(s * 0.011, 0.001, -0.008, 0.0012, 0.0012, 0.007, 0x57392a, -0.27)
    })
  }
  plumage(tail, rng, (shape) => {
    for (let k = -3; k <= 3; k++)
      shape(
        k * 0.003,
        0,
        i === 3 ? -0.021 : -0.034,
        0.0046,
        0.002,
        i === 3 ? 0.023 : 0.039,
        Math.abs(k) === 3 && i === 0 ? ivory : primary,
        0,
        -k * 0.055,
        8
      )
  })
  function pose(t, flight, song, peck, hop) {
    const tick = t + i * 1.72,
      flap = Math.sin(tick * 55)
    const glance = Math.sin(Math.floor(tick * 1.53) * 74.4)
    const shift = smoothstep((tick * 1.53) % 1, 0, 0.16)
    const look = lerp(
      Math.sin((Math.floor(tick * 1.53) - 1) * 74.4),
      glance,
      shift
    )
    if (i === 5 && song) {
      peck = 0.81 + 0.12 * sin(t * 103)
      song = 0
    }
    body.position.y =
      0.053 + 0.0014 * sin(tick * 5) - 0.011 * peck - 0.004 * hop
    body.rotation.x = 0.74 * peck + 0.21 * flight - 0.14 * song
    head.rotation.set(
      0.33 * peck - 0.18 * song + 0.065 * sin(tick * 6),
      0.57 * look * (1 - flight),
      0.16 * look
    )
    lower.rotation.x =
      0.009 + (i === 5 ? 0 : song * (0.21 + 0.19 * sin(t * 34))) + 0.04 * peck
    tail.rotation.x = 0.19 + 0.095 * sin(tick * 4) + peck * 0.27
    for (const { hinge, s } of wings) {
      hinge.rotation.set(
        0.04 * sin(tick * 4),
        -s * 1.28 * flight,
        s * (0.04 + flight * (0.32 + flap * 1.12)),
        'ZXY'
      )
    }
  }
  pose(0, 0, 0, 0, 0)
  return { root, pose, travel: 0 }
}

const spacing = 0.224
export function aviary(scene, add) {
  const { x, y, z } = feeder,
    rng = random(541)
  function part(mat, a, b, c, w, h, d, rz = 0, tint = 1) {
    add(mat, x + a, y + b, z + c, w, h, d, 0, 0, rz, tint)
  }
  part('timber', 0, -0.54, -0.18, 0.13, 1.02, 0.13)
  for (const s of [-1, 1]) {
    part('wood', s * 0.165, -0.22, -0.18, 0.066, 0.46, 0.076, -s * 0.76)
    for (const dz of [-0.32, -0.06])
      part('timber', s * 0.46, 0.163, dz, 0.036, 0.365, 0.036)
    for (let k = 0; k < 9; k++)
      part(
        'wood',
        s * 0.29,
        0.407,
        -0.18 + (k - 4) * 0.068,
        0.66,
        0.024,
        0.067,
        -s * 0.39,
        0.56 + rng() * 0.23
      )
    part('timber', s * 0.29, 0.38, 0.119, 0.66, 0.048, 0.036, -s * 0.39)
    part('wood', s * 0.5, -0.025, -0.18, 0.022, 0.065, 0.388)
    for (let k = 0; k < 3; k++)
      part('iron', s * (0.445 - 0.033 * k), -0.024, 0.017, 0.009, 0.009, 0.005)
  }
  part('timber', 0, 0.538, -0.18, 0.05, 0.04, 0.64)
  for (let j = 0; j < 6; j++)
    part(
      'wood',
      0,
      -0.052,
      -0.18 + j * 0.062 - 0.155,
      1,
      0.032,
      0.061,
      0,
      0.8 + 0.18 * rng()
    )
  for (const offset of [0, -0.36])
    part('wood', 0, -0.022, offset, 1.02, 0.044, 0.032, 0, 0.8)
  for (let k = 0; k < 118; k++)
    part(
      'wood',
      rng() * 0.84 - 0.42,
      -0.032,
      -0.03 - rng() * 0.28,
      0.006,
      0.007,
      0.013,
      rng(),
      rng() * 0.8 + 0.4
    )
  const birds = species.map((_, i) => bird(scene, i))
  const perch = vec(x, y, z)
  let line = null,
    solo = -1,
    singing = -1,
    elapsed = 0,
    start = 0,
    clock = 0
  function display(ids, soloId = -1) {
    line = ids
    solo = soloId
    singing = -1
    elapsed = 0
    for (let i = 0; i < birds.length; i++)
      birds[i].root.visible = !line || line.includes(i)
  }
  function update(t, dt, player, speed, show) {
    if (line) return
    clock += dt
    const near = player?.distanceTo(perch) ?? Infinity
    if (near < 2 && speed > 1.45) start = clock + 4
    for (const [i, b] of birds.entries()) {
      const u = clock + i * 3.23
      // Stagger the visits so birds leave space for one another at the tray.
      const leaving = clock < start || sin(u * 0.32) > 0.35
      b.travel = min(
        1,
        max(0, b.travel + (leaving ? 1 : -1) * dt * (0.72 + 0.023 * i))
      )
      if (b.travel === 1) {
        b.root.visible = false
        continue
      }
      const away = smoothstep(b.travel, 0, 1)
      const side = i % 2 ? 1 : -1
      const hop = max(0, sin(u * 2.7)) ** 18 * (1 - away)
      const lift = away ** 1.25
      b.root.position.set(
        x + (i - 2.5) * 0.165 + side * away * (4.4 + i * 0.52) + 0.012 * hop,
        y + 0.046 * hop + lift * (6.3 + i * 0.46),
        z + away * (3.52 + i * 0.35)
      )
      const heading = leaving ? 0.91 : PI + 0.91
      b.root.rotation.y = side * lerp(0.77, heading, smoothstep(away, 0, 0.12))
      if (!show(b.root, 0.36)) continue
      b.pose(
        u,
        smoothstep(away, 0, 0.09),
        0,
        max(0, sin(u * 4)) ** 12 * (1 - away),
        hop
      )
    }
  }
  return {
    update,
    display,
    sing(i) {
      singing = i
    },
    frame(camera, dt, reduced) {
      elapsed += dt
      const n = line.length
      const width = max(0.36, n * spacing)
      const dist = max(n === 1 ? 0.4 : 0.37, width / (1.16 * camera.aspect))
      camera.position.set(x, y + 0.094, z + dist)
      camera.lookAt(x, y + 0.064, z)
      camera.updateMatrixWorld()
      for (const [j, id] of line.entries()) {
        const b = birds[id],
          u = elapsed + j * 0.83
        const arrival = reduced
          ? 0
          : 1 - smoothstep(elapsed, 0.02 * j, 0.47 + 0.02 * j)
        const song = Number(id === singing)
        const hop =
          reduced || song ? 0 : max(0, sin(u * (2.37 + 0.11 * id))) ** 26
        b.root.position.set(
          x + (j - (n - 1) / 2) * spacing + arrival * (j % 2 ? 1 : -1) * 0.27,
          y + 0.032 * hop + arrival * 0.15,
          z + arrival * 0.21
        )
        b.root.rotation.y = (j % 2 ? -1 : 1) * (0.83 + 0.12 * sin(u * 2))
        b.pose(
          u,
          arrival,
          song,
          !song && solo < 0
            ? (1 - hop) * max(0, sin(u * (2.82 + id * 0.18))) ** 12
            : 0,
          hop
        )
      }
      // Project the whole row into viewport-height units for the touch targets.
      return (
        (100 * n * spacing) / (2 * Math.tan((camera.fov * PI) / 360) * dist)
      )
    },
  }
}
