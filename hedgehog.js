import * as T from 'three'
import { coat, geometry } from './coat.js'
import { random } from './world.js'

const { sin, cos, PI, hypot } = Math
const { smoothstep } = T.MathUtils
const v = (...a) => new T.Vector3(...a)
const den = v(-5.22, 0, 3.05)
const trail = new T.CatmullRomCurve3([
  v(-5.34, 0, -0.29),
  v(-5.06, 0, 0.32),
  v(-5.24, 0, 1.18),
  v(-5.4, 0, 1.95),
  v(-5.36, 0, 2.4),
  v(-5.24, 0, 2.79),
  den,
])
const length = trail.getLength()
const waitAt = length - 0.99
export function verge(x, z) {
  return Math.min(
    hypot(x - den.x, z - den.z) - 1.1,
    hypot(x + 5.34, z - Math.max(-0.3, Math.min(2.4, z))) - 0.39
  )
}

// Banded spines grow out of the mantle. Inclination follows the flanks
// and sweeps back from the crown. One indexed mesh for the entire mantle.
function mantle(parent) {
  const rand = random(6921),
    points = [],
    colors = [],
    indices = []
  const brown = new T.Color(0x39251d),
    straw = new T.Color(0xe4c597)
  for (let i = 0; i < 5200; i++) {
    const z = 2 * rand() - 1,
      a = rand() * 2 * PI
    const r = Math.sqrt(1 - z * z),
      x = cos(a) * r,
      y = sin(a) * r
    if (y < -0.48 + 0.54 * Math.max(0, z) || z > 0.88) continue
    const p = v(x * 0.086, y * 0.077, z * 0.119)
    const n = v(x, y * 1.12, z * 0.73).normalize()
    const axis = n
      .clone()
      .add(v(rand() * 0.44 - 0.22, 0.08 + rand() * 0.21, -0.42 - rand() * 0.52))
      .normalize()
    const u = v(0, 0, 1).cross(axis).normalize(),
      w = axis.clone().cross(u)
    const h = 0.023 + rand() * 0.017,
      width = 0.0011 + rand() * 0.00068
    const light = 0.53 + rand() * 0.58,
      band = 0.58 + rand() * 0.18
    const base = points.length / 3
    for (const [j, t, shade] of [
      [0, 0, 0.07],
      [1, 0.36, 0.72],
      [2, 0.45, 0.13],
      [3, band, 0.03],
      [4, band + 0.09, 0.85],
      [5, 1, 1],
    ]) {
      const col = brown.clone().lerp(straw, shade).multiplyScalar(light)
      for (let k = 0; k < 3; k++) {
        const angle = (k * 2 * PI) / 3
        const d = width * (1 - t ** 3)
        const q = p
          .clone()
          .addScaledVector(axis, h * t)
          .addScaledVector(n, -0.002)
          .addScaledVector(u, cos(angle) * d)
          .addScaledVector(w, sin(angle) * d)
        points.push(q.x, q.y, q.z)
        colors.push(col.r, col.g, col.b)
        if (!j) continue
        const b = base + j * 3,
          s = b + k,
          e = b + ((k + 1) % 3)
        indices.push(s - 3, e - 3, s, e - 3, e, s)
      }
    }
  }
  parent.add(
    new T.Mesh(
      geometry(points, colors, indices),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
    )
  )
}

