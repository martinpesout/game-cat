import * as T from 'three'
import { geometry } from './coat.js'
import { random } from './world.js'

const { sin, cos, abs, sqrt, exp, PI } = Math
const { smoothstep: fade } = T.MathUtils
const V = T.Vector3,
  C = T.Color
const cream = new C(0xe5c9ab),
  honey = new C(0xc97131),
  rust = new C(0x793311)
const bell = (x) => exp(-x * x)

// A single continuous surface from cheek to nose bridge. Work in metres.
function sculpt(x, y) {
  const u = abs(x)
  const socket = bell((u - 0.055) / 0.033) * bell((y + 0.015) / 0.026)
  const bridge = bell(x / 0.031) * bell((y + 0.04) / 0.039)
  // Two soft whisker pads blend into the bridge and round out the profile.
  const muzzle =
    (bell((x - 0.024) / 0.028) + bell((x + 0.024) / 0.028)) *
    bell((y + 0.064) / 0.024)
  const chin = bell(x / 0.045) * bell((y + 0.088) / 0.023)
  const brow = bell((u - 0.06) / 0.042) * bell((y - 0.015) / 0.018)
  return (
    0.013 * bridge +
    0.026 * muzzle +
    0.032 * chin +
    0.009 * brow -
    0.005 * socket
  )
}
function depth(x, y) {
  const w = 0.155 * (1 - 0.09 * fade(-y, 0.047, 0.12))
  return (
    0.139 * sqrt(Math.max(0, 1 - (x / w) ** 2 - ((y - 0.012) / 0.138) ** 2)) +
    sculpt(x, y)
  )
}
function faceColor(x, y, z) {
  const u = abs(x),
    front = fade(z, -0.04, 0.09)
  const wave = 0.002 * sin(y * 135) + 0.001 * sin(x * 355)
  const forehead = u - 0.15 * y + wave + 0.004 * sin(y * 92 + u * 137)
  const crown =
    (bell((forehead - 0.016) / 0.006) +
      bell((forehead - 0.04) / 0.008) +
      bell((forehead - 0.078) / 0.009)) *
    fade(y, 0.004, 0.046)
  const cheek = y - 0.34 * (u - 0.08) + wave
  const cheekLight = bell((cheek + 0.038) / 0.007) * fade(u, 0.045, 0.089)
  const bars =
    (bell((cheek + 0.026) / 0.006) +
      bell((cheek + 0.05) / 0.007) +
      bell((cheek + 0.076) / 0.007)) *
    fade(u, 0.061, 0.112)
  const orbit = Math.hypot(
    (u - 0.055) / 0.036,
    (y + 0.015 - 0.15 * (u - 0.055)) / 0.027
  )
  const pale = bell((orbit - 1) / 0.32) * front
  const bib = fade(-y - 0.36 * u + wave, 0.025, 0.056) * front
  return honey
    .clone()
    .lerp(
      rust,
      Math.min(
        0.95,
        crown * 0.96 + bars * 0.84 + 0.16 * bell((u - 0.008) / 0.023)
      )
    )
    .lerp(
      cream,
      Math.max(bib, cheekLight * 0.4, pale * 0.52, 0.9 * fade(-y, 0.081, 0.11))
    )
    .lerp(rust, 0.74 * front * (1 - fade(orbit, 0.74, 1.04)))
}

// Fine tapered fibres, combed along the surface. The warm rim catches
// backlight on the guard hairs without brightening the whole coat.
export function fibres(parent, seed) {
  const r = random(seed),
    pos = [],
    normals = [],
    colors = []
  function strand(p, n, d, len, width, tint) {
    const tangent = d.addScaledVector(n, -d.dot(n)).normalize()
    const side = new V().crossVectors(n, tangent)
    const tip = p
      .clone()
      .addScaledVector(tangent, len)
      .addScaledVector(n, len * (0.18 + r() * 0.37))
      .addScaledVector(side, (r() - 0.5) * len * 0.45)
    const light = 0.56 + r() ** 2 * 0.98
    for (const k of [1, -1, 0]) {
      const v = k ? p.clone().addScaledVector(side, k * width) : tip
      pos.push(v.x, v.y, v.z)
      normals.push(n.x, n.y, n.z)
      const l = light * (k ? 0.88 : 1.32)
      colors.push(tint.r * l, tint.g * l, tint.b * l)
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [name, data] of [
      ['position', pos],
      ['normal', normals],
      ['color', colors],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, 3))
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
    })
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float fuzz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=fuzz*vec3(.85,.45,.17)*sqrt(max(diffuseColor.rgb,vec3(0.)));
        #include <opaque_fragment>`
      )
    }
    parent.add(new T.Mesh(g, m))
  }
  return { strand, finish, r }
}

