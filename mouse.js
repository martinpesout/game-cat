import * as T from 'three'
import { coat, geometry } from './coat.js'

const { sin, cos, PI } = Math,
  tau = 2 * PI
const { lerp, clamp } = T.MathUtils

function ear() {
  const points = [],
    colors = [],
    faces = []
  const rings = [
    [0, -0.013, 0xb36a60],
    [0.36, -0.011, 0xcb8177],
    [0.74, -0.004, 0xe29b8c],
    [0.89, 0.004, 0xf2b197],
    [0.98, 0.006, 0xd3987e],
    [1, 0, 0x966d52],
    [0.93, -0.009, 0x876049],
    [0.66, -0.018, 0xa5735e],
    [0, -0.022, 0x956956],
  ]
  rings.forEach(([r, z, c], i) => {
    for (let j = 0; j < 48; j++) {
      const a = (j * tau) / 48
      points.push(
        r * 0.052 * cos(a) * (1 + 0.12 * sin(a)),
        r * 0.062 * sin(a),
        z,
      )
      colors.push(...new T.Color(c).toArray())
      const k = i * 48 + j,
        l = i * 48 + ((j + 1) % 48)
      if (i) faces.push(k - 48, k, l, l, l - 48, k - 48)
    }
  })
  return new T.Mesh(
    geometry(points, colors, faces),
    new T.MeshStandardMaterial({ vertexColors: true }),
  )
}

function makeTail(root) {
  const points = [],
    colors = [],
    indices = []
  const count = 48,
    sides = 10
  for (let i = 0; i <= count; i++)
    for (let j = 0; j < sides; j++) {
      points.push(0, 0, 0)
      colors.push(
        ...new T.Color(0xbd8573).multiplyScalar(i % 2 ? 0.94 : 1).toArray(),
      )
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      if (i < count) indices.push(a, a + sides, b, b, a + sides, b + sides)
    }
  const g = geometry(points, colors, indices)
  const tail = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 }),
  )
  tail.frustumCulled = false
  root.add(tail)
  return (time, phase, run, jump, bob) => {
    for (let i = 0; i <= count; i++) {
      const u = i / count,
        r = 0.011 * (1 - 0.89 * u)
      const x =
        u *
        (0.085 * sin(5 * u - time * 1.6) +
          run * 0.043 * sin(phase * 0.5 - u * 7))
      const y =
        0.017 +
        (0.064 + bob) * Math.exp(-u * 8) +
        u * (0.013 + 0.011 * sin(6 * u + time) + 0.039 * run + 0.09 * jump)
      for (let j = 0; j < sides; j++) {
        const a = (j * tau) / sides
        g.attributes.position.setXYZ(
          i * sides + j,
          x + r * cos(a),
          y + r * sin(a),
          -0.182 - 0.405 * u,
        )
      }
    }
    g.attributes.position.needsUpdate = true
    g.computeVertexNormals()
  }
}

