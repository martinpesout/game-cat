import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hideaways } from './country.js?hideaways'
import { random } from './world.js'

const { sin, cos, PI } = Math
const tau = PI * 2
const v = (...a) => new T.Vector3(...a)

// Bake each small assembly into a single coloured mesh so willow rods,
// stitches and loose straw don't add a draw call per strand.
export function buildHideaways(scene, add, view) {
  const rand = random(938)
  const finish = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    side: T.DoubleSide,
  })
  return hideaways.map(([x, y, z, w, d, h, kind]) => {
    const pieces = []
    function paint(g, hex, shade = 1) {
      const col = new T.Color(hex).multiplyScalar(shade)
      const colors = new T.BufferAttribute(
        new Float32Array(g.attributes.position.count * 3),
        3
      )
      for (let i = 0; i < colors.count; i++)
        colors.setXYZ(i, col.r, col.g, col.b)
      g.setAttribute('color', colors)
      pieces.push(g)
    }
    function strand(points, r, color, closed = false, steps = points.length) {
      const curve = new T.CatmullRomCurve3(points, closed)
      paint(
        new T.TubeGeometry(curve, steps, r, 5, closed),
        color,
        0.74 + rand() * 0.32
      )
    }
    function oval(cx, cy, cz, a, b, c, color) {
      paint(
        new T.SphereGeometry(1, 20, 12).scale(a, b, c).translate(cx, cy, cz),
        color
      )
    }
    function board(mat, dx, dy, dz, a, b, c, rx = 0) {
      add(mat, x + dx, y + dy, z + dz, a, b, c, 0, rx)
    }
    function cloth(width, depth, height, edge, base, stripe) {
      const g = new T.PlaneGeometry(1, 1, 44, 40),
        p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) * 2,
          t = 0.5 - p.getY(i)
        const drape = Math.max(0, t - 0.65) / 0.35
        const fold = 0.008 * sin(12 * u + 4 * t) + 0.003 * cos(21 * u - 6 * t)
        p.setXYZ(
          i,
          u * width,
          height +
            fold +
            edge *
              (Math.sin((Math.min(1, t / 0.65) * PI) / 2) ** 6 - drape * 0.54),
          depth * (1 - 2 * Math.min(t / 0.65, 1)) -
            0.048 * sin((drape * PI) / 2) -
            0.018 * drape +
            fold * drape
        )
      }
      g.computeVertexNormals()
      paint(g, base)
      const color = g.attributes.color
      for (let i = 0; i < p.count; i++) {
        const a = i % 45,
          b = Math.floor(i / 45)
        if ([2, 4, 40, 42].includes(a) || b === 37 || b === 39)
          color.setXYZ(i, ...new T.Color(stripe).toArray())
      }
    }
    if (kind === 'apple' || kind === 'linen') {
      const pale = kind === 'linen'
      const reed = pale ? 0xd4ac76 : 0xb77942
      const ring = (a, t, offset = 0) =>
        v(
          (w * (0.83 + t * 0.17) + offset) * cos(a),
          0.012 + (h - 0.012) * t,
          (d * (0.83 + t * 0.17) + offset) * sin(a)
        )
      oval(0, 0.014, 0, w * 0.85, 0.016, d * 0.85, 0x77502c)
      for (let j = 0; j < 36; j++) {
        const a = (tau * j) / 36
        strand(
          [ring(a, 0), ring(a, 0.5), ring(a, 1)],
          0.006,
          0x985e32,
          false,
          3
        )
      }
      const rows = Math.round(h / 0.013)
      for (let j = 0; j <= rows; j++) {
        const edge = j === rows || !j
        strand(
          Array.from({ length: 72 }, (_, k) => {
            const a = (tau * k) / 72
            return ring(a, j / rows, edge ? 0 : 0.007 * cos(18 * a + j * PI))
          }),
          edge ? 0.011 : 0.0075,
          edge ? 0x89502b : reed,
          true,
          108
        )
      }
      for (const s of [-1, 1]) {
        strand(
          Array.from({ length: 13 }, (_, i) =>
            v(
              s * (w + 0.026 * sin((PI * i) / 12) - 0.02),
              h - 0.025 + 0.109 * sin((PI * i) / 12),
              0.108 * cos((PI * i) / 12)
            )
          ),
          0.014,
          reed,
          false,
          26
        )
      }
      if (pale) {
        oval(0, 0.05, 0.024, 0.267, 0.049, 0.204, 0xe5cfad)
        oval(-0.13, 0.124, -0.15, 0.115, 0.049, 0.072, 0xa9bac4)
        cloth(0.142, d, 0.096, h - 0.048, 0xffefd0, 0x964340)
      } else {
        for (const [a, b, col] of [
          [-0.19, 0.068, 0xb33116],
          [-0.12, 0.15, 0xd78f21],
          [0.18, 0.083, 0x992d14],
        ]) {
          oval(a, 0.077, b, 0.047, 0.045, 0.047, col)
          strand(
            [
              v(a, 0.11, b),
              v(a + 0.006, 0.125, b),
              v(a + 0.011, 0.136, b - 0.004),
            ],
            0.003,
            0x50321a
          )
        }
      }
    } else if (kind === 'case') {
      board('cabinet', 0, 0.015, 0, w * 2, 0.03, d * 2)
      for (const s of [-1, 1]) {
        board('cabinet', w * s, h / 2, 0, 0.026, h, 2 * d)
        board('cabinet', 0, h / 2, d * s, 2 * w, h, 0.024)
        for (const a of [-1, 1]) {
          board('timber', a * w * 0.69, h / 2, s * (d + 0.015), 0.05, h, 0.009)
          board(
            'brass',
            a * w * 0.69,
            h - 0.05,
            s * (d + 0.023),
            0.042,
            0.059,
            0.012
          )
        }
        board('timber', 0, h - 0.008, s * d, 2 * w + 0.035, 0.018, 0.04)
      }
      board('cabinet', 0, h + d * 0.92, d + 0.078, 2 * w, 2 * d, 0.04, 0.28)
      board(
        'rug',
        0,
        h + d * 0.92,
        d + 0.053,
        2 * w - 0.058,
        2 * d - 0.048,
        0.014,
        0.28
      )
      strand(
        [
          v(-0.093, 0.14, -d),
          v(-0.076, 0.103, -d - 0.046),
          v(0.076, 0.103, -d - 0.046),
          v(0.093, 0.14, -d),
        ],
        0.012,
        0x57321e,
        false,
        18
      )
      oval(0, 0.043, 0, 0.346, 0.042, 0.272, 0x943935)
      cloth(0.207, d, 0.078, h - 0.025, 0x953e34, 0xecc392)
    } else {
      const nest = kind === 'coop'
      if (!nest) {
        board('bale', 0, h * 0.72, d, 0.78, h * 1.44, 0.19)
        for (const s of [-1, 1]) board('bale', s * w, h * 0.5, 0, 0.14, h, 0.57)
      }
      oval(0, 0.004, 0, w, 0.028, d, 0xb38742)
      for (let i = 0; i < 165; i++) {
        const a = rand() * tau,
          r = 0.74 * Math.sqrt(rand())
        const u = r * w * cos(a),
          b = r * d * sin(a),
          level = 0.021 + rand() * 0.015
        strand(
          [
            v(u - 0.05, level, b - 0.014),
            v(u, level + 0.003, b),
            v(u + 0.045, level, b + rand() * 0.04),
          ],
          0.0026,
          i % 2 ? 0xc38d3a : 0xeac680,
          false,
          3
        )
      }
      for (let i = 0; i < (nest ? 245 : 430); i++) {
        const a = rand() * tau,
          radius = 0.68 + rand() * 0.32,
          bend = 0.18 + rand() * 0.3
        const height =
          (0.22 + 0.78 * rand()) * h * (nest ? 0.78 : 0.75 + 0.24 * sin(a))
        const point = (k) =>
          v(
            w * radius * cos(a + k * bend),
            height * (1 - 0.23 * k * k) + 0.009 * rand(),
            d * radius * sin(a + k * bend)
          )
        strand(
          [point(-1), point(0), point(1)],
          0.0016 + 0.002 * rand(),
          i % 3 ? 0xe2bb69 : 0xa37731,
          false,
          4
        )
      }
    }
    const geo = mergeGeometries(pieces)
    for (const g of pieces) g.dispose()
    const mesh = new T.InstancedMesh(geo, finish, 1)
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(x, y, z))
    mesh.receiveShadow = mesh.castShadow = true
    scene.add(mesh)
    view.track(mesh, mesh, 0.04)
    const pose = new T.Object3D()
    pose.position.set(x, y, z)
    return (t) => {
      const bounce = Math.sin(t * 23) * Math.exp(-t * 6)
      pose.rotation.z = kind === 'apple' ? 0.044 * bounce : 0
      pose.scale.y =
        kind === 'linen' || kind === 'hay' || kind === 'coop'
          ? 1 - 0.085 * bounce
          : 1
      pose.updateMatrix()
      mesh.setMatrixAt(0, pose.matrix)
      mesh.instanceMatrix.needsUpdate = true
    }
  })
}

