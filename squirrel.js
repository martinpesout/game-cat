import * as T from 'three'
import { terrain } from './country.js'
import { coat, geometry } from './coat.js'
import { random } from './world.js'
import { tree, limbs, nuts, nutLanes, radial, radius, wrap } from './walnut.js'
const { sin, cos, PI, max, min } = Math
const v = (...p) => new T.Vector3(...p)
const { smoothstep, lerp } = T.MathUtils
const sphere = new T.SphereGeometry(1, 28, 18)
function oval(parent, c, x, y, z, w, h, d) {
  const mesh = new T.Mesh(
    sphere,
    new T.MeshStandardMaterial({ color: c, roughness: 0.85 })
  )
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  parent.add(mesh)
  return mesh
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
function plume(parent, rng, ear = false) {
  const path = new T.CatmullRomCurve3(
    (ear
      ? [
          [0, 0, 0],
          [0, 0.043, -0.004],
          [0, 0.08, -0.018],
        ]
      : [
          [0, 0, 0],
          [0.01, 0.028, -0.091],
          [0.015, 0.15, -0.143],
          [0.028, 0.273, -0.13],
          [0.05, 0.334, -0.057],
          [0.055, 0.33, 0.017],
        ]
    ).map((p) => v(...p))
  )
  const pts = [],
    colors = []
  for (let i = 0; i < (ear ? 460 : 11800); i++) {
    const t = rng(),
      a = rng() * 2 * PI,
      p = path.getPoint(t),
      axis = path.getTangent(t)
    const n = v(cos(a), -axis.z * sin(a), axis.y * sin(a))
    const span = ear ? 0.014 * (1 - t) : 0.014 + 0.075 * sin(t * PI) ** 0.63
    const side = n
      .clone()
      .cross(axis)
      .multiplyScalar((ear ? 0.0005 : 0.0016) * (0.35 + rng()))
    const base = p.addScaledVector(n, span * rng() * 0.52)
    const tip = base
      .clone()
      .addScaledVector(axis, (ear ? 0.024 : 0.065) * (0.27 + rng()))
      .addScaledVector(n, span * (0.38 + rng() * 0.49))
    const c = new T.Color(ear ? 0x682b14 : 0x9d3913)
      .lerp(new T.Color(0xf19c55), rng() ** 3)
      .multiplyScalar(0.35 + rng() * 0.86)
    pts.push(
      ...base.clone().sub(side).toArray(),
      ...base.add(side).toArray(),
      ...tip.toArray()
    )
    colors.push(
      ...c.toArray(),
      ...c.toArray(),
      ...c.multiplyScalar(1.71).toArray()
    )
  }
  parent.add(
    new T.Mesh(
      geometry(pts, colors),
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
    )
  )
}
function model(parent) {
  const rng = random(675)
  const root = group(parent),
    body = group(root, 0, 0.082, -0.022),
    head = group(body, 0, 0.112, 0.069),
    tail = group(root, 0, 0.069, -0.066)
  const red = 0x973b15
  function fur(t, a) {
    return new T.Color(0x9b3915)
      .lerp(new T.Color(0xdd742b), 0.48 - 0.34 * sin(a))
      .lerp(
        new T.Color(0xffe6bf),
        smoothstep(-sin(a) + 0.045 * sin(a * 13 + t * 7), 0.43, 0.68)
      )
  }
  coat(
    body,
    [
      [-0.074, -0.021, 0, 0],
      [-0.054, 0.008, 0.052, 0.066],
      [-0.014, 0.028, 0.063, 0.087],
      [0.032, 0.053, 0.055, 0.079],
      [0.066, 0.084, 0.043, 0.057],
      [0.089, 0.117, 0, 0],
    ],
    905,
    10200,
    false,
    fur
  )
  coat(
    head,
    [
      [-0.06, 0.004, 0, 0],
      [-0.04, 0.01, 0.044, 0.049],
      [0, 0.004, 0.054, 0.052],
      [0.036, 0, 0.044, 0.043],
      [0.066, -0.01, 0.025, 0.023],
      [0.081, -0.008, 0.009, 0.009],
      [0.083, -0.008, 0, 0],
    ],
    907,
    7400,
    false,
    fur
  )
  oval(head, 0x391b18, 0, -0.006, 0.082, 0.011, 0.007, 0.006)
  const ears = [],
    eyes = [],
    arms = [],
    feet = []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.031, 0.033, -0.021)
    ear.rotation.z = -s * 0.19
    ears.push(ear)
    oval(ear, red, 0, 0.023, 0, 0.019, 0.036, 0.012)
    oval(ear, 0x632f21, 0, 0.025, 0.007, 0.013, 0.028, 0.006)
    plume(ear, rng, true)
    const eye = group(head, s * 0.04, 0.013, 0.03)
    eye.rotation.y = s * 0.88
    oval(eye, 0x995631, 0, 0, 0, 0.017, 0.016, 0.006)
    const pupil = oval(eye, 0x1e1009, 0, 0, 0.003, 0.014, 0.014, 0.009)
    pupil.material.roughness = 0.15
    oval(eye, 0x080606, 0, 0, 0.007, 0.011, 0.011, 0.006)
    oval(eye, 0xfffdfa, -0.004, 0.005, 0.012, 0.002, 0.002, 0.0016)
    eyes.push(eye)
    const leg = group(root, s * 0.043, 0, -0.022)
    coat(
      leg,
      [
        [-0.052, 0.049, 0, 0],
        [-0.034, 0.05, 0.028, 0.041],
        [0, 0.058, 0.035, 0.056],
        [0.029, 0.073, 0.028, 0.039],
        [0.05, 0.076, 0, 0],
      ],
      909 + s,
      2700,
      false,
      (t, a) => fur(t, a).lerp(new T.Color(red), 0.9)
    )
    oval(leg, 0x863514, 0, 0.012, 0.028, 0.017, 0.013, 0.046)
    feet.push(leg)
    const arm = group(body, s * 0.042, 0.069, 0.032)
    coat(
      arm,
      [
        [-0.018, -0.003, 0, 0],
        [0, -0.012, 0.018, 0.026],
        [0.018, -0.026, 0.018, 0.026],
        [0.037, -0.034, 0.012, 0.014],
        [0.044, -0.034, 0, 0],
      ],
      920 + s,
      1200,
      false,
      (t, a) => fur(t, a).lerp(new T.Color(red), 0.78)
    )
    oval(
      arm,
      0xa54a1c,
      -s * 0.009,
      -0.034,
      0.046,
      0.014,
      0.013,
      0.034
    ).rotation.y = -s * 0.38
    for (let j = 0; j < 4; j++) {
      oval(
        arm,
        0x733018,
        -s * 0.021,
        -0.041 + j * 0.005,
        0.074,
        0.005,
        0.003,
        0.012
      ).rotation.y = -s * 0.6
      oval(leg, 0x63321c, (j - 1.5) * 0.006, 0.007, 0.068, 0.003, 0.004, 0.016)
    }
    arms.push(arm)
    const hairs = []
    for (let i = 0; i < 8; i++) {
      hairs.push(
        s * 0.018,
        -0.015,
        0.066,
        s * (0.064 + rng() * 0.025),
        -0.032 + rng() * 0.043,
        0.062 + 0.049 * rng()
      )
    }
    const lines = new T.BufferGeometry()
    lines.setAttribute('position', new T.Float32BufferAttribute(hairs, 3))
    head.add(
      new T.LineSegments(
        lines,
        new T.LineBasicMaterial({
          color: 0xe6c79c,
          transparent: true,
          opacity: 0.32,
        })
      )
    )
  }
  plume(tail, rng)
  root.scale.setScalar(1.05)
  const grasp = group(body, 0, 0.042, 0.113)
  return {
    root,
    grasp,
    pose(t, run, bite) {
      const cycle = t * 22,
        stretch = sin(cycle) * run
      body.rotation.x = run * 0.85 + stretch * 0.14 + bite * 0.16
      body.position.y = 0.082 + 0.003 * sin(4 * t) + 0.014 * stretch
      head.rotation.set(
        -run * 0.71 + bite * (0.19 + 0.052 * sin(t * 24)) + 0.052 * sin(t * 7),
        (0.26 * sin(2 * t) + 0.105 * sin(5 * t)) * (1 - run),
        0.09 * sin(3 * t)
      )
      tail.rotation.x =
        0.1 * sin(t * 3) -
        run * 1.03 +
        0.16 * stretch +
        0.11 * sin(t * 11) * max(0, sin(t * 2))
      tail.rotation.z = 0.21 * sin(t * 2.7) + 0.09 * sin(t * 5)
      for (let i = 0; i < 2; i++) {
        ears[i].rotation.x = -0.15 + 0.22 * max(0, cos(6 * t + i)) ** 9
        eyes[i].scale.y = 1 - 0.94 * max(0, cos(1.81 * t)) ** 410
        arms[i].rotation.x =
          run * (0.44 + 0.64 * sin(cycle + i * 0.35)) - 0.14 * bite
        feet[i].position.z = -0.022 - 0.032 * stretch
        feet[i].position.y = 0.016 * max(0, stretch)
      }
    },
  }
}
function walnut(parent, p) {
  const nut = group(parent)
  nut.position.copy(p)
  nut.position.y += 0.038
  const g = new T.SphereGeometry(1, 48, 36),
    pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const r =
      1 +
      0.036 * sin(24 * x + 3 * sin(6 * y)) * cos(z * 15) +
      0.018 * sin(y * 37 + x * 13) -
      0.045 * Math.exp(-900 * x * x)
    pos.setXYZ(i, x * r * 0.036, y * r * 0.042, z * r * 0.033)
  }
  g.computeVertexNormals()
  nut.add(
    new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color: 0xbd7736, roughness: 0.94 })
    )
  )
  return nut
}
export function squirrel(scene, chitter = () => {}) {
  const actor = model(scene)
  const food = nuts.map((p) => walnut(scene, p))
  // Inbound and outbound runs use the same path both ways. Progress is measured
  // in metres, from the hollow down the bark and out along a branch.
  let nextCall = 0,
    lane = 0,
    progress = 0,
    age = 0,
    mask = 0,
    stage = 'watch',
    wanted = null
  const { root } = actor
  function trunkLength(b) {
    return Math.hypot(4.38 - b.h, wrap(0.64 - b.a) * 0.36)
  }
  function length(b) {
    return trunkLength(b) + b.length - 0.37
  }
  function route(b, x) {
    const down = trunkLength(b)
    if (x <= down) {
      const f = x / down,
        h = lerp(4.38, b.h, f),
        a = 0.64 + wrap(b.a - 0.64) * f
      return radial(a, radius(h) + 0.012, h)
    }
    const d = x - down + 0.37
    const p = b.point(d)
    const u =
      smoothstep(d, 0.37, 0.84) *
      (1 - smoothstep(d, b.length - 0.48, b.length - 0.2))
    p.addScaledVector(v(cos(b.a), 0, -sin(b.a)), 0.163 * u)
    p.y -= 0.088 * u
    return p.lerp(
      radial(b.a, radius(b.h) + 0.012, b.h),
      1 - smoothstep(d, 0.37, 0.63)
    )
  }
  const foot = radial(-1.88, 1.18, 0)
  foot.y = terrain(foot.x, foot.z) + 0.012
  function reset(bits = 0) {
    nextCall = 0
    mask = bits
    food.forEach((f, i) => {
      scene.add(f)
      f.rotation.x = 0
      f.position.copy(nuts[i])
      f.position.y += 0.038
      f.scale.setScalar(1)
      f.visible = !(bits & (1 << i))
    })
    lane = 0
    stage = bits ? 'watch' : 'ground'
    if (!bits) {
      root.position.copy(foot)
      root.rotation.set(0, -2.28, 0)
    }
    age = 0
    wanted = null
    progress = length(limbs[0])
  }
  reset()
  const pose = new T.Quaternion()
  return {
    reset,
    get busy() {
      return wanted !== null
    },
    get carrying() {
      return wanted !== null && food[wanted].parent === actor.grasp
    },
    fetch(i) {
      if (wanted !== null || !food[i] || mask & (1 << i)) return false
      wanted = i
      if (stage !== 'spring') age = 0
      food[i].rotation.x = -0.48
      if (lane === nutLanes[i] && stage === 'watch') stage = 'approach'
      else if (stage === 'watch') stage = 'return'
      return true
    },
    update(t, dt, player, show) {
      root.visible = wanted !== null || player.distanceToSquared(tree) < 140
      if (!root.visible) return
      if (stage === 'ground') {
        if (wanted === null && player.distanceTo(foot) > 3.1 && player.distanceTo(tree) > 2.45) {
          if (!show || show(root, 0.62)) actor.pose(t, 0, 0)
          return
        }
        stage = 'spring'
        age = 0
        chitter(player.distanceTo(foot), 'greeting')
        nextCall = t + 14
      }
      age += dt
      if (stage === 'spring') {
        // Turn, bound onto the root flare, then follow the bark up to the fork.
        const turn = smoothstep(age, 0.24, 0.57)
        const leap = smoothstep(age, 0.48, 0.93)
        const climb = smoothstep(age, 0.8, 1.54)
        const roundFork = smoothstep(age, 1.36, 1.85)
        const run = smoothstep(age, 0.35, 0.59)
        const h = lerp(0.52, limbs[0].h, climb)
        const a = lerp(-1.88, limbs[0].a, roundFork)
        const contact = radial(a, radius(h) + 0.012, h)
        root.position.copy(foot).lerp(contact, leap)
        root.position.y += leap * (1 - leap) * 0.55 + 0.085 * sin(PI * roundFork)
        root.rotation.set(
          -PI / 2 * smoothstep(age, 0.57, 0.89) * (1 - roundFork),
          lerp(-2.28, a - PI * (1 - roundFork), turn), 0, 'YXZ'
        )
        actor.pose(t, run, 0)
        if (roundFork < 1) return
        progress = trunkLength(limbs[0])
        stage = 'travel'
        age = 0.32
      }
      const b = limbs[lane],
        end = length(b)
      let reaction, joy = 0
      let run = 0,
        bite = 0
      const requested = wanted === null ? null : food[wanted]
      const outbound = stage === 'travel'
      if (stage === 'watch') {
        const goal = end - 0.066 * (0.5 + 0.5 * sin(t * 0.9)) ** 5
        progress = lerp(progress, goal, 1 - Math.exp(-dt * 5))
        if (age > 6 && player.distanceTo(tree) > 3.2) {
          stage = 'return'
          age = 0
        }
      } else if (stage === 'approach') {
        run = 0.4 * sin(PI * min(1, age / 0.56))
        progress = lerp(progress, end - 0.185, 1 - Math.exp(-dt * 8))
        if (age >= 0.56) {
          stage = 'hold'
          age = 0
        }
      } else if (stage === 'hold') {
        bite = smoothstep(age, 0, 0.33)
        if (age >= 0.32 && requested.parent !== actor.grasp) {
          actor.grasp.add(requested)
          requested.position.set(0, 0, 0)
          requested.scale.setScalar(0.68)
          mask |= 1 << wanted
          if (mask !== 7) reaction = 'nut'
        }
        if (mask === 7) {
          // Crouch briefly, spring with both hind feet and settle before leaving.
          if (age >= 1.04 && age - dt < 1.04) reaction = 'hop'
          const hop = T.MathUtils.clamp((age - 1.04) / 0.41, 0, 1)
          joy = 4 * hop * (1 - hop)
          bite *= 1 - joy
        }
        if (age > 2.2) {
          stage = 'return'
          age = 0
        }
      } else {
        run = smoothstep(age, 0.08, 0.32)
        progress = T.MathUtils.clamp(
          progress + (outbound ? 1 : -1) * run * dt * 1.88,
          0,
          end
        )
        if (!outbound && progress === 0) {
          if (requested?.parent === actor.grasp) {
            requested.visible = false
            wanted = null
          }
          lane =
            wanted === null
              ? nutLanes[(nutLanes.indexOf(lane) + 1) % 3]
              : nutLanes[wanted]
          stage = 'travel'
          age = 0
        } else if (outbound && progress === end) {
          stage =
            wanted === null
              ? 'watch'
              : nutLanes[wanted] === lane
              ? 'approach'
              : 'return'
          age = 0
        }
      }
      const p = route(b, progress)
      if (progress < trunkLength(b)) {
        const a = Math.atan2(p.x - tree.x, p.z - tree.z)
        pose.setFromEuler(
          new T.Euler(
            outbound ? PI / 2 : -PI / 2,
            outbound ? a : a + PI,
            0,
            'YXZ'
          )
        )
      } else {
        const turn = outbound ? smoothstep(progress, end - 0.39, end) : 1
        pose.setFromEuler(
          new T.Euler(0, b.a + turn * PI + 0.27 * (1 - run), 0, 'YXZ')
        )
      }
      root.quaternion.rotateTowards(pose, dt * 13)
      root.position.copy(p)
      if (joy > 0) {
        root.position.y += joy * 0.122
        root.rotateX(-0.14 * joy)
        run = 0.38 * joy
      }
      root.position.y += run * 0.046 * max(0, sin(t * 22))
      const distance = root.position.distanceTo(player)
      if (reaction || (stage === 'watch' && distance < 4.6 && t >= nextCall)) {
        chitter(distance, reaction || 'watch')
        nextCall = t + 12 + Math.random() * 7
      }
      if (!show || show(root, 0.62)) actor.pose(t, run, bite)
    },
  }
}
