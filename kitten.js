import * as T from 'three'
import { kittenFace, fibres } from './kitten-face.js?gaze'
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
  const tailRoot = new T.Vector3(0, 0.265, -0.292)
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
  // Pitch the skeleton about its centre of mass, leaving contact shadows level.
  const balance = new T.Group()
  const skeleton = new T.Group()
  balance.position.y = 0.25
  skeleton.position.y = -0.25
  skeleton.add(...root.children)
  balance.add(skeleton)
  root.add(balance)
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
  const haunchShadow = shade.clone()
  haunchShadow.position.set(0, 0.015, -0.165)
  haunchShadow.scale.set(0.73, 0.38, 1)
  root.add(haunchShadow)
  root.traverse((obj) => {
    if (obj.isMesh && obj.material.isMeshStandardMaterial) {
      obj.receiveShadow = true
      obj.castShadow = !!obj.geometry.index
    }
  })
  // Shape the skin and guard hairs together in the seated pose.
  const cushion = []
  function prepareContact(part, thigh = false) {
    part.updateWorldMatrix(true, true)
    const p = new T.Vector3()
    for (const mesh of part.children) {
      const geometry = mesh.geometry
      const vertices = geometry.attributes.position
      const delta = new Float32Array(vertices.count * 3)
      const hip = thigh && new Float32Array(delta.length)
      const toLocal = new T.Matrix3().setFromMatrix4(mesh.matrixWorld).invert()
      const offset = new T.Vector3()
      for (let i = 0; i < vertices.count; i++) {
        p.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld)
        offset.set(0, 0, 0)
        if (thigh) {
          // Keep the thigh upright over the folded hock. Rotate whole
          // cross-sections so the back of the thigh retains its volume.
          const height = -vertices.getZ(i)
          const upper = T.MathUtils.smoothstep(height, 0.045, 0.17)
          const depth = vertices.getY(i) * (1 - 0.26 * upper) + 0.022 * upper
          offset.x = -0.035 * Math.sign(part.position.x) * upper * upper
          const bend = T.MathUtils.smoothstep(height, -0.045, 0.075)
          const angle = part.rotation.x + bend * (PI / 2 - part.rotation.x)
          offset.y =
            part.position.y + height * sin(angle) + depth * cos(angle) - p.y
          offset.z =
            part.position.z - height * cos(angle) + depth * sin(angle) - p.z
        }
        offset.y += Math.max(0, 0.003 - 0.88 * (p.y + offset.y))
        offset.applyMatrix3(toLocal)
        offset.toArray(delta, 3 * i)
        // Curve the upper thigh into the hip before the seated fold takes over.
        // Leave the knee and hock free to swing with the lower leg.
        if (hip) {
          const upper = T.MathUtils.smoothstep(-vertices.getZ(i), 0.02, 0.155)
          const side = Math.sign(part.position.x)
          hip[3 * i] = -side * 0.036 * upper * upper
          hip[3 * i + 1] =
            (0.054 - 0.019 * side - 0.25 * vertices.getY(i)) * upper
        }
      }
      geometry.morphTargetsRelative = true
      geometry.morphAttributes.position = [new T.BufferAttribute(delta, 3)]
      if (hip)
        geometry.morphAttributes.position.push(new T.BufferAttribute(hip, 3))
      mesh.updateMorphTargets()
      cushion.push(mesh)
    }
  }
  function animate(
    t,
    sit = 0,
    gaze = 0,
    resting = false,
    call = 0,
    wash = -1,
    nap = 0,
    gesture = {}
  ) {
    const {
      tuck = 0,
      duck = 0,
      stretch = 0,
      yawn = 0,
      attention = 0,
      sleep = nap,
      air = 0,
      descent = 0,
      dip = 0,
      lap = 0,
      stride = 0,
      swat = 0,
      landing = 0,
    } = gesture
    const pitch = air * (-0.37 + 0.7 * descent)
    balance.rotation.x = pitch
    shade.visible = air < 0.05
    const ease = (a, b) => T.MathUtils.smoothstep(wash, a, b)
    const lift = ease(0, 0.52) - ease(2.56, 3.16)
    const lick =
      ease(0.5, 0.67) - ease(0.68, 0.84) + ease(0.9, 1.08) - ease(1.09, 1.26)
    const wipe =
      ease(1.26, 1.7) - ease(1.72, 2.1) + ease(2.1, 2.35) - ease(2.36, 2.68)
    const cheek = ease(1.19, 1.55) - ease(2.48, 2.84)
    // Draw the shoulders under the chest as the haunches settle.
    // Counter-rotate each wrist so the pads stay flat on the ground.
    for (const { shoulder, foot, s, raised } of forelegs) {
      const reaching = raised && !resting
      const x = s * T.MathUtils.lerp(raised ? 0.079 : 0.076, 0.058, sit)
      const z = T.MathUtils.lerp(raised ? 0.14 : 0.13, 0.054, sit)
      const angle = reaching
        ? -0.67 - 0.095 * sin(2 * t)
        : -0.105 * sit - 1.14 * nap
      const swing = s * stride
      shoulder.rotation.x =
        angle -
        0.48 * landing -
        1.07 * stretch -
        air * (0.95 - 0.48 * descent + 0.07 * s) -
        swing * 0.38 -
        (raised ? swat * 1.02 : 0)
      foot.rotation.x = reaching ? 0.87 : -shoulder.rotation.x
      const height = reaching
        ? 0.263
        : 0.033 -
          foot.position.y * cos(shoulder.rotation.x) +
          foot.position.z * sin(shoulder.rotation.x)
      shoulder.position.set(x, height, z - 0.04 * nap)
      shoulder.position.y +=
        0.035 * Math.max(0, swing) + 0.08 * air + (raised ? 0.035 * swat : 0)
      if (air) {
        shoulder.position.y = T.MathUtils.lerp(shoulder.position.y, 0.263, air)
        foot.rotation.x -= air * (0.69 - 0.45 * descent)
      }
      shoulder.position.z += 0.06 * stretch + (raised ? 0.08 * swat : 0)
      const contact = foot.userData.contact
      if (raised && lift > 0) {
        // Raise the wrist to the muzzle, then sweep it over the near ear.
        shoulder.rotation.x -= lift * 1.14 + wipe * 0.84
        shoulder.position.x += lift * (0.071 * cheek - 0.015)
        shoulder.position.z += lift * (0.062 * cheek - 0.036)
        foot.rotation.x = -shoulder.rotation.x - lift * (1.54 - 0.61 * wipe)
      }
      contact.visible =
        !air &&
        swing <= 0 &&
        !(raised && swat) &&
        !reaching &&
        !(raised && lift > 0.04)
      contact.position.set(
        x,
        0.016,
        z +
          foot.position.y * sin(shoulder.rotation.x) +
          foot.position.z * cos(shoulder.rotation.x) +
          0.02
      )
    }
    const settle = T.MathUtils.smoothstep(sit, 0.45, 1)
    for (const { morphTargetInfluences: weights } of cushion) {
      weights[0] = settle
      if (weights.length > 1) weights[1] = 1 - settle
    }
    haunchShadow.visible = settle > 0
    haunchShadow.scale.x = 0.76 * settle
    torso.rotation.x = -0.52 * sit + 0.33 * stretch + 0.17 * swat
    torso.scale.y = 1 - 0.19 * nap - 0.1 * landing
    torso.scale.z = 1 - 0.2 * sit
    torso.position.z = 0.107 * sit - 0.065 * stretch - 0.025 * swat
    torso.position.y =
      0.008 * sit - 0.018 * settle - nap * (0.072 + 0.004 * sin(t * 3))
    for (const { leg, foot, s } of hindLegs) {
      leg.position.y =
        0.156 - 0.025 * landing - 0.069 * nap - 0.041 * sit - 0.034 * settle
      leg.position.z = -0.228 + s * 0.034 + (0.065 - s * 0.034) * sit
      leg.rotation.x =
        PI / 2 - 0.46 * landing - 0.83 * nap - 0.76 * sit - 0.31 * settle
      leg.scale.x = 1 + 0.34 * sit
      foot.position.y = 0.033 - 0.004 * settle
      foot.position.z =
        -0.215 + nap * 0.13 + s * 0.034 + (0.167 - s * 0.034) * sit
      foot.position.z += 0.06 * landing
      foot.position.z -= 0.085 * s * stride
      foot.position.y += 0.035 * Math.max(0, -s * stride)
      leg.rotation.x += 0.33 * s * stride
      // Extend behind the hips at takeoff, then gather the hocks under
      // the belly. Keep each paw on the end of its rotating lower leg.
      const sweep = air * (0.69 - 1.36 * descent)
      leg.rotation.x += sweep
      leg.position.y += 0.028 * air
      leg.position.z -= 0.035 * sin(sweep)
      foot.position.y += 0.028 * air + 0.123 * (1 - cos(sweep))
      foot.position.z -= 0.158 * sin(sweep)
      foot.rotation.x = 0.68 * sweep
      foot.userData.contact.visible = !air && s * stride >= 0
      foot.position.x = s * (0.076 + 0.019 * sit)
      foot.userData.contact.position.set(
        foot.position.x,
        0.016,
        foot.position.z + 0.02
      )
    }
    head.position.z = 0.241 - 0.136 * sit
    head.position.y = 0.34 + 0.089 * sit - 0.014 * settle + 0.003 * sin(4 * t)
    head.rotation.set(
      0.085 + 0.058 * sin(2 * t) - 0.16 * sit,
      gaze + 0.145 * cos(t * 1.6),
      0.084 * sin(t * 2.7)
    )
    if (attention) {
      head.rotation.y = T.MathUtils.lerp(
        head.rotation.y,
        gesture.gaze,
        attention
      )
      head.rotation.x += gesture.tilt * attention
    }
    head.position.y -=
      0.044 * landing + nap * 0.182 + 0.122 * stretch + 0.074 * swat
    head.position.y -= .204 * duck
    head.position.z -= .052 * duck
    head.rotation.x += .19 * duck
    head.rotation.x -= 0.75 * pitch
    head.rotation.y *= 1 - air
    head.rotation.z *= 1 - air
    head.rotation.x += 0.23 * stretch + 0.34 * swat - 0.32 * yawn
    head.rotation.y *= 1 - 0.91 * sleep
    head.rotation.z *= 1 - 0.92 * sleep
    head.rotation.x *= 1 - 0.85 * sleep
    head.rotation.x += nap * 0.15 - 0.092 * call
    if (dip) {
      head.position.y = T.MathUtils.lerp(
        head.position.y,
        0.29 - 0.006 * lap,
        dip
      )
      head.position.z += 0.05 * dip
      head.rotation.x = T.MathUtils.lerp(
        head.rotation.x,
        0.59 + 0.025 * lap,
        dip
      )
      head.rotation.y *= 1 - dip
      head.rotation.z *= 1 - dip
      torso.rotation.x += 0.13 * dip
      torso.position.z -= 0.014 * dip
    }
    if (gesture.retrieve) {
      const bend = gesture.retrieve
      head.rotation.x = T.MathUtils.lerp(head.rotation.x, 0.81, bend)
      head.rotation.y *= 1 - bend
      head.rotation.z *= 1 - bend
      head.position.y = T.MathUtils.lerp(head.position.y, 0.199, bend)
      head.position.z = T.MathUtils.lerp(head.position.z, 0.308, bend)
      torso.rotation.x += 0.24 * bend
    }
    if (lift > 0) {
      head.rotation.x = T.MathUtils.lerp(
        head.rotation.x,
        0.34 + 0.09 * lick - 0.22 * wipe,
        lift
      )
      head.rotation.y = T.MathUtils.lerp(
        head.rotation.y,
        0.23 - 0.33 * cheek,
        lift
      )
      head.rotation.z -= 0.21 * cheek
      head.position.y -= 0.018 * lift
    }
    // Follow the rump as the torso tilts and shortens, but let the
    // tail swing independently without inheriting the torso's scale.
    torso.updateMatrix()
    tail.position.copy(tailRoot)
    tail.position.y -= 0.018 * settle
    tail.position.applyMatrix4(torso.matrix)
    tail.rotation.set(
      -air * (0.72 - 0.24 * descent),
      0.38 * sin(2.4 * t) * (1 - 0.8 * sit) * (1 - nap) -
        1.12 * sit -
        1.32 * nap,
      -1.095 * sit - nap * 1.14,
      'YXZ'
    )
    // Lift the tail alongside the flank to keep it inside a narrow basket.
    if (tuck) {
      tail.rotation.x += (.17 - tail.rotation.x) * tuck
      tail.rotation.y += (-1.56 + .022 * sin(2*t) - tail.rotation.y) * tuck
      tail.rotation.z += (-.78 - tail.rotation.z) * tuck
    }
    expression(
      t,
      Math.max(call, yawn, (gesture.grip || 0) * 0.62),
      Math.max(lick, lap),
      Math.max(
        dip * 0.28,
        cheek,
        0.54 * lift,
        yawn * 0.87,
        sleep * (0.95 + 0.09 * sin(t * 1.6))
      ),
      attention * (gesture.gaze ?? 0) * 0.42,
      dip
    )
  }
  animate(0, 1, 0, true)
  prepareContact(torso)
  for (const { leg } of hindLegs) prepareContact(leg, true)
  animate(0)
  return { root, head, animate }
}
