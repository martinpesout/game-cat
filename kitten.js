import * as T from 'three'
import { coat, geometry } from './coat.js'
import { pawModel } from './paws.js'

const { PI, cos, sin } = Math
const white = new T.Color(0xffeed9),
  gold = new T.Color(0xdd853c),
  red = new T.Color(0x8e3617)
function tiger(t, a) {
  const stripe = Math.max(0, cos(40 * t + sin(5 * a) * 1.13)) ** 3
  return gold
    .clone()
    .lerp(red, 0.79 * stripe)
    .lerp(white, T.MathUtils.smoothstep(-sin(a), 0.28, 0.8))
}

function makeEar() {
  const pos = [],
    colors = [],
    faces = []
  for (let i = 0; i <= 18; i++) {
    const y = i / 18,
      w = 0.071 * (1 - y) ** 0.73 + 0.001
    for (let j = 0; j < 28; j++) {
      const a = (2 * PI * j) / 28
      const inside = sin(a) > 0.44
      pos.push(
        w * cos(a),
        y * 0.165,
        w * (inside ? 0.24 - 0.31 * sin(a) : 0.47 * sin(a)),
      )
      colors.push(
        ...(inside
          ? new T.Color(0xd87469)
          : gold.clone().lerp(red, 0.3 * y)
        ).toArray(),
      )
      const k = i * 28 + j,
        l = i * 28 + ((j + 1) % 28)
      if (i) faces.push(k - 28, k, l, l, l - 28, k - 28)
    }
  }
  return new T.Mesh(
    geometry(pos, colors, faces),
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
}

export function kitten() {
  const root = new T.Group(),
    head = new T.Group()
  root.add(head)
  head.position.set(0, 0.388, 0.196)
  coat(
    root,
    [
      [-0.315, 0.264, 0, 0],
      [-0.273, 0.254, 0.112, 0.122],
      [-0.16, 0.244, 0.134, 0.153],
      [-0.01, 0.244, 0.123, 0.123],
      [0.128, 0.25, 0.135, 0.138],
      [0.2, 0.269, 0.116, 0.127],
      [0.248, 0.302, 0, 0],
    ],
    28,
    24500,
    false,
    tiger,
  )
  coat(
    head,
    [
      [-0.148, 0, 0, 0],
      [-0.107, 0.018, 0.118, 0.115],
      [-0.028, 0.018, 0.159, 0.15],
      [0.034, 0.009, 0.166, 0.146],
      [0.091, -0.003, 0.146, 0.119],
      [0.131, -0.011, 0.095, 0.082],
      [0.152, -0.036, 0, 0],
    ],
    1,
    24500,
    false,
    (t, a) => {
      const fur = tiger(t, a)
      const stripe = Math.max(0, cos(17 * (a - PI / 2) + 2 * sin(7 * t))) ** 4
      return fur
        .lerp(red, stripe * Math.max(0, sin(a)) * 0.76)
        .lerp(
          white,
          T.MathUtils.smoothstep(t - 0.3 * Math.abs(cos(a)), 0.74, 0.94),
        )
    },
  )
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
  const paw = pawModel(),
    whiskers = [],
    eyes = []
  for (const s of [-1, 1]) {
    const ear = makeEar()
    ear.position.set(0.108 * s, 0.091, -0.008)
    ear.rotation.z = -s * 0.34
    ear.rotation.y = s * 0.44
    head.add(ear)
    const eye = new T.Group()
    eyes.push(eye)
    head.add(eye)
    eye.position.set(0.075 * s, 0.012, 0.116)
    eye.rotation.y = 0.42 * s
    oval(eye, 0x552913, 0, 0, 0, 0.042, 0.038, 0.023)
    oval(
      eye,
      new T.MeshStandardMaterial({ color: 0x97702e, roughness: 0.22 }),
      0,
      0,
      0.005,
      0.039,
      0.035,
      0.022,
    )
    oval(eye, 0x150f09, 0, 0, 0.018, 0.021, 0.031, 0.011)
    oval(
      eye,
      new T.MeshBasicMaterial({ color: 0xfffdf1 }),
      -0.012,
      0.016,
      0.029,
      0.008,
      0.008,
      0.003,
    )
    oval(
      eye,
      new T.MeshBasicMaterial({ color: 0xfff8d8 }),
      0.014,
      -0.012,
      0.03,
      0.003,
      0.003,
      0.002,
    )
    oval(head, 0xffebce, 0.029 * s, -0.053, 0.133, 0.043, 0.031, 0.029)
    for (let j = 0; j < 6; j++) {
      const line = new T.QuadraticBezierCurve3(
        new T.Vector3(s * 0.056, -0.045 - j * 0.004, 0.163),
        new T.Vector3(s * 0.143, -0.019 - j * 0.009, 0.187),
        new T.Vector3(
          s * (0.226 + j * 0.007),
          -0.016 - j * 0.018,
          0.132 - j * 0.009,
        ),
      )
      const pts = line.getPoints(8)
      for (let k = 0; k < 8; k++)
        whiskers.push(...pts[k].toArray(), ...pts[k + 1].toArray())
    }
    for (const rear of [false, true]) {
      const leg = new T.Group()
      root.add(leg)
      leg.position.set(s * 0.086, 0.156, rear ? -0.182 : 0.134)
      leg.rotation.x = PI / 2
      coat(
        leg,
        [
          [-0.172, 0, 0, 0],
          [-0.112, 0, rear ? 0.078 : 0.058, rear ? 0.101 : 0.057],
          [0, 0, 0.049, 0.048],
          [0.092, 0, 0.038, 0.045],
          [0.132, 0, 0.032, 0.034],
          [0.142, 0, 0, 0],
        ],
        64,
        5500,
        false,
        (t, a) => tiger(t, a).lerp(white, T.MathUtils.smoothstep(t, 0.61, 0.8)),
      )
      const foot = paw.clone()
      foot.position.set(s * 0.086, 0.038, rear ? -0.158 : 0.163)
      foot.scale.set(1.16, 1, 0.76)
      root.add(foot)
    }
  }
  const lines = new T.BufferGeometry()
  lines.setAttribute('position', new T.Float32BufferAttribute(whiskers, 3))
  head.add(
    new T.LineSegments(
      lines,
      new T.LineBasicMaterial({
        color: 0xffead0,
        transparent: true,
        opacity: 0.36,
      }),
    ),
  )
  oval(head, 0xf3dcc3, 0, -0.077, 0.116, 0.048, 0.025, 0.029)
  oval(head, 0xa65754, 0, -0.034, 0.163, 0.019, 0.011, 0.01)
  const tail = new T.Group()
  tail.position.set(0, 0.265, -0.243)
  root.add(tail)
  const curve = new T.CatmullRomCurve3(
    [
      [0, 0, 0],
      [0.025, 0.062, -0.131],
      [0.072, 0.17, -0.2],
      [0.137, 0.308, -0.225],
      [0.204, 0.326, -0.218],
      [0.24, 0.281, -0.205],
    ].map((p) => new T.Vector3(...p)),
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
        .toArray(),
    )
  }
  tube.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  tail.add(new T.Mesh(tube, new T.MeshStandardMaterial({ vertexColors: true })))
  oval(tail, 0xffedd4, 0.24, 0.281, -0.205, 0.031, 0.031, 0.031)
  const shade = new T.Mesh(
    new T.PlaneGeometry(0.61, 0.93),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){gl_FragColor=vec4(.02,.01,0.,.75*(1.-smoothstep(.1,.5,length(v-.5))));}',
    }),
  )
  shade.rotation.x = -PI / 2
  shade.position.y = 0.014
  root.add(shade)
  function animate(t) {
    head.rotation.set(
      0.052 * sin(2 * t),
      0.23 * cos(t * 1.6),
      0.084 * sin(t * 2.7),
    )
    tail.rotation.y = 0.38 * sin(2.4 * t)
    for (const eye of eyes)
      eye.scale.y = 1 - 0.96 * Math.max(0, cos(2.4 * t - 2.7)) ** 180
  }
  return { root, animate }
}