function animal(scene) {
  const sphere = new T.SphereGeometry(1, 24, 16)
  function oval(parent, color, x, y, z, a, b, c, roughness = 0.87) {
    const part = new T.Mesh(
      sphere,
      new T.MeshStandardMaterial({ color, roughness })
    )
    part.position.set(x, y, z)
    part.scale.set(a, b, c)
    parent.add(part)
    return part
  }
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group()
  scene.add(root)
  root.add(body, head)
  oval(body, 0x48362c, 0, 0, 0, 0.086, 0.077, 0.119)
  mantle(body)
  coat(
    head,
    [
      [-0.043, 0.005, 0.002, 0.003],
      [-0.016, 0.005, 0.058, 0.052],
      [0.023, 0.004, 0.061, 0.055],
      [0.055, -0.002, 0.048, 0.042],
      [0.083, -0.014, 0.026, 0.025],
      [0.108, -0.023, 0.014, 0.013],
      [0.12, -0.023, 0.002, 0.004],
    ],
    205,
    8100,
    false,
    (t, a) => {
      const mask =
        smoothstep(t, 0.28, 0.55) * smoothstep(0.72 - sin(a), 0, 0.8) +
        0.53 *
          Math.exp(-((t - 0.53) ** 2) / 0.013 - (sin(a) - 0.27) ** 2 / 0.13)
      return new T.Color(0xb6906d)
        .lerp(new T.Color(0x37271f), Math.min(1, mask))
        .lerp(new T.Color(0xe4ceab), smoothstep(-sin(a), 0.48, 0.9))
    }
  )
  const nose = oval(head, 0x231b1c, 0, -0.021, 0.113, 0.015, 0.011, 0.011, 0.28)
  const eyes = [],
    legs = [],
    whiskers = []
  for (const s of [-1, 1]) {
    oval(head, 0x171111, s * 0.006, -0.022, 0.122, 0.003, 0.002, 0.002)
    oval(head, 0x49332b, s * 0.043, 0.009, 0.057, 0.015, 0.013, 0.013)
    const eye = oval(
      head,
      0x100d0b,
      s * 0.046,
      0.011,
      0.062,
      0.0105,
      0.0105,
      0.0105,
      0.14
    )
    oval(eye, 0xffefd7, s * 0.44, 0.48, 0.72, 0.16, 0.16, 0.16)
    eyes.push(eye)
    const ear = oval(
      head,
      0x654a3a,
      s * 0.055,
      0.034,
      0.007,
      0.018,
      0.022,
      0.009
    )
    ear.rotation.z = -s * 0.44
    oval(ear, 0x9b6952, 0, 0, 0.42, 0.76, 0.76, 0.69)
    for (let i = 0; i < 6; i++)
      whiskers.push(
        s * 0.021,
        -0.015 - i * 0.002,
        0.085 + i * 0.002,
        s * (0.052 + 0.005 * i),
        -0.005 - i * 0.005,
        0.108 - i * 0.006
      )
    for (const f of [-1, 1]) {
      const limb = new T.Group()
      root.add(limb)
      oval(limb, 0x573e2f, 0, -0.019, 0, 0.014, 0.029, 0.016)
      oval(limb, 0x452e26, 0, -0.047, 0.008, 0.012, 0.008, 0.022)
      legs.push({ limb, s, f })
    }
  }
  const hair = new T.BufferGeometry()
  hair.setAttribute('position', new T.Float32BufferAttribute(whiskers, 3))
  head.add(
    new T.LineSegments(
      hair,
      new T.LineBasicMaterial({
        color: 0x432d21,
        transparent: true,
        opacity: 0.35,
      })
    )
  )
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.31, 0.43),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p; void main(){gl_FragColor=vec4(.07,.035,.01,.58*(1.-smoothstep(.15,1.,length(p))));}',
    })
  )
  shadow.rotation.x = -PI / 2
  shadow.position.set(0, 0.009, 0.025)
  root.add(shadow)
  function pose(t, d, walk, curl) {
    const gait = (d * 2 * PI) / 0.165,
      sniff = sin(t * 18) * (0.5 + 0.5 * cos(t * 3))
    body.position.set(
      0.004 * sin(gait) * walk,
      0.093 + 0.002 * sin(t * 4) + 0.003 * cos(2 * gait) * walk - 0.013 * curl,
      0
    )
    body.rotation.z = 0.047 * sin(gait) * walk
    body.scale.set(1 + 0.09 * curl, 1 + 0.12 * curl, 1 - 0.16 * curl)
    // Tuck the snout between the forefeet without passing below the soil.
    const tuck = 1 - 0.61 * curl
    head.scale.set(1, tuck, tuck)
    head.position.set(
      0,
      0.086 + 0.004 * sin(t * 4.5) - 0.018 * curl,
      0.076 - 0.046 * curl
    )
    head.rotation.set(
      0.16 + 0.064 * sniff + 0.07 * cos(gait * 2) * walk + 0.85 * curl,
      (0.24 * sin(t * 2.7) + 0.13 * sin(t * 1.3)) * (1 - 0.82 * walk),
      0.04 * cos(t * 2)
    )
    nose.position.y = -0.021 + sniff * 0.0017
    for (const eye of eyes)
      eye.scale.y =
        0.0105 *
        (1 - 0.95 * Math.max(0, cos(t * 1.63)) ** 180) *
        (1 - 0.99 * curl)
    for (const { limb, s, f } of legs) {
      const phase = gait + (s < 0 ? PI : 0) + (f < 0 ? PI * 0.84 : 0)
      const lift = Math.max(0, sin(phase)) * walk
      limb.position.set(
        s * (0.043 - 0.021 * curl),
        0.055 + 0.014 * lift + 0.016 * curl,
        (0.061 - 0.036 * curl) * f - 0.036 * cos(phase) * walk
      )
      limb.rotation.x = -0.3 * lift
    }
  }
  return { root, pose }
}