function skull(head) {
  const { strand, finish, r } = fibres(head, 171)
  const pos = [],
    colors = [],
    indices = []
  function point(a, b) {
    const y = 0.012 + (0.138 - 0.029 * fade(b, 0, 1.3)) * sin(b)
    const x = 0.155 * cos(b) * sin(a) * (1 - 0.09 * fade(-y, 0.047, 0.12))
    const z = 0.139 * cos(b) * cos(a) + fade(cos(a), 0, 0.42) * sculpt(x, y)
    return new V(x, y, z)
  }
  const cols = 192,
    rows = 108
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < cols; j++) {
      const p = point((2 * PI * j) / cols, PI * (i / rows - 0.5))
      pos.push(...p.toArray())
      colors.push(...faceColor(p.x, p.y, p.z).toArray())
      const k = i * cols + j,
        l = i * cols + ((j + 1) % cols)
      if (i < rows) indices.push(k, l, k + cols, l, l + cols, k + cols)
    }
  const g = geometry(pos, colors, indices)
  head.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true })))
  for (let i = 0; i < 59000; i++) {
    const a = 2 * PI * r(),
      b = Math.asin(2 * r() - 1),
      p = point(a, b)
    const { x, y, z } = p,
      u = abs(x)
    const n = new V().fromBufferAttribute(
      g.attributes.normal,
      Math.round((b / PI + 0.5) * rows) * cols +
        Math.floor((a * cols) / (2 * PI))
    )
    // Keep guard hairs out of the lip seam when the jaw opens.
    if (z > 0.108 && u < 0.031 && y < -0.065 && y > -0.089) continue
    const fluff = 1 - fade(z, 0.055, 0.134)
    const d = new V(
      x * 6,
      0.65 * Math.tanh((y + 0.025) * 34) - fluff * 0.48,
      -0.78
    )
    const len = (0.005 + 0.017 * fluff) * (0.55 + r())
    strand(p, n, d, len, 0.00023 + 0.00039 * r(), faceColor(x, y, z))
  }
  finish()
}

function ear(head, s) {
  const group = new T.Group()
  group.position.set(s * 0.092, 0.056, 0.02)
  group.rotation.set(-0.18, s * 0.39, -s * 0.28)
  head.add(group)
  const { strand, finish, r } = fibres(group, 312)
  const pos = [],
    colors = [],
    faces = []
  function point(u, v) {
    const w = 0.068 * Math.pow(1 - v, 0.62) + 0.0006
    return new V(w * u, 0.138 * v, w * (0.71 * u * u - 0.42) + 0.015 * v)
  }
  const pink = new C(0xd77a66),
    shadow = new C(0x722f21)
  for (let i = 0; i <= 44; i++)
    for (let j = 0; j <= 40; j++) {
      const v = i / 44,
        u = j / 20 - 1,
        k = i * 41 + j
      pos.push(...point(u, v).toArray())
      colors.push(
        ...shadow
          .clone()
          .lerp(pink, fade(v + 0.22 * abs(u), 0.22, 0.93))
          .lerp(honey, fade(abs(u), 0.76, 0.94))
          .toArray()
      )
      if (i && j) faces.push(k - 42, k - 41, k, k - 42, k, k - 1)
    }
  const g = geometry(pos, colors, faces)
  group.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true })))
  const back = g.clone()
  back.deleteAttribute('color')
  group.add(
    new T.Mesh(
      back,
      new T.MeshStandardMaterial({ color: 0xc96929, side: T.BackSide })
    )
  )
  for (let i = 0; i < 4300; i++) {
    const v = r(),
      u = (r() < 0.5 ? 1 : -1) * (0.78 + 0.22 * r()),
      p = point(u, v)
    const n = new V(-1.42 * u, 0.1, 1).normalize()
    const tuft = r() < 0.27
    strand(
      p,
      tuft ? new V(0, 0, 1) : n,
      new V(tuft ? -u : u * 0.22, 0.38, 0.24),
      (0.004 + r() * (tuft ? 0.042 : 0.014)) * (1 - 0.45 * v),
      0.00039,
      tuft ? cream : honey
    )
  }
  finish()
  return group
}

