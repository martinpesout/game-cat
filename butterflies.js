import * as T from 'three'
import { random } from './world.js'
const { sin, cos, PI } = Math

// Trace each lobe separately in texture coordinates, then build cambered
// cross sections out from the hinge. Local +Z points toward the antennae.
function wing(outline, front) {
  const points = [],
    uv = [],
    faces = []
  const hinge = front ? [216, 179] : [215, 199]
  const steps = 6
  for (let i = 0; i < outline.length; i++) {
    const [x, y] = outline[i]
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const u = hinge[0] + t * (x - hinge[0]),
        v = hinge[1] + t * (y - hinge[1])
      points.push(
        (u - 207) * 0.0004,
        0.006 * sin(t * PI) +
          0.002 * cos(i * 0.45) * t * t +
          (front ? 0.0015 : 0),
        (189 - v) * 0.0004,
      )
      uv.push(u / 400, 1 - v / 400)
      if (i && j) {
        const a = points.length / 3 - 1,
          b = a - steps - 1
        faces.push(b - 1, b, a, b - 1, a, a - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export function butterflies(scene, texture) {
  const fore = wing(
    [
      [219, 161],
      [239, 145],
      [271, 124],
      [305, 105],
      [332, 91],
      [355, 83],
      [376, 81],
      [391, 84],
      [391, 92],
      [394, 100],
      [393, 116],
      [397, 125],
      [390, 141],
      [391, 149],
      [386, 159],
      [389, 165],
      [384, 178],
      [383, 192],
      [375, 205],
      [363, 214],
      [351, 216],
      [306, 208],
      [253, 198],
      [222, 193],
    ],
    true,
  )
  const hind = wing(
    [
      [220, 183],
      [281, 198],
      [328, 215],
      [346, 227],
      [359, 244],
      [366, 257],
      [365, 269],
      [370, 278],
      [359, 282],
      [356, 292],
      [358, 304],
      [346, 309],
      [343, 317],
      [345, 337],
      [335, 332],
      [325, 335],
      [318, 344],
      [308, 342],
      [298, 347],
      [292, 360],
      [280, 354],
      [260, 356],
      [253, 350],
      [241, 319],
      [224, 283],
      [215, 239],
    ],
    false,
  )
  const wings = new T.MeshStandardMaterial({
    map: texture,
    side: T.DoubleSide,
    roughness: 0.72,
    emissiveMap: texture,
    emissive: 0xffe6c6,
    emissiveIntensity: 0.31,
  })
  const dark = new T.MeshStandardMaterial({ color: 0x38241a, roughness: 0.84 })
  const globe = new T.SphereGeometry(1, 14, 10)
  const antenna = new T.TubeGeometry(
    new T.QuadraticBezierCurve3(
      new T.Vector3(0, 0, 0.017),
      new T.Vector3(0.008, 0.009, 0.038),
      new T.Vector3(0.026, 0.012, 0.058),
    ),
    10,
    0.00039,
    5,
    false,
  )
  const r = random(71)
  const flock = []
  // Each clearing has its own orbit, clear of the hedge rows.
  for (const [x, z, height, span] of [
    [-0.43, 10.5, 0.79, 1.12],
    [3.3, 9.1, 1.23, 1.27],
    [-3.4, 8.74, 0.81, 1.36],
    [-3.6, 2.1, 0.94, 1.69],
    [2.5, 4.7, 1.23, 1.58],
    [2, -3.6, 0.72, 1.3],
    [-1.8, -6.8, 1.16, 1.72],
    [2.6, -12, 0.93, 1.34],
    [-4.8, -12.4, 0.74, 1.67],
  ]) {
    const root = new T.Group()
    root.scale.setScalar(0.79 + 0.28 * r())
    scene.add(root)
    function oval(x, y, z, w, h, d) {
      const piece = new T.Mesh(globe, dark)
      piece.position.set(x, y, z)
      piece.scale.set(w, h, d)
      root.add(piece)
    }
    oval(0, 0, -0.013, 0.0039, 0.004, 0.026)
    oval(0, 0, 0.005, 0.0064, 0.006, 0.014)
    oval(0, 0.001, 0.018, 0.005, 0.005, 0.005)
    const pairs = []
    for (const s of [-1, 1]) {
      const front = new T.Mesh(fore, wings),
        back = new T.Mesh(hind, wings),
        feel = new T.Mesh(antenna, dark)
      front.scale.x = back.scale.x = feel.scale.x = s
      root.add(front, back, feel)
      oval(s * 0.026, 0.012, 0.058, 0.00095, 0.00096, 0.0016)
      pairs.push({ s, front, back })
    }
    flock.push({
      root,
      x,
      z,
      height,
      span,
      pairs,
      seed: r() * PI * 2,
      speed: 0.58 + 0.32 * r(),
      beat: 4.7 + r() * 1.8,
    })
  }
  function update(t, show) {
    for (const {
      root,
      x,
      z,
      height,
      span,
      pairs,
      seed,
      speed,
      beat,
    } of flock) {
      const a = t * speed + seed,
        b = 1.86 * a + seed
      const flap = 2 * PI * beat * t + seed + 0.57 * sin(3 * t + seed)
      const power = T.MathUtils.smoothstep(sin(2.42 * a), -0.94, -0.24)
      const dx = span * cos(a),
        dz = -1.24 * sin(b)
      const rise =
        0.22 * sin(2.34 * a) + 0.11 * sin(4.5 * a) + 0.013 * power * cos(flap)
      root.position.set(x + span * sin(a), height + rise, z + 0.667 * cos(b))
      if (show && !show(root, 0.35)) continue
      const pitch = -Math.atan2(
        0.51 * cos(2.34 * a) + 0.49 * cos(4.5 * a),
        Math.hypot(dx, dz),
      )
      root.rotation.set(
        pitch * 0.56,
        Math.atan2(dx, dz),
        0.52 * cos(b) + 0.19 * sin(3 * a),
        'YXZ',
      )
      for (const { s, front, back } of pairs) {
        front.rotation.z = s * (0.22 + power * (0.18 + 0.91 * sin(flap)))
        back.rotation.z = s * (0.2 + power * (0.17 + 0.77 * sin(flap - 0.26)))
      }
    }
  }
  update(0)
  return { update, first: flock[0].root, roots: flock.map(b => b.root) }
}
