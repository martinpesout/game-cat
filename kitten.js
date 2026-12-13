import * as T from 'three'
import { kittenFace, fibres } from './kitten-face.js'
import { coat } from './coat.js'
import { pawModel } from './paws.js'

const { PI, cos, sin } = Math
const white = new T.Color(0xdec0a0),
  gold = new T.Color(0xcf7633),
  red = new T.Color(0x803715)
function tiger(t, a) {
  const stripe =
    Math.max(0, cos(39 * t + sin(4 * a + t * 8) * 1.45 + 0.28 * cos(13 * a))) **
    3
  return gold
    .clone()
    .lerp(red, 0.78 * stripe)
    .lerp(white, T.MathUtils.smoothstep(-sin(a), 0.59, 0.97))
}

export function kitten() {
  const root = new T.Group(),
    head = new T.Group()
  root.add(head)
  head.position.set(0, 0.34, 0.241)
  const torso = new T.Group()
  root.add(torso)
  coat(
    torso,
    [
      [-0.368, 0.264, 0, 0],
      [-0.294, 0.254, 0.112, 0.122],
      [-0.16, 0.244, 0.134, 0.153],
      [-0.01, 0.244, 0.123, 0.123],
      [0.128, 0.262, 0.121, 0.112],
      [0.2, 0.289, 0.106, 0.102],
      [0.287, 0.302, 0, 0],
    ],
    28,
    42500,
    false,
    tiger
  )
  const expression = kittenFace(head)
  const ball = new T.SphereGeometry(1, 32, 20)
  function oval(parent, c, x, y, z, w, h, d) {
    const material =
      typeof c === 'number' ? new T.MeshStandardMaterial({ color: c }) : c
    const m = new T.Mesh(ball, material)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    parent.add(m)
    return m
  }
  const paw = pawModel()
  const forelegs = [],
    hindLegs = []
  for (const s of [-1, 1]) {
    for (const rear of [false, true]) {
      const leg = new T.Group()
      const raised = !rear && s > 0
      const parent = rear ? root : new T.Group()
      parent.add(leg)
      if (rear) leg.position.set(s * 0.076, 0.156, -0.228 + s * 0.034)
      else {
        root.add(parent)
        leg.position.set(0, -0.107, 0)
      }
      leg.rotation.x = PI / 2
      coat(
        leg,
        [
          [-0.172, 0, 0, 0],
          [-0.112, 0, rear ? 0.066 : 0.052, rear ? 0.098 : 0.059],
          [
            -0.029,
            rear ? 0.035 : -0.012,
            rear ? 0.057 : 0.043,
            rear ? 0.062 : 0.046,
          ],
          [0.035, rear ? -0.022 : 0, 0.037, 0.038],
          [0.092, 0, 0.034, 0.035],
          [0.132, 0, 0.032, 0.034],
          [0.142, 0, 0, 0],
        ],
        64,
        5500,
        false,
        (t, a) => tiger(t, a).lerp(white, T.MathUtils.smoothstep(t, 0.61, 0.8))
      )
      const foot = paw.clone()
      foot.position.copy(leg.position)
      foot.position.y -= 0.123
      foot.position.z += 0.013
      if (rear) hindLegs.push({ leg, foot, s })
      else forelegs.push({ shoulder: parent, foot, s, raised })
      foot.scale.set(1.04, 1, 0.95)
      parent.add(foot)
    }
  }
  const tail = new T.Group()
  tail.position.set(0, 0.265, -0.292)
  root.add(tail)
  const curve = new T.CatmullRomCurve3(
    [
      [0, 0, 0],
      [0.025, 0.062, -0.144],
      [0.064, 0.185, -0.226],
      [0.115, 0.322, -0.209],
      [0.19, 0.36, -0.154],
      [0.24, 0.327, -0.104],
    ].map((p) => new T.Vector3(...p))
  )
  const tube = new T.TubeGeometry(curve, 64, 0.031, 16, false)
  const color = []
  for (let i = 0; i < tube.attributes.position.count; i++) {
    const u = tube.attributes.uv.getX(i)
    color.push(
      ...gold
        .clone()
        .lerp(red, 0.82 * Math.max(0, sin(u * 39)) ** 2)
        .lerp(white, T.MathUtils.smoothstep(u, 0.86, 0.96))
        .toArray()
    )
  }
  tube.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  tail.add(new T.Mesh(tube, new T.MeshStandardMaterial({ vertexColors: true })))
  oval(tail, 0xe3bb8a, 0.24, 0.327, -0.104, 0.031, 0.031, 0.031)
  const brush = fibres(tail, 38)
  for (let i = 0; i < 16500; i++) {
    const u = brush.r(),
      a = 2 * PI * brush.r()
    const axis = curve.getTangentAt(u)
    const n = new T.Vector3(1, 0, 0)
      .cross(axis)
      .normalize()
      .applyAxisAngle(axis, a)
    const tint = gold
      .clone()
      .lerp(red, 0.79 * Math.max(0, sin(u * 39)) ** 2)
      .lerp(white, T.MathUtils.smoothstep(u, 0.86, 0.96))
    brush.strand(
      curve.getPointAt(u).addScaledVector(n, 0.031),
      n,
      axis,
      0.012 + 0.019 * brush.r(),
      0.00068,
      tint
    )
  }
  // Carry the coat over the rounded tip of the tail.
  const end = curve.getPointAt(1)
  const tangent = curve.getTangentAt(1)
  for (let i = 0; i < 1800; i++) {
    const theta = brush.r() * 2 * PI,
      y = brush.r() * 2 - 1,
      w = Math.sqrt(1 - y * y)
    const n = new T.Vector3(cos(theta) * w, y, sin(theta) * w)
    if (n.dot(tangent) < 0) n.negate()
    brush.strand(
      end.clone().addScaledVector(n, 0.031),
      n,
      tangent.clone(),
      0.008 + 0.012 * brush.r(),
      0.0006,
      white
    )
  }
  brush.finish()
  const shade = new T.Mesh(
    new T.PlaneGeometry(0.61, 0.93),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){gl_FragColor=vec4(.02,.01,0.,.75*(1.-smoothstep(.1,.5,length(v-.5))));}',
    })
  )
  shade.rotation.x = -PI / 2
  shade.position.y = 0.014
  root.add(shade)
  for (const { foot } of [...forelegs, ...hindLegs]) {
    const contact = shade.clone()
    contact.position.set(foot.position.x, 0.016, foot.position.z + 0.02)
    contact.scale.set(0.29, 0.215, 1)
    foot.userData.contact = contact
    root.add(contact)
  }
  root.traverse((obj) => {
    if (obj.isMesh && obj.material.isMeshStandardMaterial) {
      obj.receiveShadow = true
      obj.castShadow = !!obj.geometry.index
    }
  })
  function animate(t, sit = 0, gaze = 0, resting = false) {
    // Draw the shoulders under the chest as the haunches settle.
    // Counter-rotate each wrist so the pads stay flat on the ground.
    for (const { shoulder, foot, s, raised } of forelegs) {
      const reaching = raised && !resting
      const x = s * T.MathUtils.lerp(raised ? 0.079 : 0.076, 0.058, sit)
      const z = T.MathUtils.lerp(raised ? 0.14 : 0.13, 0.054, sit)
      const angle = reaching ? -0.67 - 0.095 * sin(2 * t) : -0.105 * sit
      shoulder.rotation.x = angle
      foot.rotation.x = reaching ? 0.87 : -angle
      const height = reaching ? 0.263 : 0.033 - foot.position.y * cos(angle) + foot.position.z * sin(angle)
      shoulder.position.set(x, height, z)
      const contact = foot.userData.contact
      contact.visible = !reaching
      contact.position.set(x, 0.016, z + foot.position.y * sin(angle) + foot.position.z * cos(angle) + 0.02)
    }
    torso.rotation.x = -0.52 * sit
    torso.scale.z = 1 - 0.2 * sit
    torso.position.z = 0.107 * sit
    torso.position.y = 0.008 * sit
    for (const { leg, foot, s } of hindLegs) {
      leg.position.y = 0.156 - 0.041 * sit
      leg.position.z = -0.228 + s * 0.034 + (0.065 - s * 0.034) * sit
      leg.rotation.x = PI / 2 - 0.76 * sit
      leg.scale.x = 1 + 0.26 * sit
      foot.position.z = -0.215 + s * 0.034 + (0.158 - s * 0.034) * sit
      foot.position.x = s * (0.076 + 0.019 * sit)
      foot.userData.contact.position.set(
        foot.position.x,
        0.016,
        foot.position.z + 0.02
      )
    }
    head.position.z = 0.241 - 0.136 * sit
    head.position.y = 0.34 + 0.089 * sit + 0.003 * sin(4 * t)
    head.rotation.set(
      0.085 + 0.058 * sin(2 * t) - 0.16 * sit,
      gaze + 0.145 * cos(t * 1.6),
      0.084 * sin(t * 2.7)
    )
    tail.position.y = 0.265 - 0.136 * sit
    tail.rotation.set(
      0,
      0.38 * sin(2.4 * t) * (1 - 0.8 * sit) - 1.12 * sit,
      -1.03 * sit,
      'YXZ'
    )
    expression(t)
  }
  animate(0)
  return { root, animate }
}
