import { pitDistance } from './pit.js?stone'
import * as T from 'three'
import { boxes } from './world.js?story'
import { coat } from './coat.js'

const { sin, cos, PI } = Math
const tau = 2 * PI

export function createChick() {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group()
  root.add(body)
  body.add(head)
  coat(
    body,
    [
      [-0.183, 0.07, 0, 0],
      [-0.148, 0.039, 0.05, 0.043],
      [-0.102, 0.015, 0.083, 0.073],
      [-0.03, 0, 0.108, 0.103],
      [0.041, 0.005, 0.105, 0.106],
      [0.105, 0.011, 0.078, 0.079],
      [0.139, 0.012, 0, 0],
    ],
    42,
    15000,
    true,
  )
  coat(
    head,
    [
      [-0.095, 0, 0, 0],
      [-0.078, 0.003, 0.054, 0.056],
      [-0.032, 0.004, 0.088, 0.087],
      [0.019, 0.005, 0.093, 0.092],
      [0.066, -0.002, 0.071, 0.074],
      [0.098, -0.011, 0, 0],
    ],
    43,
    13000,
    true,
  )
  const wing = new T.Group()
  coat(
    wing,
    [
      [-0.104, 0.026, 0, 0],
      [-0.061, 0.006, 0.02, 0.034],
      [0.009, 0, 0.03, 0.051],
      [0.057, 0.008, 0.021, 0.037],
      [0.077, 0.01, 0, 0],
    ],
    44,
    3500,
    true,
  )
  const ball = new T.SphereGeometry(1, 28, 18)
  const black = new T.MeshStandardMaterial({ color: 0x1f120a, roughness: 0.16 })
  const amber = new T.MeshStandardMaterial({ color: 0xe98725 })
  const shine = new T.MeshBasicMaterial({ color: 0xfffbee })
  function oval(parent, mat, x, y, z, w, h, d) {
    const piece = new T.Mesh(ball, mat)
    piece.position.set(x, y, z)
    piece.scale.set(w, h, d)
    parent.add(piece)
    return piece
  }
  // Rounded taper and a separate lower mandible.
  const bill = new T.CylinderGeometry(0.002, 0.027, 0.049, 32)
  for (const lower of [false, true]) {
    const piece = new T.Mesh(
      bill,
      new T.MeshStandardMaterial({ color: lower ? 0xc36521 : 0xff9f22 }),
    )
    piece.rotation.x = PI / 2 + (lower ? 0.01 : 0.24)
    piece.scale.z = lower ? 0.29 : 0.46
    piece.position.set(0, lower ? -0.032 : -0.021, 0.109)
    head.add(piece)
  }
  const sides = []
  for (const s of [-1, 1]) {
    const eye = oval(head, black, 0.069 * s, 0.009, 0.061, 0.016, 0.017, 0.016)
    oval(eye, shine, 0.4, 0.47, 0.77, 0.21, 0.21, 0.21)
    oval(head, black, 0.011 * s, -0.012, 0.102, 0.002, 0.0015, 0.003)
    const feathers = wing.clone()
    feathers.position.set(0.093 * s, 0.003, -0.022)
    body.add(feathers)
    const foot = new T.Group()
    root.add(foot)
    for (const angle of [-0.57, 0, 0.57, PI]) {
      const length = angle === PI ? 0.021 : angle === 0 ? 0.054 : 0.042
      const toe = oval(
        foot,
        amber,
        (sin(angle) * length) / 2,
        0,
        (cos(angle) * length) / 2,
        0.005,
        0.005,
        length * 0.58,
      )
      toe.rotation.y = angle
    }
    const shin = oval(root, amber, 0, 0, 0, 0.008, 0.05, 0.008)
    oval(
      body,
      new T.MeshStandardMaterial({ color: 0xffdf83 }),
      0.043 * s,
      -0.066,
      -0.007,
      0.035,
      0.048,
      0.045,
    )
    sides.push({ eye, foot, shin, feathers, s })
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.36, 0.43),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){gl_FragColor=vec4(.025,.01,.004,.6*(1.-smoothstep(.07,.5,length(v-.5))));}',
    }),
  )
  shadow.rotation.x = -PI / 2
  shadow.position.y = 0.003
  root.add(shadow)
  // Short foraging walks separated by pauses. Travel and feet share a phase.
  function update(t) {
    const cycle = t % 14,
      leg = cycle % 7,
      sign = cycle < 7 ? 1 : -1
    const progress = T.MathUtils.smoothstep(leg, 1, 4.7)
    const walk = 4 * progress * (1 - progress)
    const turn = T.MathUtils.smoothstep(leg, 0, 1)
    const step = progress * tau * 6
    const peck = leg > 4.7 ? Math.max(0, sin((leg - 4.7) * 6.2)) ** 4 : 0
    root.position.set(
      1.34 + 0.5 * sign * (1 - 2 * progress),
      0.009,
      11.44 + 0.19 * sign * (1 - 2 * progress),
    )
    root.rotation.y =
      (cycle < 7 ? 0 : PI) + PI * turn + 1.21 + 0.18 * (1 - walk) * sin(2 * t)
    pose(t, walk, step, peck, 0)
  }
  function pose(t, walk, step, peck, air) {
    const still = 1 - walk
    shadow.position.y = 0.003 - air
    shadow.scale.setScalar(1 + air * 0.52)
    body.position.y =
      0.176 +
      0.014 * walk * Math.abs(sin(step)) -
      0.031 * peck +
      0.003 * sin(t * 5)
    body.rotation.set(0.65 * peck, 0.04 * sin(step), 0.07 * walk * cos(step))
    head.position.set(
      0,
      0.122 - 0.085 * peck + 0.01 * walk * sin(2 * step),
      0.082 + 0.032 * peck + 0.009 * walk * cos(2 * step),
    )
    head.rotation.set(
      0.06 + 0.55 * peck + 0.05 * sin(5 * t),
      0.47 * still * (1 - peck) * sin(t * 2.7),
      0.12 * sin(t * 3),
    )
    for (const { eye, foot, shin, feathers, s } of sides) {
      eye.scale.y = 0.017 * (1 - 0.94 * Math.max(0, cos(t * 2.27)) ** 280)
      const flap = Math.min(1, air * 7)
      const beat = sin(t * 43 + s * 0.09)
      feathers.position.x = s * (0.093 + flap * 0.055)
      feathers.position.y = 0.003 + flap * (0.028 + 0.045 * beat)
      feathers.rotation.set(
        0.16 * flap,
        s * 0.96 * flap,
        -s *
          (0.22 +
            0.26 * Math.max(0, sin(3 * t)) ** 24 +
            flap * (1.17 + 0.76 * beat)),
      )
      foot.position.set(
        0.043 * s,
        0.005 + 0.046 * flap + 0.036 * walk * Math.max(0, -s * sin(step)),
        0.052 * walk * s * cos(step) - 0.055 * flap,
      )
      const joint = new T.Vector3(
        0.043 * s,
        body.position.y - 0.075,
        -0.01 - 0.034 * peck,
      )
      shin.position.lerpVectors(foot.position, joint, 0.5)
      shin.scale.y = joint.distanceTo(foot.position) * 0.57
      shin.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        joint.sub(foot.position).normalize(),
      )
    }
  }
  update(0)
  return { root, update, pose }
}