// Stage the brief hop separately from the player's safe return point.
export function hidingPose(i, camera, cat, origin, still, respond, found) {
  const [x, y, z, , , h, kind, side] = hideaways[i]
  const nest = kind === 'coop'
  const start = origin.clone()
  const end = v(
    x,
    y + { apple: 0.027, linen: 0.083, case: 0.069, hay: 0.021, coop: 0 }[kind],
    z
  )
  const eye = nest
    ? v(x + 0.89, y + 0.29, z - 0.22)
    : v(
        x + (kind === 'hay' || kind === 'case' ? 0.39 : -0.33),
        y + 0.47,
        z + side * 1.03
      )
  const aim = v()
  const facing = Math.atan2(eye.x - x, eye.z - z)
  const from = Math.atan2(x - start.x, z - start.z)
  const turn = Math.atan2(sin(facing - from), cos(facing - from))
  const smooth = T.MathUtils.smoothstep
  const flight = nest ? 0.32 : 0.59
  let landed = false
  cat.root.visible = true
  return (elapsed, call) => {
    const t = still ? 3 : elapsed
    const u = T.MathUtils.clamp((t - 0.13) / flight, 0, 1)
    const age = t - 0.13 - flight
    const air = 4 * u * (1 - u)
    if (age >= 0 && !landed) {
      landed = true
      found()
    }
    if (!still && age >= 0 && age < 1) respond(age)
    const peek = smooth(age, 1.14, 2.1)
    const fold = smooth(age, -0.08, 0.54)
    const sit = fold * (0.88 + 0.12 * peek)

    cat.root.position.lerpVectors(start, end, u)
    cat.root.position.y += air * (nest ? 0.105 : h + 0.165)
    cat.root.rotation.set(0, from + turn * smooth(age, -0.16, 0.63), 0)
    cat.animate(t, sit, 0.09 * sin(t * 1.7), true, call, -1, 0, {
      tuck: fold,
      duck: fold * (1 - peek),
      sleep: 0,
      air,
      descent: u,
      landing: 0.85 * Math.exp(-((age / 0.16) ** 2)),
      attention: peek,
      gaze: 0.16 * sin(t * 1.9),
      tilt: -0.06,
    })
    camera.position.copy(eye)
    if (!still && !nest)
      camera.position.z += side * (0.29 * (1 - smooth(t, 0.2, 2.15)))
    aim.copy(end)
    aim.y += 0.26 + 0.2 * air + 0.048 * peek
    if (!nest) {
      const pan = 1 - smooth(t, 0.14, 0.82)
      camera.position.x += (kind === 'case' ? 0.18 : -0.52) * pan
      aim.x += (start.x - x) * pan * 0.65
      aim.z += (start.z - z) * pan * 0.65
    }
    camera.lookAt(aim)
  }
}