function eye(head, s) {
  // Fit the eyelid boundary to the skull. Only the exposed area changes
  // during a blink, keeping the pupil round and the iris at constant scale.
  const pos = [],
    colors = [],
    faces = [],
    uv = []
  const rows = 36,
    cols = 68
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const k = i * (cols + 1) + j
      pos.push(0, 0, 0)
      colors.push(0, 0, 0)
      uv.push((j / cols) * 2 - 1, (i / rows) * 2 - 1)
      if (i && j) {
        const a = k - cols - 2
        if (s > 0) faces.push(a, a + 1, k, a, k, k - 1)
        else faces.push(a, k, a + 1, a, k - 1, k)
      }
    }
  const g = geometry(pos, colors, faces)
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.23 })
  head.add(new T.Mesh(g, m))
  const dark = new C(0x180d08),
    black = new C(0x0b0806),
    amber = new C(0xc59b60),
    shine = new C(0xfff8de)
  const tint = new C(),
    spark = new C()
  let previous
  function blink(open) {
    if (open > 0.999) open = 1
    if (previous === open) return
    previous = open
    for (let i = 0; i < uv.length / 2; i++) {
      const u = uv[2 * i],
        v = uv[2 * i + 1],
        arc = Math.pow(Math.max(0, 1 - u * u), 0.53)
      const x = s * (0.055 + 0.027 * u),
        dy = 0.024 * v * arc * open * (1 - 0.065 * v)
      const y = -0.015 + dy + 0.003 * u
      const bulge = arc * arc * (1 - v * v * open * open)
      g.attributes.position.setXYZ(i, x, y, depth(x, y) + 0.002 + 0.011 * bulge)
      const px = s * u,
        py = dy / 0.024
      const radius = Math.hypot(u * 1.13, py)
      const angle = Math.atan2(py, u)
      const ray = 0.14 * sin(angle * 37) + 0.09 * cos(63 * angle + radius * 4)
      tint
        .copy(amber)
        .multiplyScalar(0.82 + ray - py * 0.55)
        .lerp(black, 1 - fade(Math.hypot(px * 2.69, py * 1.34), 0.9, 1.04))
        .lerp(
          dark,
          Math.max(fade(radius, 0.9, 1.06), fade(abs(v), 0.85, 0.98), 1 - open)
        )
      const glint =
        bell((px + 0.22) / 0.077) * bell((py - 0.36) / 0.092) +
        0.56 * bell((px - 0.04) / 0.05) * bell((py - 0.48) / 0.06)
      tint.add(spark.copy(shine).multiplyScalar(glint * 2.65 * open))
      g.attributes.color.setXYZ(i, tint.r, tint.g, tint.b)
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true
    g.computeVertexNormals()
  }
  blink(1)
  return blink
}

// Move the chin and its fur together, leaving the upper lip anchored.
function jaw(head) {
  const chin = head.children.slice()
  for (const mesh of chin) {
    const g = mesh.geometry
    const p = g.attributes.position
    const delta = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const weight =
        fade(-p.getY(i), 0.071, 0.096) *
        (1 - fade(abs(p.getX(i)), 0.024, 0.077)) *
        fade(p.getZ(i), 0.03, 0.105)
      delta[i * 3 + 1] = -0.029 * weight
      delta[i * 3 + 2] = -0.009 * weight
    }
    g.morphTargetsRelative = true
    g.morphAttributes.position = [new T.BufferAttribute(delta, 3)]
    mesh.updateMorphTargets()
  }
  const mouth = new T.Mesh(
    new T.PlaneGeometry(1, 1, 32, 12),
    new T.MeshStandardMaterial({ color: 0x370e14, side: T.DoubleSide })
  )
  mouth.name = 'mouth'
  const tongue = new T.Mesh(
    new T.SphereGeometry(1, 28, 16),
    new T.MeshStandardMaterial({ color: 0xe37c82, roughness: 0.46 })
  )
  tongue.name = 'tongue'
  head.add(mouth, tongue)
  const p = mouth.geometry.attributes.position
  const uv = mouth.geometry.attributes.uv
  return (open, lick, drinking) => {
    for (const mesh of chin) mesh.morphTargetInfluences[0] = open
    mouth.visible = tongue.visible = open > 0.025
    if (!mouth.visible) return
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i) * 2 - 1,
        v = 1 - uv.getY(i)
      const x = 0.029 * u
      const y = -0.071 - 0.004 * sin(abs(u) * PI * 0.65)
      const gap = 0.035 * open * Math.pow(Math.max(0, 1 - u * u), 0.66)
      p.setXYZ(i, x, y - v * gap, depth(x, y) + 0.0025 - 0.013 * v * open)
    }
    p.needsUpdate = true
    mouth.geometry.computeVertexNormals()
    if (drinking && lick > 0) {
      // Anchor inside the moving lip gap. The rear quarter stays in
      // the mouth as the tip reaches down to the milk and retracts.
      const lip = (p.count - 1) / 2
      const angle = 0.48 + 0.27 * lick
      const reach = 0.045 * lick
      const offset = reach / 3
      tongue.rotation.x = angle
      tongue.scale.set(0.017 * open, 0.01 * open, reach - offset)
      tongue.position.set(
        0,
        p.getY(lip) - offset * sin(angle),
        p.getZ(lip) + offset * cos(angle)
      )
      return
    }
    tongue.scale.set(0.014 * open, 0.006 * open, 0.009 * open + 0.026 * lick)
    tongue.rotation.x = 0.27 + 0.56 * lick
    tongue.position.set(
      0,
      -0.071 - 0.026 * open - 0.009 * lick,
      depth(0, -0.071) - 0.012 * open + 0.026 * lick
    )
  }
}