export function hedgehog(scene, material) {
  const { root, pose } = animal(scene)
  const rand = random(3524),
    obj = new T.Object3D()
  const per = 104
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, per * 3)
  scene.add(mesh)
  const groups = [
    [0.56, -0.88],
    [1.12, 0.08],
    [0.16, 1.04],
  ].map(([x, z], i) => {
    const p = den.clone().add(v(x, 0.035, z))
    const leaves = Array.from({ length: per }, (_, j) => {
      const a = rand() * 2 * PI,
        r = Math.sqrt(rand()),
        k = i * per + j
      const start = p
        .clone()
        .add(v(cos(a) * r * 0.35, rand() * 0.098 * (1 - r), sin(a) * r * 0.32))
      const end = den
        .clone()
        .add(
          v(
            cos(a) * r * 0.39,
            0.024 + (0.08 + 0.132 * rand()) * (1 - r * r),
            sin(a) * r * 0.39
          )
        )
      mesh.setColorAt(
        k,
        new T.Color().setHSL(
          0.045 + rand() * 0.15,
          0.38 + rand() * 0.45,
          0.18 + rand() * 0.38
        )
      )
      return {
        k,
        start,
        end,
        a,
        size: 0.11 + 0.12 * rand(),
        delay: rand() * 0.29,
      }
    })
    return { p, blades: leaves, i, name: 'nest', age: 0 }
  })
  function draw(g, burrow = 0) {
    for (const l of g.blades) {
      const f = smoothstep(g.age, l.delay, l.delay + 0.49)
      obj.position.lerpVectors(l.start, l.end, f)
      obj.position.y += sin(f * PI) * (0.11 + l.delay * 0.44)
      // Part leaves ahead of the nose, then let them settle around the back.
      if (burrow) {
        const reach =
          1 -
          smoothstep(
            hypot(
              obj.position.x - root.position.x,
              obj.position.z - root.position.z
            ),
            0.105,
            0.255
          )
        obj.position.x +=
          (obj.position.x - root.position.x) * reach * 0.85 * burrow
        obj.position.y = Math.max(
          0.028,
          obj.position.y +
            reach * burrow * (0.018 * sin(l.a + burrow * PI) - 0.102)
        )
      }
      obj.rotation.set(
        -PI / 2 + 0.39 * cos(l.k) + sin(f * PI) * l.a,
        l.a * 0.09,
        l.a + f * PI
      )
      obj.scale.set(l.size, l.size * 0.85, 1)
      obj.updateMatrix()
      mesh.setMatrixAt(l.k, obj.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  let mask, d, age, heading
  function reset(value = 0) {
    mask = value & 15
    heading = null
    d = mask === 15 ? length : mask ? waitAt : 0
    age = mask === 15 ? 5 : 0
    root.position.copy(trail.getPointAt(d / length))
    for (const g of groups) {
      g.age = mask & (2 << g.i) ? 1 : 0
      draw(g, mask === 15 ? 1 : 0)
    }
    mesh.computeBoundingSphere()
    mesh.boundingSphere.center.copy(den)
    mesh.boundingSphere.radius = 1.8
    pose(0, d, 0, mask === 15 ? 1 : 0)
  }
  reset()
  function target(player, facing) {
    if (!mask) return
    let best,
      distance = facing == null ? Infinity : 1.04
    for (const g of groups) {
      if (g.age) continue
      const dx = g.p.x - player.x,
        dz = g.p.z - player.z
      const r = hypot(dx, dz)
      if (
        r >= distance ||
        (facing != null &&
          r > 0.28 &&
          -dx * sin(facing) - dz * cos(facing) < r * 0.38)
      )
        continue
      best = g
      distance = r
    }
    return best
  }
  function update(t, dt, player, show) {
    for (const g of groups)
      if (g.age > 0 && g.age < 1) {
        g.age = Math.min(1, g.age + dt)
        draw(g)
      }
    const goal = mask === 15 ? length : mask ? waitAt : 0
    const left = goal - d
    const pause = smoothstep(Math.abs(d - 1.16), 0.012, 0.21)
    const sniff =
      mask === 15
        ? 0.29 + 0.71 * smoothstep(Math.abs(left - 0.56), 0.02, 0.16)
        : 1
    const pace =
      0.39 *
      (0.78 + 0.22 * sin(t * 5)) *
      (0.12 + 0.88 * pause) *
      sniff *
      smoothstep(left, 0, 0.15) ** 0.5
    const step = Math.min(left, dt * pace)
    d += step
    if (left < 0.004) d = goal
    if (mask === 15 && d === length) age += dt
    if (step > 0) root.position.copy(trail.getPointAt(d / length))
    if (mask === 15 && left < 0.61 && age < 2.4) {
      const push = smoothstep(0.61 - left, 0, 0.24)
      for (const g of groups) draw(g, push)
    }
    if (!show(root, 0.4)) return
    const dir = trail.getTangentAt(d / length)
    const still = 1 - smoothstep(left, 0, 0.18)
    const face = player
      ? Math.atan2(player.x - root.position.x, player.z - root.position.z)
      : 0
    const yaw = Math.atan2(dir.x, dir.z)
    const turn =
      mask === 15
        ? 0
        : Math.min(
            0.65,
            Math.max(-0.65, Math.atan2(sin(face - yaw), cos(face - yaw)))
          ) * still
    const delta = yaw + turn - (heading ?? yaw)
    heading =
      (heading ?? yaw) +
      Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 6))
    root.rotation.y = heading
    pose(t, d, pace / 0.39, smoothstep(age, 0.7, 2.4))
  }
  return {
    root,
    reset,
    update,
    get sleeping() {
      return age >= 2.4
    },
    get found() {
      return !!mask
    },
    get done() {
      return mask === 15
    },
    find(player) {
      if (mask || player.z < -0.48 || player.distanceTo(root.position) > 2.05)
        return false
      mask = 1
      return true
    },
    nearest: target,
    goal(player) {
      return target(player)?.p ?? root.position
    },
    sweep(g) {
      if (!mask || !groups.includes(g) || g.age) return false
      mask |= 2 << g.i
      g.age = 0.001
      return true
    },
  }
}