// Both chicks stay in the first garden. Sample escape directions ahead so
// they can skirt the crates, each other and the fence without getting stuck.
const obstacles = boxes.filter(
  (o) => o.solid && o.z > 7.5 && Math.abs(o.x) < 8.7,
)
function clear(x, z) {
  return (
    Math.abs(x) < 8.45 &&
    z > 7.92 &&
    z < 14.42 &&
    !obstacles.some(
      (o) =>
        Math.abs(x - o.x) < o.w / 2 + 0.24 &&
        Math.abs(z - o.z) < o.d / 2 + 0.24,
    ) &&
    pitDistance(x, z) > 0.76 &&
    !(Math.abs(x - 5.48) < 0.96 && Math.abs(z - 8.35) < 0.48)
  )
}
export function createBrood(birds, peep) {
  const starts = [
    [1.15, 11.05],
    [0.3, 12.28],
  ]
  const states = birds.map(({ root }) => ({ p: root.position }))
  function reset() {
    states.forEach((state, i) => {
      state.p.set(starts[i][0], 0.009, starts[i][1])
      Object.assign(state, {
        phase: 0,
        heading: i ? 1.8 : -1.9,
        air: 0,
        cool: 0,
        flee: 0,
        decision: 0,
      })
    })
  }
  reset()
  function update(t, dt, cat, speed, show) {
    states.forEach((state, i) => {
      const { p } = state,
        other = states[1 - i].p
      const x = p.x - cat.x,
        z = p.z - cat.z,
        d = Math.hypot(x, z)
      const close = cat.y < 1 && d < 1.17 + Math.min(1, speed) * 0.75
      state.cool = Math.max(0, state.cool - dt)
      state.decision -= dt
      const launch =
        !state.cool && cat.y < 1 && (d < 0.93 || (d < 1.56 && speed > 0.9))
      if (launch) {
        peep?.(d)
        state.air = 0.61
        state.cool = 2.25
        state.decision = 0
      }
      if (close) {
        if (!state.flee) state.decision = 0
        state.flee = 0.64
      } else state.flee = Math.max(0, state.flee - dt)
      const escaping = state.flee > 0
      const cycle = (t + i * 2.7) % 6
      const pace =
        state.air > 0 ? 2.45 : escaping ? 1.46 : cycle < 2.8 ? 0.3 : 0
      if (state.decision <= 0) {
        const wanted = escaping
          ? Math.atan2(x, z)
          : Math.atan2(
              starts[i][0] - p.x + sin(t * 0.72 + i),
              starts[i][1] - p.z + cos(t * 1.1),
            )
        let best = -Infinity
        for (let j = 0; j < 20; j++) {
          const a = wanted + (j * tau) / 20
          let score = cos(a - wanted) + 0.45 * cos(a - state.heading)
          for (let k = 1; k <= 8; k++) {
            const u = p.x + sin(a) * 0.21 * k,
              v = p.z + cos(a) * 0.21 * k
            if (!clear(u, v) || Math.hypot(u - other.x, v - other.z) < 0.43) {
              score -= (9 - k) * 0.68
              break
            }
          }
          if (score > best) {
            best = score
            state.target = a
          }
        }
        state.decision = escaping ? 0.21 : 0.73
      }
      const turn = state.target - state.heading
      state.heading +=
        Math.atan2(sin(turn), cos(turn)) * (1 - Math.exp(-dt * 17))
      const distance = pace * dt
      const nx = p.x + distance * sin(state.target),
        nz = p.z + distance * cos(state.target)
      if (clear(nx, nz) && Math.hypot(nx - other.x, nz - other.z) > 0.38) {
        p.x = nx
        p.z = nz
        state.phase += (distance * tau) / 0.32
      } else state.decision = 0
      state.air = Math.max(0, state.air - dt)
      const u = state.air / 0.61,
        altitude = 4 * 0.52 * u * (1 - u)
      p.y = 0.009 + altitude
      birds[i].root.rotation.y = state.heading
      if (show && !show(birds[i].root, 1)) return
      birds[i].pose(
        t + i * 0.63,
        Math.min(1, pace * 2),
        state.phase,
        pace ? 0 : Math.max(0, sin(t * 5 + i)) ** 4,
        altitude,
      )
    })
  }
  return { reset, update }
}