export function kittenFace(head) {
  skull(head)
  const moveJaw = jaw(head)
  const whiskers = [],
    ears = [],
    eyes = []
  const r = random(978)
  function line(points, radius, color) {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y, d]) => new V(x, y, depth(x, y) + d))
    )
    head.add(
      new T.Mesh(
        new T.TubeGeometry(curve, 12, radius, 6),
        new T.MeshStandardMaterial({ color })
      )
    )
  }
  // Rounded triangular nose with a shallow groove down to the split lip.
  const noseY = -0.049
  const noseZ = depth(0, noseY)
  const nose = new T.SphereGeometry(1, 36, 22)
  const p = nose.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    p.setXYZ(
      i,
      x * 0.0145 * (1 + 0.28 * y),
      noseY + y * 0.0075,
      noseZ + 0.0014 + 0.0045 * z - 0.001 * x * x
    )
  }
  nose.computeVertexNormals()
  head.add(
    new T.Mesh(
      nose,
      new T.MeshStandardMaterial({ color: 0xd07569, roughness: 0.43 })
    )
  )
  line(
    [
      [0, -0.055, 0.002],
      [0, -0.063, 0.002],
      [0, -0.071, 0.002],
    ],
    0.001,
    0x632d21
  )
  for (const s of [-1, 1]) {
    ears.push(ear(head, s))
    eyes.push(eye(head, s))
    line(
      [
        [0, -0.071, 0.002],
        [s * 0.011, -0.074, 0.002],
        [s * 0.022, -0.075, 0.002],
        [s * 0.03, -0.074, 0.002],
      ],
      0.001,
      0x673e2f
    )
    const nostril = new T.Mesh(
      new T.SphereGeometry(1, 16, 10),
      new T.MeshStandardMaterial({ color: 0x50201a })
    )
    nostril.scale.set(0.0034, 0.00145, 0.00095)
    nostril.position.set(s * 0.0088, noseY, noseZ + 0.0041)
    nostril.rotation.z = s * 0.48
    head.add(nostril)
    for (let j = 0; j < 13; j++) {
      const v = j / 12
      const x = s * (0.032 + r() * 0.017),
        y = -0.049 - v * 0.022 + r() * 0.003
      const path = new T.QuadraticBezierCurve3(
        new V(x, y, depth(x, y) + 0.001),
        new V(
          s * (0.118 + 0.009 * r()),
          -0.011 - v * 0.068,
          noseZ + 0.008 * r()
        ),
        new V(
          s * (0.204 + r() * 0.045),
          -0.02 - 0.157 * v,
          0.136 - v * 0.046 + r() * 0.013
        )
      )
      const points = path.getPoints(12)
      for (let k = 0; k < 12; k++)
        whiskers.push(...points[k].toArray(), ...points[k + 1].toArray())
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(whiskers, 3))
  head.add(
    new T.LineSegments(
      g,
      new T.LineBasicMaterial({
        color: 0xfff0d7,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    )
  )
  return (t, call, lick, squint, attention = 0, drinking = 0) => {
    moveJaw(Math.max(call, lick * 0.76), lick, drinking)
    const blink = 1 - 0.96 * Math.max(0, cos(2.4 * t - 2.7)) ** 180
    eyes.forEach((update) => update(blink * (1 - 0.86 * squint)))
    ears.forEach(
      (ear, i) =>
        (ear.rotation.y =
          attention + (2 * i - 1) * (0.39 + 0.26 * Math.max(0, cos(3 * t + i * 2)) ** 18))
    )
  }
}