export function createMouse(dormouse = null) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group()
  root.add(body)
  body.add(head)
  coat(
    body,
    [
      [-0.223, 0.108, 0, 0],
      [-0.209, 0.112, 0.05, 0.058],
      [-0.168, 0.124, 0.088, 0.09],
      [-0.095, 0.128, 0.105, 0.106],
      [-0.02, 0.119, 0.093, 0.092],
      [0.047, 0.118, 0.082, 0.084],
      [0.105, 0.129, 0.065, 0.067],
      [0.146, 0.122, 0, 0],
    ],
    1, 12500, false, dormouse?.body,
  )
  head.position.set(0, 0.141, 0.098)
  coat(
    head,
    [
      [-0.083, 0, 0, 0],
      [-0.053, 0.009, 0.071, 0.072],
      [0.002, 0.01, 0.088, 0.085],
      [0.056, 0.004, 0.079, 0.074],
      [0.101, -0.008, 0.057, 0.051],
      [0.137, -0.017, 0.032, 0.029],
      [0.158, -0.016, 0, 0],
    ],
    2, 12500, false, dormouse?.face,
  )
  const ball = new T.SphereGeometry(1, 28, 20)
  function oval(parent, mat, x, y, z, w, h, d) {
    const mesh = new T.Mesh(ball, mat)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  const dark = new T.MeshStandardMaterial({ color: 0x160f0c, roughness: 0.16 })
  const glint = new T.MeshBasicMaterial({ color: 0xfff9ec })
  const skin = new T.MeshStandardMaterial({ color: 0xd59281 })
  const brown = new T.MeshStandardMaterial({ color: 0x937158 })
  const nose = oval(
    head,
    new T.MeshStandardMaterial({ color: 0x914f4b, roughness: 0.39 }),
    0,
    -0.013,
    0.152,
    0.016,
    0.011,
    0.01,
  )
  const eyes = [],
    ears = [],
    feet = []
  const haunch = new T.Group()
  coat(
    haunch,
    [
      [-0.1, 0, 0, 0],
      [-0.07, 0, 0.071, 0.071],
      [0, 0, 0.1, 0.1],
      [0.07, 0, 0.071, 0.071],
      [0.1, 0, 0, 0],
    ],
    3,
    3200, false, dormouse?.body,
  )
  const whiskers = []
  const whiskerColors = []
  for (const s of [-1, 1]) {
    const shell = ear()
    shell.position.set(0.079 * s, 0.074, -0.015)
    if (dormouse) shell.scale.set(.74,.67,.8)
    head.add(shell)
    ears.push({ s, shell })
    const eye = new T.Group()
    eye.position.set(0.064 * s, 0.029, 0.076)
    head.add(eye)

    eyes.push(eye)
    if (dormouse) {
      // Seat the cornea in the cheek, facing outward along the skull.
      eye.position.set(.058*s, .026, .073)
      eye.rotation.set(-.31, .91*s, 0, 'YXZ')
      oval(eye, new T.MeshStandardMaterial({color:0x372926,roughness:.72}), 0,0,0,.027,.024,.014)
      oval(eye, dark, 0,0,.004,.024,.0215,.016)
      oval(eye, new T.MeshStandardMaterial({color:0x08070a,roughness:.13}),0,.0005,.010,.019,.018,.011)
      oval(eye, glint, -.006*s,.008,.0187,.003,.0022,.001)
    } else {
      oval(eye, dark, 0, 0, 0, 0.019, 0.02, 0.019)
      oval(eye, glint, 0.007 * s, 0.008, 0.016, 0.004, 0.004, 0.003)
    }
    for (let j = 0; j < 6; j++) {
      const ray = new T.QuadraticBezierCurve3(
        new T.Vector3(s * 0.024, -0.017, 0.13 - j * 0.002),
        new T.Vector3(s * 0.096, 0.012 - j * 0.006, 0.173 - j * 0.01),
        new T.Vector3(
          s * (0.154 + j * 0.004),
          0.025 - j * 0.015,
          0.181 - j * 0.015,
        ),
      )
      const pts = ray.getPoints(8)
      for (let i = 0; i < 8; i++) {
        whiskers.push(...pts[i].toArray(), ...pts[i + 1].toArray())
        // Approximate subpixel coverage, tapering each whisker toward its tip.
        for (const point of [i, i + 1])
          whiskerColors.push(1, 1, 1, lerp(0.35, 0.14, point / 8))
      }
    }
    for (const rear of [false, true]) {
      const hip = haunch.clone()
      hip.scale.set(rear ? 0.435 : 0.25, rear ? 0.71 : 0.48, rear ? 0.59 : 0.28)
      hip.position.set(s * 0.064, 0.085, rear ? -0.112 : 0.073)
      root.add(hip)
      const paw = new T.Group()
      root.add(paw)
      oval(paw, skin, 0, 0, 0, 0.018, 0.012, rear ? 0.043 : 0.032)
      for (let i = -1; i <= 1; i++)
        oval(
          paw,
          skin,
          i * 0.01,
          0,
          rear ? 0.036 : 0.027,
          0.005,
          0.006,
          0.014 - Math.abs(i) * 0.003,
        )
      const leg = oval(root, brown, 0, 0, 0, 0.014, 0.04, 0.015)
      feet.push({ paw, hip, leg, rear, s })
    }
  }
  const lines = new T.BufferGeometry()
  lines.setAttribute('position', new T.Float32BufferAttribute(whiskers, 3))
  lines.setAttribute('color', new T.Float32BufferAttribute(whiskerColors, 4))
  head.add(
    new T.LineSegments(
      lines,
      new T.LineBasicMaterial({
        color: 0xffede0,
        transparent: true,
        vertexColors: true,
        depthWrite: false,
      }),
    ),
  )
  const tail = dormouse ? dormouse.tail(root) : makeTail(root)
  let phase = 0,
    run = 0
  function animate(t, dt, distance, jump, pose = true, nibble = 0, chew = 0) {
    phase = (phase + (tau * distance) / 0.51) % (tau * 2)
    run = lerp(
      run,
      clamp(distance / Math.max(0.001, dt * 2.7), 0, 1),
      1 - Math.exp(-dt * 22),
    )
    if (!pose) return
    const stride = run * (1 - jump),
      idle = 1 - run
    const bob = 0.014 * stride * (1 + sin(phase)) + 0.003 * idle * sin(5 * t)
    body.position.y = bob + .016 * nibble
    body.rotation.x = -.35*nibble + 0.095 * stride * cos(phase)
    body.scale.y = 1 + 0.022 * idle * sin(5 * t) - 0.045 * run
    head.rotation.set(
      0.08 * stride * sin(phase) + idle * (0.09 + 0.08 * sin(4 * t)) + nibble * (.21 + .067 * chew),
      0.16 * idle * sin(2.5 * t) * (1 - .86*nibble),
      0.048 * sin(3 * t),
    )
    nose.position.y = -0.013 + 0.002 * sin(28 * t)
    for (const eye of eyes)
      eye.scale.y = 1 - 0.96 * Math.pow(Math.max(0, cos(t * 1.87 + (dormouse ? .5*sin(t*.71) : 0))), dormouse ? 190 : 400)
    for (const { shell, s } of ears) {
      shell.rotation.set(
        -0.24 - run * 0.39,
        s * 0.52,
        -s * (0.33 + 0.18 * Math.pow(Math.max(0, sin(5 * t + s)), 14)),
      )
    }
    for (const { paw, hip, leg, rear, s } of feet) {
      const a = phase + (rear ? PI : 0) + s * 0.51
      const reach = 0.083 * stride * cos(a) + (rear ? -1 : 1) * 0.067 * jump
      const lift = Math.max(0, -sin(a)) * 0.054 * stride + 0.031 * jump
      paw.position.set(s * 0.072, 0.012 + lift, (rear ? -0.109 : 0.087) + reach)
      if (!rear && nibble) {
        paw.position.lerp(new T.Vector3(s*.035,.111-.004*chew,.179),nibble)
      }
      paw.rotation.x = lift * 6
      hip.position.y = (rear ? 0.09 : 0.075) + bob + (rear ? 0 : .055*nibble)
      hip.rotation.x = -reach * 5
      hip.position.z = (rear ? -0.112 : 0.073) + reach * 0.23
      const ankle = paw.position.clone()
      ankle.z -= 0.021
      leg.position.lerpVectors(hip.position, ankle, 0.5)
      leg.scale.y = ankle.distanceTo(hip.position) * 0.56
      leg.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        ankle.sub(hip.position).normalize(),
      )
    }
    tail(t, phase, run, jump, bob)
  }
  animate(0, 0, 0, 0)
  return { root, head, animate }
}
