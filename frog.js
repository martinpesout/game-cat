import * as T from 'three'
import { random } from './world.js'

const up = new T.Vector3(0, 1, 0)
const { sin, cos, PI } = Math
const { smoothstep, lerp } = T.MathUtils

function skinTexture() {
  const r = random(1832)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#b7a688'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 4300; i++) {
    const x = r() * 512,
      y = r() * 512
    const radius = i < 210 ? 3 + r() ** 2 * 22 : 0.7 + r() ** 5 * 4
    ctx.fillStyle =
      i < 210
        ? 'rgba(57,42,26,.32)'
        : i % 3
        ? 'rgba(65,49,32,.16)'
        : 'rgba(232,214,177,.29)'
    const angle = r() * PI
    for (const shift of [-512, 0, 512]) {
      if (x + shift + radius < 0 || x + shift - radius > 512) continue
      ctx.beginPath()
      ctx.ellipse(
        x + shift,
        y,
        radius,
        radius * (0.42 + r() * 0.36),
        angle,
        0,
        2 * PI
      )
      ctx.fill()
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function shell(sections, head = false) {
  const spine = sections[0].map(
    (_, column) =>
      new T.CatmullRomCurve3(
        sections.map((ring, i) => new T.Vector3(i, ring[column], 0)),
        false,
        'catmullrom'
      )
  )
  const back = new T.Color(0x9c7d4d),
    sides = new T.Color(0x9e825e)
  const underside = new T.Color(0xe4d2ad),
    patch = new T.Color(0x463023)
  const color = new T.Color()
  const positions = [],
    colors = [],
    uv = [],
    indices = []
  const rows = 54,
    divisions = 44
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    const [z, y, w, h] = spine.map((curve) => curve.getPoint(t).y)
    for (let i = 0; i <= divisions; i++) {
      const u = i / divisions,
        a = u * 2 * PI
      const up = sin(a),
        side = Math.abs(cos(a))
      const ridge = head
        ? 0
        : 0.0027 * Math.exp(-((up - 0.6) ** 2) * 135) * sin(t * PI) ** 1.4
      positions.push(
        Math.max(0.00025, w) * cos(a),
        y + Math.max(0.00025, h) * up + ridge,
        z
      )
      uv.push(u, t)
      color.copy(sides).lerp(back, smoothstep(up, 0.36, 0.91))
      color.lerp(underside, 1 - smoothstep(up, -0.57, -0.19))
      if (head) {
        const mask =
          (1 - smoothstep(Math.abs(up - 0.05 * sin(t * 4)), 0.19, 0.36)) *
          smoothstep(side, 0.73, 0.97) *
          (1 - smoothstep(t, 0.48, 0.92))
        color.lerp(patch, 0.94 * mask)
      } else {
        const marks = 0.5 + 0.5 * sin(u * 50 + t * 25) * cos(u * 29 - t * 44)
        color.lerp(
          patch,
          0.32 * smoothstep(marks, 0.54, 0.88) * smoothstep(up, -0.25, 0.25)
        )
      }
      colors.push(color.r, color.g, color.b)
      if (i === divisions || j === rows) continue
      const k = j * (divisions + 1) + i
      indices.push(
        k,
        k + 1,
        k + divisions + 1,
        k + 1,
        k + divisions + 2,
        k + divisions + 1
      )
    }
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  const normals = mesh.attributes.normal
  for (let i = 0; i <= rows; i++) {
    const first = i * (divisions + 1),
      last = first + divisions
    const n = new T.Vector3()
      .fromBufferAttribute(normals, first)
      .add(new T.Vector3().fromBufferAttribute(normals, last))
      .normalize()
    normals.setXYZ(first, n.x, n.y, n.z)
    normals.setXYZ(last, n.x, n.y, n.z)
  }
  return mesh
}

export function frogModel() {
  const root = new T.Group()
  const ball = new T.SphereGeometry(1, 26, 18)
  const skinMap = skinTexture()
  const skin = new T.MeshStandardMaterial({
    map: skinMap,
    bumpMap: skinMap,
    bumpScale: 0.0018,
    roughness: 0.5,
    color: 0xab8b64,
  })
  const mat = (color, roughness = 0.58) =>
    new T.MeshStandardMaterial({ color, roughness })
  const belly = mat(0xb8a385),
    dark = mat(0x3e2d22),
    iris = mat(0x9d7843, 0.27)
  const pupil = mat(0x130e08, 0.17),
    gloss = mat(0xdac6a0, 0.23)
  const tongueMaterial = mat(0xaa615a, 0.37)
  function part(parent, material, x, y, z, w, h, d) {
    const mesh = new T.Mesh(ball, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  const trunk = new T.Group()
  root.add(trunk)
  const shapedSkin = skin.clone()
  shapedSkin.vertexColors = true
  shapedSkin.color.setHex(0xffffff)
  trunk.add(
    new T.Mesh(
      shell([
        [-0.084, 0.046, 0, 0],
        [-0.074, 0.048, 0.024, 0.022],
        [-0.05, 0.051, 0.041, 0.031],
        [-0.015, 0.057, 0.044, 0.035],
        [0.015, 0.057, 0.04, 0.03],
        [0.043, 0.056, 0.032, 0.024],
        [0.059, 0.057, 0.009, 0.01],
        [0.066, 0.057, 0, 0],
      ]),
      shapedSkin
    )
  )
  const head = new T.Group()
  head.position.set(0, 0.057, 0.028)
  trunk.add(head)
  head.add(
    new T.Mesh(
      shell(
        [
          [-0.022, 0.003, 0, 0],
          [-0.014, 0.004, 0.029, 0.017],
          [0.001, 0.008, 0.035, 0.025],
          [0.018, 0.006, 0.034, 0.022],
          [0.036, 0.001, 0.025, 0.014],
          [0.054, -0.003, 0.015, 0.008],
          [0.062, -0.004, 0, 0.001],
        ],
        true
      ),
      shapedSkin
    )
  )
  const jaw = new T.Group()
  jaw.position.set(0, -0.013, -0.012)
  head.add(jaw)
  const jawSkin = skin.clone()
  jawSkin.color.copy(belly.color)
  part(jaw, jawSkin, 0, -0.002, 0.04, 0.028, 0.0078, 0.034)
  part(jaw, dark, 0, 0.003, 0.047, 0.026, 0.0024, 0.024)
  const throat = part(jaw, jawSkin, 0, -0.006, 0.023, 0.017, 0.005, 0.02)
  const eyes = []
  const legs = []
  function bone() {
    return part(root, skin, 0, 0, 0, 1, 1, 1)
  }
  for (const s of [-1, 1]) {
    const tympanum = part(
      head,
      skin,
      s * 0.032,
      0.002,
      -0.006,
      0.0029,
      0.008,
      0.009
    )
    tympanum.rotation.z = -s * 0.12
    const opening = part(
      head,
      dark,
      s * 0.015,
      0.002,
      0.05,
      0.0017,
      0.0012,
      0.0027
    )
    opening.rotation.z = s * 0.52
    part(head, skin, s * 0.027, 0.018, 0.012, 0.014, 0.017, 0.017)
    const eye = new T.Group()
    eye.position.set(s * 0.034, 0.024, 0.018)
    eye.rotation.y = s * 0.88
    eye.rotation.x = -0.19
    head.add(eye)
    part(eye, dark, 0, 0, 0, 0.0105, 0.0095, 0.0075)
    part(eye, iris, 0, 0, 0.0036, 0.0092, 0.0081, 0.0062)
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * PI * 2
      const fleck = part(
        eye,
        i % 4 === 0 ? dark : iris,
        0.0077 * cos(a),
        0.0069 * sin(a),
        0.0066,
        0.001,
        0.00055,
        0.00045
      )
      fleck.rotation.z = a
    }
    part(eye, pupil, 0, 0.0007, 0.0086, 0.0077, 0.00275, 0.0018)
    part(eye, gloss, -0.0021, 0.0027, 0.0101, 0.0015, 0.0009, 0.00045)
    eyes.push(eye)
    const foot = new T.Group(),
      hand = new T.Group()
    root.add(foot, hand)
    for (let i = 0; i < 5; i++) {
      const toe = part(
        foot,
        skin,
        (i - 2) * 0.0058,
        0,
        0.012,
        0.0027,
        0.0023,
        0.016 - Math.abs(i - 2.4) * 0.003
      )
      toe.rotation.y = (i - 2) * 0.23
      if (i < 4)
        part(hand, skin, (i - 1.5) * 0.004, 0, 0.006, 0.0018, 0.0018, 0.008)
    }
    legs.push({
      s,
      thigh: bone(),
      shin: bone(),
      upper: bone(),
      fore: bone(),
      foot,
      hand,
    })
  }
  function place(mesh, a, b, width, depth = width) {
    mesh.position.copy(a).lerp(b, 0.5)
    mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    mesh.scale.set(width, a.distanceTo(b) * 0.55, depth)
  }
  const rings = 20,
    sides = 8
  const tongueGeometry = new T.BufferGeometry()
  const tonguePositions = new T.BufferAttribute(
    new Float32Array((rings + 1) * sides * 3),
    3
  )
  tonguePositions.setUsage(T.DynamicDrawUsage)
  tongueGeometry.setAttribute('position', tonguePositions)
  const faces = []
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < sides; i++) {
      const k = j * sides + i,
        l = j * sides + ((i + 1) % sides)
      faces.push(k, l, k + sides, l, l + sides, k + sides)
    }
  tongueGeometry.setIndex(faces)
  const tongue = new T.Mesh(tongueGeometry, tongueMaterial)
  tongue.frustumCulled = false
  root.add(tongue)
  const tip = part(root, tongueMaterial, 0, 0, 0, 0.0055, 0.0036, 0.006)
  const mouth = new T.Vector3()
  function pose(time, leap, target, reach, blinkOnCatch = 0, calling = 0) {
    throat.scale.x = 0.017 + 0.005 * calling
    throat.scale.y = 0.005 + 0.009 * calling
    throat.position.y = -0.006 - 0.003 * calling
    const stretch = smoothstep(leap, 0, 0.27) * (1 - smoothstep(leap, 0.48, 1))
    const land = smoothstep(leap, 0.7, 0.9) * (1 - smoothstep(leap, 0.94, 1))
    const breath = Math.sin(time * 4.1) * 0.0014
    trunk.position.y = 0.008 * stretch - 0.007 * land + breath
    trunk.rotation.x = -0.3 * stretch + 0.19 * Math.max(0, (leap - 0.66) / 0.34)
    jaw.rotation.x =
      reach > 0 ? 0.27 * Math.sin(Math.PI * Math.min(0.95, reach / 1.5)) : 0
    const blink = Math.max(
      blinkOnCatch,
      Math.max(0, Math.cos(time * 1.67)) ** 150
    )
    for (const eye of eyes) eye.scale.y = 1 - 0.91 * blink
    for (const { s, thigh, shin, upper, fore, foot, hand } of legs) {
      const hip = new T.Vector3(s * 0.031, 0.046, -0.037)
      const knee = new T.Vector3(
        s * (0.059 - 0.014 * stretch),
        0.031,
        0.003 - 0.083 * stretch
      )
      const ankle = new T.Vector3(
        s * (0.051 - 0.02 * stretch),
        0.009 + 0.025 * stretch,
        -0.057 - 0.1 * stretch
      )
      const elbow = new T.Vector3(s * 0.046, 0.024, 0.031 + 0.015 * stretch)
      const wrist = new T.Vector3(
        s * 0.039,
        0.006 + 0.03 * stretch - 0.003 * land,
        0.048 + 0.043 * stretch + 0.02 * land
      )
      place(thigh, hip, knee, 0.019, 0.019)
      place(shin, knee, ankle, 0.01, 0.013)
      place(upper, new T.Vector3(s * 0.031, 0.052, 0.043), elbow, 0.0085)
      place(fore, elbow, wrist, 0.0056)
      foot.position.copy(ankle)
      foot.rotation.y = s * 0.22
      hand.position.copy(wrist)
    }
    tip.visible = Boolean(target && reach > 0)
    tongue.visible = tip.visible
    if (!tip.visible) return
    root.updateMatrixWorld(true)
    mouth.copy(head.localToWorld(new T.Vector3(0, -0.012, 0.059)))
    root.worldToLocal(mouth)
    const destination = root.worldToLocal(target.clone())
    const end = mouth.clone().lerp(destination, reach)
    const direction = end.clone().sub(mouth)
    const sideways = direction.clone().cross(up).normalize()
    if (sideways.lengthSq() < 1e-10) sideways.set(1, 0, 0)
    const tangent = new T.Vector3(),
      vertical = new T.Vector3()
    for (let j = 0; j <= rings; j++) {
      const t = j / rings,
        bow = 0.014 * reach
      const center = mouth.clone().lerp(end, t)
      center.y -= sin(t * PI) * bow
      tangent.copy(direction)
      tangent.y -= PI * cos(t * PI) * bow
      vertical.copy(tangent).cross(sideways).normalize()
      const width = lerp(0.0048, 0.0023, t)
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * PI * 2
        const point = center
          .clone()
          .addScaledVector(sideways, cos(a) * width)
          .addScaledVector(vertical, sin(a) * width * 0.72)
        tonguePositions.setXYZ(j * sides + i, point.x, point.y, point.z)
      }
    }
    tonguePositions.needsUpdate = true
    tongueGeometry.computeVertexNormals()
    tip.position.copy(end)
    return root.localToWorld(end)
  }
  pose(0, 0, null, 0)
  return { root, pose }
}
