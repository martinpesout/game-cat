import { millDust } from './mill-dust.js?mist'
import { sieve, looseNut } from './mill-sieve.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from './world.js'
import { dormouse } from './dormouse.js?eyes'
import { millTasks, teeth, shafts } from './mill-story.js?gift'
import { clearingAt, rainAt } from './weather.js'

const { sin, cos, PI, abs, hypot } = Math
const vec = (...a) => new T.Vector3(...a)
const ease = (t) => T.MathUtils.smoothstep(t, 0, 1)
const clamp = T.MathUtils.clamp
// Seconds from the start of hazelnut.mp3, after a short lift to the mouth.
const crunchTimes = [0.13, 0.29, 0.36, 0.52, 0.61, 0.78, 0.89, 1.33, 1.48, 1.58]
const closeUp = 5.75
const liftTime = 0.4
const steps = [
  [-2.5, 0, 1.21],
  [-2.5, 0.46, 0.27],
  [-2.5, 0.93, -0.62],
  [-2.5, 1.4, -1.82],
  [2.54, 1.4, -1.82],
  [2.54, 1.84, -0.59],
  [2.54, 2.24, 0.32],
  [2.54, 2.65, 1.62],
]
export function millRoom(textures) {
  const scene = new T.Scene(),
    r = random(417),
    groups = new Map()
  const cube = new RoundedBoxGeometry(1, 1, 1, 2, 0.028),
    ball = new T.SphereGeometry(1, 24, 16)
  const material = (color, map, roughness = 0.88) =>
    new T.MeshStandardMaterial({
      color,
      map: map || null,
      bumpMap: map || null,
      bumpScale: 0.012,
      roughness,
    })
  const wood = material(0xd1a678, textures[16]),
    dark = material(0x855634, textures[16]),
    light = material(0xffdfae, textures[16]),
    iron = material(0x413b35, null, 0.47),
    stone = material(0x938776, textures[12]),
    lime = material(0xe5ccab, textures[12]),
    rope = material(0xc39560),
    black = material(0x201613)
  const mat = new T.MeshBasicMaterial({ color: 0xffe6ae })
  const temp = new T.Object3D()
  function part(parent, geo, m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (geo === cube) {
      temp.position.set(x, y, z)
      temp.rotation.set(rx, ry, rz)
      temp.scale.set(w, h, d)
      temp.updateMatrix()
      if (!groups.has(parent)) groups.set(parent, new Map())
      const rigid = groups.get(parent)
      if (!rigid.has(m)) rigid.set(m, [])
      rigid.get(m).push(temp.matrix.clone())
      return
    }
    const o = new T.Mesh(geo, m)
    parent.add(o)
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz)
    o.scale.set(w, h, d)
    o.receiveShadow = true
    o.castShadow = parent === scene
    return o
  }
  const box = (...args) => part(scene, cube, ...args)
  const oval = (...args) => part(scene, ball, ...args)
  const cylinder = new T.CylinderGeometry(1, 1, 1, 40)
  const drum = (m, x, y, z, r, h, rx = 0, rz = 0) =>
    part(scene, cylinder, m, x, y, z, r, h, r, rx, 0, rz)
  const group = (x, y, z) => {
    const o = new T.Group()
    scene.add(o)
    o.position.set(x, y, z)
    return o
  }
  function boards(x, y, z, w, d, n) {
    for (let j = 0; j < n; j++)
      box(
        r() < 0.7 ? wood : light,
        x,
        y - 0.055,
        z + ((j + 0.5) / n - 0.5) * d,
        w,
        0.11,
        d / n - 0.003
      )
    for (const a of [-1, 1])
      box(dark, x, y - 0.18, z + a * d * 0.37, w, 0.19, 0.15)
  }
  boards(0, 0, 0, 8, 6, 28)
  for (const s of [-1, 1]) {
    box(lime, 4.09 * s, 2.7, 0, 0.2, 5.55, 6.1)
    box(lime, 0, 2.7, s * 3.1, 8.2, 5.55, 0.2)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 14; j++) {
        box(
          stone,
          -3.96 + j * 0.62 + (i % 2) * 0.3,
          0.12 + i * 0.25,
          2.99 * s,
          0.612,
          0.244,
          0.09 + r() * 0.06
        )
      }
    for (let i = -3; i <= 3; i++)
      box(dark, i * 1.25, 1.7, s * 2.88, 0.18, 3.55, 0.19)
    for (let k = 0; k < 11; k++)
      box(
        wood,
        0,
        5.42 - k * 0.19,
        s * (0.14 + k * 0.282),
        8,
        0.1,
        0.346,
        s * 0.59
      )
    for (let j = -3; j <= 3; j++)
      box(dark, j * 1.25, 4.29, s * 1.49, 0.15, 0.21, 3.7, s * 0.59)
    box(dark, 0, 3.29, s * 2.85, 8, 0.27, 0.25)
    for (const x of [-3.88, 3.88]) {
      box(wood, x, 2.61, s * 1.8, 0.22, 5.2, 0.22)
      box(dark, x, 3.91, s * 1.38, 0.26, 0.23, 3.3, s * 0.58)
    }
  }
  box(dark, 0, 5.23, 0, 8, 0.28, 0.32)
  // Deep window reveals, weathered crossbars and angled shutters.
  for (const [x, y, z] of [
    [-1.9, 2.48, -2.974],
    [1.86, 2.55, -2.974],
    [0.63, 3.24, 2.973],
  ]) {
    const f = -Math.sign(z)
    box(mat, x, y, z, 1.03, 1.12, 0.035)
    for (let j = -1; j <= 1; j++) {
      box(dark, x + j * 0.54, y, z + f * 0.092, j ? 0.093 : 0.042, 1.25, 0.17)
      box(wood, x, y + j * 0.59, z + f * 0.108, 1.18, j ? 0.085 : 0.047, 0.18)
    }
    box(light, x, y - 0.61, z + 0.15 * f, 1.31, 0.1, 0.36)
    for (const a of [-1, 1])
      for (let j = 0; j < 3; j++)
        box(
          wood,
          x + a * (0.67 + j * 0.133),
          y,
          z + f * (0.17 + 0.12 * j),
          0.18,
          1.22,
          0.041,
          0,
          -a * f * 0.74
        )
  }
  const sun = new T.DirectionalLight(0xffdb9c, 3.4)
  sun.position.set(-1.9, 2.48, -2.72)
  sun.target.position.set(0.1, 0.45, 1.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, {
    left: -5,
    right: 5,
    bottom: -4,
    top: 4,
    near: 0.05,
    far: 12,
  })
  sun.shadow.normalBias = 0.008
  sun.shadow.bias = -0.0002
  scene.add(sun, sun.target, new T.HemisphereLight(0xffeddb, 0xa28774, 1.12))
  for (const [x, y, z] of [
    [-2, 2.5, -2.1],
    [2, 2.7, -2.3],
    [0.6, 3.4, 2.15],
  ]) {
    const glow = new T.PointLight(0xffd392, 3.7, 4.9)
    glow.position.set(x, y, z)
    scene.add(glow)
  }
  const motes = new T.BufferGeometry(),
    dust = []
  for (let j = 0; j < 820; j++)
    dust.push(r() * 7 - 3.5, r() * 4.6, r() * 5 - 2.5)
  motes.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const haze = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffe2a2,
      size: 0.004,
      opacity: 0.34,
      transparent: true,
      depthWrite: false,
    })
  )
  scene.add(haze)
  const clouds = millDust(scene)
  // Hand sewn flour sacks, gathered tops and lashings.
  const cloth = document.createElement('canvas')
  cloth.width = cloth.height = 256
  const ctx = cloth.getContext('2d')
  ctx.fillStyle = '#be9d73'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 256; i += 2) {
    ctx.fillStyle = 'rgba(75,41,12,' + (0.08 + r() * 0.28) + ')'
    ctx.fillRect(i, 0, 1, 256)
    ctx.fillRect(0, i, 256, 1)
  }
  for (const i of [87, 93, 164, 170]) {
    ctx.fillStyle = '#753924'
    ctx.fillRect(i, 0, 3, 256)
  }
  const fabric = new T.CanvasTexture(cloth)
  fabric.colorSpace = T.SRGBColorSpace
  const linen = material(0xffefd2, fabric)
  const sackShape = new T.LatheGeometry(
    [
      [0, 0],
      [0.18, 0],
      [0.214, 0.05],
      [0.23, 0.21],
      [0.202, 0.39],
      [0.161, 0.46],
      [0.06, 0.525],
      [0.064, 0.55],
      [0.115, 0.61],
      [0, 0.58],
    ].map((v) => new T.Vector2(...v)),
    36
  )
  const verts = sackShape.attributes.position
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i)
    const f =
      1 +
      0.037 * sin(x * 42 + z * 28 + y * 12) +
      0.07 * sin(14 * Math.atan2(x, z)) * ease((y - 0.28) * 4)
    verts.setXYZ(i, x * f + 0.041 * y, y, z * f)
  }
  sackShape.computeVertexNormals()
  function sack(x, y, z, size = 1) {
    part(scene, sackShape, linen, x, y, z, size, size, size, 0, r() * 0.48)
    drum(
      rope,
      x + 0.024 * size,
      y + 0.535 * size,
      z,
      0.079 * size,
      0.036 * size
    )
  }
  function crate(x, y, z, w, h, d) {
    for (let j = 0; j < 4; j++)
      box(wood, x, y + ((j + 0.5) * h) / 4, z, w, h / 4 - 0.006, d)
    for (let j = 0; j < 5; j++)
      box(
        light,
        x,
        y + h,
        z + d * ((j + 0.5) / 5 - 0.5),
        w,
        0.025,
        d / 5 - 0.004
      )
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        box(
          dark,
          x + a * (w * 0.5 - 0.055),
          y + h / 2,
          z + (b * d) / 2,
          0.081,
          h,
          0.041
        )
        for (const t of [0.09, 0.91])
          box(
            iron,
            x + a * (w * 0.5 - 0.055),
            y + h * t,
            z + b * (d / 2 + 0.023),
            0.019,
            0.019,
            0.012
          )
      }
  }
  for (const j of [1, 2, 5, 6]) {
    const [x, y, z] = steps[j],
      base = j > 3 ? 1.4 : 0
    crate(x, base, z, 1.03, y - base, 0.87)
  }
  for (const s of [-1, 1]) {
    boards(s * 2.71, 1.4, -1.97, 2.62, 2.05, 9)
    for (const x of [1.53, 3.52]) box(dark, s * x, 0.65, -1.07, 0.15, 1.3, 0.17)
    for (let j = 0; j < 4; j++)
      sack(s * 3.49, 0, 1.92 - j * 0.54, 1 + r() * 0.3)
    sack(s * 3.68, 1.4, -2.63, 0.78)
  }
  boards(2.57, 1.4, -0.08, 1.15, 1.85, 8)
  boards(1.35, 2.65, 1.78, 4.86, 1.98, 9)
  for (const x of [-0.94, 3.65]) box(dark, x, 1.25, 0.97, 0.16, 2.55, 0.16)
  const bridge = group(-1.41, 1.4, -1.85)
  for (let j = 0; j < 13; j++)
    part(
      bridge,
      cube,
      wood,
      ((j + 0.5) * 2.82) / 13,
      -0.05,
      0,
      0.211,
      0.098,
      0.78
    )
  for (const s of [-1, 1])
    part(bridge, cube, dark, 1.41, -0.14, 0.28 * s, 2.82, 0.12, 0.1)
  // The axle drives the pit wheel beside the lower millstone.
  const wheel = group(1.04, 0.89, -0.21)
  function cog(parent, x, y, z, n, r) {
    const pivot = new T.Group()
    parent.add(pivot)
    pivot.position.set(x, y, z)
    const ring = new T.Mesh(
      new T.TorusGeometry(r * 0.81, r * 0.145, 8, 48),
      wood
    )
    pivot.add(ring)
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * PI) / n
      part(
        pivot,
        cube,
        light,
        r * cos(a),
        r * sin(a),
        0,
        (r * 2.75) / n,
        (r * 2.65) / n,
        r * 0.24,
        0,
        0,
        a
      )
      if (k % 4 === 0)
        part(
          pivot,
          cube,
          dark,
          r * 0.43 * cos(a),
          r * 0.43 * sin(a),
          0,
          r * 0.8,
          r * 0.118,
          r * 0.16,
          0,
          0,
          a
        )
    }
    return pivot
  }
  const pit = cog(wheel, 0, 0, 0, 28, 0.77)
  wheel.rotation.y = PI / 2
  drum(dark, 2.49, 0.89, -0.21, 0.11, 3.27, 0, PI / 2)
  drum(stone, 0, 0.26, 0, 0.69, 0.52)
  const runner = drum(stone, 0, 0.6, 0, 0.66, 0.135)
  drum(iron, 0, 0.92, 0, 0.057, 0.56)
  const hopper = new T.CylinderGeometry(0.64, 0.099, 0.51, 4)
  part(scene, hopper, wood, 0, 1.27, 0, 1, 1, 1, 0, PI / 4)
  for (const s of [-1, 1]) {
    box(dark, 0.58 * s, 0.77, 0, 0.103, 1.54, 0.12)
    for (let i = 0; i < 4; i++)
      box(wood, 0, 0.21 + i * 0.235, s * 0.86, 2.77, 0.093, 0.083)
  }
  const panel = group(-3.52, 1.87, -1.72)
  panel.rotation.y = PI / 2
  part(panel, cube, dark, 0, 0, 0, 1.49, 0.84, 0.13)
  const gears = teeth.map((n, j) => {
    const x = (shafts[j] - 500) * 0.00145
    part(panel, cylinder, iron, x, 0, 0.113, 0.026, 0.18, 0.026, PI / 2)
    return cog(panel, x, 0, 0.12, n, n * 0.00652)
  })
  crate(3.54, 1.4, -1.61, 0.62, 0.56, 0.81)
  // Four alternating chutes feed the screen beside the stones.
  box(dark, 1.04, 0.897, 0.908, 0.62, 0.75, 0.052)
  for (let i = 0; i < 4; i++) {
    const tilt = (i % 2 ? 1 : -1) * 0.19
    const y = 0.603 + i * 0.176
    box(light, 1.04, y, 1, 0.49, 0.022, 0.126, 0, 0, tilt)
    box(wood, 1.04, y + 0.019, 1.066, 0.49, 0.047, 0.015, 0, 0, tilt)
    drum(iron, 1.04, y, 1.04, 0.014, 0.1, PI / 2)
  }
  // Balance on a low bench opposite the flour trail.
  crate(-0.26, 0, 2.31, 1.48, 0.41, 0.62)
  box(iron, -0.26, 0.7, 2.31, 0.033, 0.58, 0.033)
  const arm = 0.43, beamY = 0.95, panY = 0.66, rim = 0.169
  box(iron, -0.26, beamY, 2.31, 2 * (arm + 0.09), 0.038, 0.045)
  for (const s of [-1, 1]) {
    const x = -0.26 + arm * s
    drum(iron, x, panY, 2.31, 0.182, 0.047)
    box(iron, x, beamY, 2.31, 0.052, 0.056, 0.058)
    box(rope, x, beamY, 2.31, 0.022, 0.022, 0.065)
    // Three suspension points on the rim converge inside the same collar.
    const bottom = panY + 0.017, rise = beamY - bottom
    for (let i = 0; i < 3; i++) {
      const yaw = PI / 2 + i * 2 * PI / 3
      box(
        rope,
        x + cos(yaw) * rim / 2,
        bottom + rise / 2,
        2.31 - sin(yaw) * rim / 2,
        0.009,
        hypot(rim, rise),
        0.009,
        0,
        yaw,
        Math.atan2(rim, rise)
      )
    }
  }
  crate(-0.69, 2.65, 2.31, 0.61, 0.41, 0.62)
  for (let i = 0; i < 48; i++)
    box(
      rope,
      -0.79 + r() * 0.4,
      2.659 + r() * 0.021,
      1.3 + r() * 0.41,
      0.21,
      0.005,
      0.009,
      0,
      r() * PI
    )
  // A low daylight opening on the path back out.
  box(mat, -2.47, 0.262, 2.766, 0.72, 0.524, 0.045)
  const daylight = new T.PointLight(0xffda96, 0.95, 1.65)
  daylight.position.set(-2.47, 0.28, 2.52)
  scene.add(daylight)
  box(dark, -2.47, 0.56, 2.735, 0.86, 0.09, 0.19)
  for (const s of [-1, 1])
    box(wood, -2.47 + s * 0.38, 0.263, 2.735, 0.08, 0.52, 0.18)
  // Flour patch and two distinct sets of tracks.
  const flour = material(0xfcebd6)
  // Fine, translucent flour on the wood, with clumped edges and scattered dust.
  const dustMap = document.createElement('canvas')
  dustMap.width = dustMap.height = 384
  const brush = dustMap.getContext('2d')
  for (let j = 0; j < 24000; j++) {
    const a = r() * PI * 2,
      d = (r() + r()) * 0.5
    const radius = 144 + sin(a * 5) * 18 + cos(a * 8) * 11
    const size = 0.6 + 4 * r() * (1 - d)
    brush.fillStyle = 'rgba(255,244,221,' + (0.08 + r() * 0.42) + ')'
    brush.fillRect(
      192 + radius * d * cos(a),
      192 + radius * d * sin(a),
      size,
      size
    )
  }
  const powder = new T.CanvasTexture(dustMap)
  powder.colorSpace = T.SRGBColorSpace
  const patch = new T.MeshStandardMaterial({
    map: powder,
    transparent: true,
    opacity: 0.87,
    depthWrite: false,
    roughness: 1,
  })
  const spills = [
    [-2.45, 0, 1.47, 1.85, 1.75],
    [-1.85, 0, 1.19, 1.13, 0.77],
    [0.57, 0, 0.61, 1.72, 1.53],
    [1.04, 0, 1.28, 1.1, 0.74],
    [-0.72, 0, 1.46, 0.9, 0.51],
    [-2.63, 0.476, 0.32, 0.71, 0.67],
    [2.41, 1.4, -1.69, 1.45, 0.94],
    [1.32, 2.65, 1.68, 1.21, 0.69],
    [2.48, 2.65, 1.21, 1.04, 0.82],
  ]
  const area = new T.PlaneGeometry(1, 1)
  const patches = new T.InstancedMesh(area, patch, spills.length)
  spills.forEach(([x, y, z, w, d], i) => {
    temp.position.set(x, y + 0.002, z)
    temp.rotation.set(-PI / 2, 0, i * 0.47)
    temp.scale.set(w, d, 1)
    temp.updateMatrix()
    patches.setMatrixAt(i, temp.matrix)
  })
  patches.receiveShadow = true
  scene.add(patches)
  function print(m) {
    const o = group(0, 0, 0)
    part(o, ball, m, 0, 0, 0, 0.025, 0.0015, 0.021)
    for (let i = -1; i <= 1; i++)
      part(
        o,
        ball,
        m,
        i * 0.021,
        0,
        -0.029 + 0.007 * abs(i),
        0.009,
        0.002,
        0.013
      )
    return o
  }
  for (let j = 0; j < 6; j++) {
    const mark = print(wood)
    mark.scale.setScalar(0.68)
    mark.position.set(-2.51 + 0.05 * (j % 2), 0.004, 1.97 - 0.175 * j)
  }
  const prints = Array.from({ length: 10 }, () => print(flour))
  for (const m of prints) m.visible = false
  const nuts = material(0xa85920)
  const nut = oval(nuts, 0, 0, 0, 0.023, 0.027, 0.023)
  // Fine ridges follow the grain of the hazelnut shell.
  const shell = ball.clone()
  const surface = shell.attributes.position
  const tint = []
  for (let i = 0; i < surface.count; i++) {
    const x = surface.getX(i),
      y = surface.getY(i),
      z = surface.getZ(i)
    const a = Math.atan2(z, x)
    const radius = 1 - 0.12 * y + 0.014 * sin(a * 12)
    surface.setXYZ(
      i,
      x * radius,
      y + 0.11 * Math.pow(Math.max(0, y), 5),
      z * radius
    )
    const streak =
      0.82 + 0.08 * cos(a * 29 + y) + 0.12 * sin(a * 16) + r() * 0.12
    tint.push(streak, streak, streak)
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  shell.computeVertexNormals()
  nut.geometry = shell
  nuts.vertexColors = true
  nuts.roughness = 0.53
  part(nut, ball, light, 0, -0.72, 0, 0.76, 0.35, 0.76)
  const drain = sieve(scene, box, wood, dark, iron, nut)
  nut.castShadow = false
  const animal = dormouse()
  scene.add(animal.root)
  // Teeth, spokes and planks are rigid within each moving assembly.
  for (const [parent, rigid] of groups)
    for (const [m, items] of rigid) {
      const mesh = new T.InstancedMesh(cube, m, items.length)
      items.forEach((v, i) => {
        mesh.setMatrixAt(i, v)
        mesh.setColorAt(i, new T.Color().setScalar(0.74 + 0.26 * r()))
      })
      mesh.receiveShadow = m !== mat
      mesh.castShadow = parent === scene && mesh.receiveShadow
      parent.add(mesh)
    }
  groups.clear()
  const pos = vec()
  let tier = 0,
    flight = null,
    clock = 0,
    stage = 2,
    visit = 0,
    peek = 0,
    crumb = 0,
    stamp = 0,
    wet = 0
  let lowering = 0,
    finish = 0,
    errand = '',
    shot = '',
    elapsedShot = 0,
    placedTime = -1,
    walk = 0,
    returning = false,
    aim = 0
  const v = vec(),
    dest = vec(),
    home = vec(-0.38, 2.658, 1.58),
    seed = vec(0.65, 2.678, 1.63),
    gift = vec(0.16, 2.678, 1.63)
  // The head is a child of the player model and its local +Z faces forward.
  const biteOffset = new T.Quaternion()
  const flourFalls = new T.InstancedMesh(ball, flour, 18)
  flourFalls.frustumCulled = false
  scene.add(flourFalls)
  const animalPos = animal.root.position
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.42, 0.24),
    new T.MeshBasicMaterial({
      color: 0x160d08,
      map: powder,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    })
  )
  shadow.rotation.x = -PI / 2
  scene.add(shadow)
  function reset(n, saved, album = {}) {
    clouds.reset()
    stage = n
    shot = ''
    errand =
      n === 3 && album.millErrand === 'found'
        ? 'found'
        : n === 4
        ? ['carry', 'placed'].includes(album.millErrand)
          ? album.millErrand
          : 'pickup'
        : ''
    drain(n >= 4 ? 5 : 0)
    returning =
      !!saved?.tier && (n === 5 || errand === 'found' || errand === 'pickup')
    lowering = finish = clock = walk = visit = peek = wet = 0
    placedTime = n === 5 ? 4 : errand === 'placed' ? 0 : -1
    tier = clamp(saved?.tier | 0, 0, n < 3 ? 3 : 7)
    pos.fromArray(steps[tier])
    if (!tier) pos.z = 2.38
    flight = null
    stamp = crumb = 0
    for (const m of prints) m.visible = false
    animalPos.copy(home)
    nut.scale.set(0.023, 0.027, 0.023)
    animal.root.rotation.y = PI / 2
    nut.visible = n !== 5
    bridge.rotation.z = n >= 3 ? 0 : 1.43
  }
  function near(x, z, d) {
    return hypot(pos.x - x, pos.z - z) < d
  }
  // Project the heading onto the next platform. Allow a paw-width of
  // tolerance at the lip, but never steer a jump back to the centre.
  function landing(down, yaw) {
    if (down ? !tier || tier === 4 : tier === 3 || tier === 7) return null
    const [x, y, z] = steps[tier + (down ? -1 : 1)]
    const forward = -cos(yaw)
    if (abs(forward) < 0.5 || (z - pos.z) * forward <= 0) return null
    const reach = (z - pos.z) / forward
    const distance = Math.min(1.25, reach)
    const endZ = pos.z + distance * forward
    const endX = pos.x - distance * sin(yaw)
    if (abs(endZ - z) > 0.3 || abs(endX - x) > 0.46) return null
    return vec(clamp(endX, x - 0.35, x + 0.35), y, endZ)
  }
  function target(yaw = aim) {
    const lower = landing(true, yaw)
    if (lower)
      return [
        'down',
        tier === 1 ? 'Seskočit na podlahu' : 'Seskočit na nižší bednu',
        lower,
      ]
    if (!tier && near(looseNut.x, looseNut.z, 0.79)) {
      if (errand === 'found') return ['grain', 'Uvolnit oříšek z obilí']
      if (errand === 'pickup') return ['pickNut', 'Vzít oříšek do tlamičky']
    }
    if (!tier && near(-0.26, 2.31, 1.14) && (!errand || cos(yaw) < -0.5))
      return ['scales', 'Zkusit váhy']
    if (!tier && near(-2.47, 2.99, 0.86) && cos(yaw) < -0.35)
      return ['exit', 'Vylézt ven']
    if (tier === 3 && stage === 2) return ['gears', 'Sestavit převod']
    if (tier === 7 && errand === 'carry' && near(seed.x, seed.z, 0.68))
      return ['nut', 'Položit oříšek před plcha']
    const higher = landing(false, yaw)
    return higher ? ['hop', 'Vyskočit výš', higher] : null
  }
  function goal() {
    if (!tier && (errand === 'pickup' || errand === 'found')) {
      if (pos.x < -1.16 && pos.z > 1.82) return vec(-1.43, 0.04, 1.51)
      return errand === 'pickup' ? looseNut : vec(1.04, 0.51, 1.11)
    }
    if (!tier && errand === 'carry' && pos.x > -1.35)
      return vec(-1.55, 0.06, 1.48)
    if (returning) {
      if (!tier) return vec(-2.47, 0.21, 2.76)
      if (tier === 4) return vec(-2.5, 1.4, -1.82)
      return vec(...steps[tier - 1])
    }
    if (!tier) return vec(-2.5, 0.46, 0.27)
    if (tier === 3)
      return stage === 2 ? vec(-3.48, 1.87, -1.72) : vec(2.36, 1.41, -1.85)
    if (tier === 7) return placedTime < 0 ? seed : home
    return vec(...steps[tier + 1])
  }
  function action(forward = false, yaw = aim) {
    if (flight || lowering || finish || shot) return
    const [item, , to] = target(yaw) ?? []
    if (item === 'pickNut' || item === 'nut') {
      shot = item
      elapsedShot = 0
      return item
    }
    if (to && forward) {
      launch(to, item === 'down')
      return item
    }
    if (!item || to) {
      flight = { from: pos.clone(), to: pos.clone(), age: 0, stay: true }
      return
    }
    return item
  }
  function launch(to, down) {
    returning = down
    flight = { from: pos.clone(), to, age: 0, down }
  }
  function bounds(p) {
    p.x = clamp(p.x, -3.18, 3.15)
    p.z = clamp(p.z, -2.61, 2.65)
    if (tier === 0) {
      if (abs(p.x - 1.04) < 0.38 && p.z > 0.85 && p.z < 1.48) return false
      if (abs(p.x) < 1.53 && abs(p.z) < 1.06) return false
      if (abs(p.x + 0.26) < 0.9 && abs(p.z - 2.31) < 0.48) return false
      if (abs(abs(p.x) - 2.5) < 0.66 && p.z < 0.87) return false
      if (abs(abs(p.x) - 1.53) < 0.23 && abs(p.z + 1.07) < 0.23) return false
      if (abs(p.x + 0.94) < 0.23 && abs(p.z - 0.97) < 0.23) return false
      if (p.x > 1.5 && p.z < 0.07 && p.z > -0.48) return false
    } else if (tier === 3 || tier === 4) {
      p.x = clamp(p.x, -2.65, 2.58)
      if (stage < 3 || lowering) p.x = Math.min(p.x, -1.53)
      p.z = clamp(p.z, -2.55, -1.26)
      if (abs(p.x) < 1.49) p.z = clamp(p.z, -2.12, -1.58)
      if (p.x > 1.55) tier = 4
      if (p.x < -1.55) tier = 3
    } else if (tier === 7) {
      p.x = clamp(p.x, 0.39, 3.14)
      p.z = clamp(p.z, 1.03, 2.49)
    } else {
      const [x, , z] = steps[tier]
      p.x = clamp(p.x, x - 0.35, x + 0.35)
      p.z = clamp(p.z, z - 0.3, z + 0.3)
    }
    return true
  }
  function update(dt, dir, yaw, pitch, camera, events, skyTime) {
    clock += dt
    aim = yaw
    let cutShot = shot
    const wasLowering = lowering > 0
    const wasEating = finish > 0
    const airborne = !!flight
    const old = pos.clone()
    let jump = 0
    if (flight) {
      const u = Math.min(1, (flight.age += dt) / 0.64)
      pos.lerpVectors(flight.from, flight.to, u)
      jump = (flight.stay ? 0.23 : 0.39) * 4 * u * (1 - u)
      if (u === 1) {
        if (!flight.stay) {
          tier += flight.down ? -1 : 1
          events.land(tier)
        }
        flight = null
      }
    } else if (!lowering && !finish && !shot) {
      for (const axis of ['x', 'z']) {
        v.copy(pos)
        v[axis] += dir[axis] * dt
        if (bounds(v)) pos.copy(v)
      }
      // Walk off the lip toward the next lower crate, even without Space.
      const lower = landing(true, yaw)
      if (lower && (tier >= 5 ? dir.z < -0.12 : dir.z > 0.12)) {
        const edge =
          tier === 7
            ? 1.04
            : tier === 3
            ? -1.27
            : steps[tier][2] + (tier >= 5 ? -0.29 : 0.29)
        if (tier >= 5 ? pos.z <= edge : pos.z >= edge) launch(lower, true)
      }
    }
    if (
      stage === 3 &&
      !errand &&
      tier === 7 &&
      !flight &&
      near(seed.x, seed.z, 1.04)
    ) {
      errand = 'found'
      returning = true
      cutShot = shot = 'meet'
      elapsedShot = 0
      events.story(errand, 'millFound')
    }
    const speed = hypot(old.x - pos.x, old.z - pos.z) / Math.max(0.001, dt)
    walk += dt * speed
    if (
      !flight &&
      spills.some(
        ([x, y, z, w, d]) =>
          abs(y - pos.y) < 0.04 &&
          ((pos.x - x) / w) ** 2 + ((pos.z - z) / d) ** 2 < 0.12
      )
    )
      wet = 10
    if (!tier && near(-2.45, 1.47, 0.65)) {
      wet = 10
      if (!visit) {
        events.earn('flour')
        visit = 1
      }
    }
    if (!flight && !jump && wet && walk - crumb > 0.19) {
      const m = prints[stamp++ % prints.length]
      crumb = walk
      m.position.copy(pos)
      m.position.x += 0.052 * (stamp % 2 ? 1 : -1)
      m.position.y +=
        tier === 1 || tier === 2 || tier === 5 || tier === 6 ? 0.018 : 0.003
      m.rotation.y = yaw
      m.scale.setScalar(0.52 + 0.048 * wet--)
      m.visible = true
      clouds.puff(
        m.position.x,
        m.position.y,
        m.position.z,
        (airborne ? 20 : 2) + wet
      )
    }
    const t = clock
    sun.intensity = 3.45 - 1.6 * rainAt(skyTime) + clearingAt(skyTime)
    clouds.update(t, sun.intensity, stage >= 4)
    haze.position.set(
      0.13 * sin(t * 0.4),
      0.088 * sin(t * 0.55),
      0.14 * cos(t * 0.27)
    )
    pit.rotation.z = -t * 0.73
    gears.forEach((g, i) => {
      g.visible = stage >= 3 || i === 0 || i === 5
      g.rotation.z =
        ((stage >= 3 || !i ? t * 16 : 0) * (i % 2 ? -1 : 1) +
          (i % 2 ? PI : 0)) /
        teeth[i]
    })
    if (stage >= 4) runner.rotation.y = t * 1.4
    flourFalls.visible = stage >= 4
    if (flourFalls.visible) {
      temp.scale.set(0.009, 0.025, 0.009)
      temp.rotation.set(0, 0, 0)
      for (let j = 0; j < flourFalls.count; j++) {
        temp.position.set(
          0.56 + 0.03 * sin(j * 8),
          0.585 - ((t * 1.25 + j * 0.17) % 1) * 0.52,
          0.5 + 0.055 * cos(j)
        )
        temp.updateMatrix()
        flourFalls.setMatrixAt(j, temp.matrix)
      }
      flourFalls.instanceMatrix.needsUpdate = true
    }
    // The dormouse runs between cover and the flour trail, then peeks over the loft edge.
    const before = animalPos.clone()
    let bite = 0,
      chew = 0
    const farewell = stage === 5 && finish > 0 && finish < 3
    if (stage === 5 && (!finish || farewell)) {
      // The plch sniffs the kitten, then runs back to the straw.
      const approach = ease((3 - finish) / 0.67)
      const retreat = ease((finish - 1.42) / -0.98)
      animalPos.set(
        0.074 + 0.18 * approach - 0.83 * retreat,
        2.658 + 0.004 * sin(19 * t) * sin(retreat * PI),
        1.63 - 0.135 * retreat
      )
      animal.root.visible = true
      nut.visible = false
    } else if (stage < 4 && !errand) {
      if (tier === 0) {
        const shy = near(-1.68, 1.45, 1.04)
        peek = clamp(peek + (shy ? -dt : dt) * 1.1, 0, 1)
        animalPos.set(-0.37 - 1.42 * ease(peek), 0.005, 1.65 - 0.22 * peek)
        animal.root.visible = peek > 0.05
      } else {
        animal.root.visible = true
        animalPos.set(
          -0.6 + ease((sin(t * 0.72) - 0.05) * 2) * 0.62,
          2.658,
          1.28
        )
      }
    } else {
      animal.root.visible = true
      if (placedTime < 0) animalPos.lerp(home, 1 - Math.exp(-dt * 5))
      if (placedTime >= 0) {
        placedTime += dt
        nut.position.copy(gift)
        nut.rotation.set(0, -PI / 2, 0, 'YXZ')
        if (
          stage === 5 ||
          (placedTime > 1 && (tier !== 7 || !near(seed.x, seed.z, 0.98)))
        ) {
          dest.set(gift.x - 0.086, 2.658, gift.z)
          v.subVectors(dest, animalPos)
          animalPos.addScaledVector(
            v,
            Math.min(1, (dt * 0.81) / Math.max(0.001, v.length()))
          )
          if (v.length() < 0.015) {
            if (stage === 4) {
              stage = 5
              errand = ''
              finish = closeUp
              events.earn('dormouse')
            }
            const elapsed = closeUp - finish
            bite = ease(elapsed * 2)
            if (finish > 0) {
              for (const peak of crunchTimes) {
                const distance = abs(elapsed - liftTime - peak)
                chew = Math.max(chew, 1 - ease(distance / 0.065))
              }
            }
            nut.scale
              .set(0.023, 0.027, 0.023)
              .multiplyScalar(1 - 0.8 * ease((elapsed - 1.87) / 0.81))
            nut.position.y += bite * (0.041 - 0.002 * chew)
          }
        }
      }
    }
    shadow.position.copy(animalPos)
    shadow.position.y = tier === 0 && stage < 4 && !errand ? 0.003 : 2.654
    shadow.visible = animal.root.visible
    const dist = animalPos.distanceTo(before)
    const heading =
      dist > 0.0001
        ? Math.atan2(animalPos.x - before.x, animalPos.z - before.z)
        : stage === 5 && (!finish || finish < 0.58)
        ? 0.72
        : stage >= 4
        ? 1.57
        : Math.atan2(pos.x - animalPos.x, pos.z - animalPos.z)
    const a = heading - animal.root.rotation.y
    animal.root.rotation.y += Math.atan2(sin(a), cos(a)) * Math.min(1, dt * 14)
    animal.animate(
      t,
      dt,
      Math.min(0.1, dist * 2.15),
      0,
      animal.root.visible &&
        ((tier === 0 && stage < 4 && !errand) || tier >= 3),
      bite,
      chew
    )
    camera.position.copy(pos)
    camera.position.y +=
      0.383 + jump + 0.01 * sin(walk * 8) * Math.min(speed, 1)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (shot) {
      elapsedShot += dt
      const t = elapsedShot
      let length = 2.6
      if (shot === 'meet') {
        camera.position.set(0.56, 2.88, 1.96)
        camera.lookAt(-0.32, 2.72, 1.58)
      } else if (shot === 'grain') {
        length = 5.1
        drain(t)
        if (t - dt < 4.027 && t >= 4.027) events.tap()
        const follow = ease((t - 3.05) / 1.45)
        camera.position.set(
          1.41 + 0.15 * follow,
          0.78 - 0.56 * follow,
          1.79 + 0.26 * follow
        )
        camera.lookAt(1.04, 0.36 - 0.33 * follow, 1.04 + 0.56 * follow)
      } else {
        length = 1.94
        const pick = shot === 'pickNut'
        const contact = pick ? looseNut : gift
        const base = contact.y - 0.027
        const cat = events.cat
        const dip = ease(t / 0.79) - ease((t - 1.04) / 0.81)
        const held = pick ? t >= 0.94 : t < 0.94
        if (cat) {
          cat.root.position.copy(contact)
          cat.root.position.y = base
          cat.root.rotation.set(0, pick ? PI : -PI / 2, 0)
          cat.root.translateZ(-0.344)
          cat.animate(clock, 0, 0, true, 0, -1, 0, {
            retrieve: dip,
            grip: pick ? ease((t - 0.52) / 0.36) : 1 - ease((t - 1.01) / 0.38),
          })
          if (held) {
            nut.position.set(0, -0.093, 0.149)
            cat.head.localToWorld(nut.position)
            if (pick && t - dt < 0.94) {
              cat.head
                .getWorldQuaternion(biteOffset)
                .invert()
                .multiply(nut.quaternion)
            }
            cat.head.getWorldQuaternion(nut.quaternion)
            if (pick) nut.quaternion.multiply(biteOffset)
          }
        }
        if (!held) {
          nut.position.copy(contact)
          if (!pick)
            nut.rotation.set(
              0.81 * (1 - ease((t - 0.94) / 0.27)),
              -PI / 2,
              0,
              'YXZ'
            )
        }
        if (!pick && t - dt < 0.94 && t >= 0.94) events.tap()
        camera.position
          .copy(contact)
          .add(pick ? vec(0.66, 0.192, -0.31) : vec(-0.32, 0.192, 0.66))
        camera.lookAt(
          contact.x + (pick ? 0 : 0.14),
          base + 0.192 - 0.072 * dip,
          contact.z + (pick ? 0.14 : 0)
        )
      }
      if (t >= length) {
        if (shot === 'pickNut') errand = 'carry'
        if (shot === 'nut') {
          errand = 'placed'
          placedTime = 0
        }
        shot = ''
        events.story(
          errand,
          { carry: 'millCarry', placed: 'millWait', pickup: 'mill4' }[errand]
        )
      }
    } else if (errand === 'carry') {
      // The shell just clears the lower edge of the kitten's field of view.
      const depth = 0.177
      nut.position.set(
        0.004 * sin(walk * 7),
        -depth * Math.tan((camera.fov * PI) / 360) -
          0.011 +
          0.002 * sin(walk * 8),
        -depth
      )
      nut.position.applyQuaternion(camera.quaternion).add(camera.position)
      nut.quaternion.copy(camera.quaternion)
      nut.rotateZ(0.18 + 0.05 * sin(walk * 7))
    }
    if (lowering) {
      lowering = Math.max(0, lowering - dt)
      // The hinge starts after 0.3 s and the first landing thump is at 3.0 s.
      bridge.rotation.z = 1.43 * ease((lowering - 0.85) / 2.7)
      camera.position.set(-2.46, 2.22, -0.91)
      camera.lookAt(0.19, 1.65, -1.85)
    } else if (finish) {
      const previous = finish
      finish = Math.max(0, finish - dt)
      if (previous > closeUp - liftTime && finish <= closeUp - liftTime)
        events.crunch()
      if (previous > 0.65 && finish <= 0.65) events.fed()
      if (!finish) returning = true
      if (farewell) {
        const cat = events.cat
        if (cat) {
          cat.root.position.set(0.743, 2.65, 1.63)
          cat.root.rotation.set(0, -PI / 2, 0)
          cat.animate(clock, 0, 0, true, 0, -1, 0, {
            retrieve: 0.65 + 0.12 * sin(PI * ease((3 - finish) / 1.8)),
            sleep: ease((1.72 - finish) / 0.32) - ease((1.4 - finish) / 0.34),
          })
        }
        const back = ease((1.54 - finish) / 1.38)
        camera.position.set(0.19 - 0.46 * back, 2.86, 2.19 + back * 0.22)
        camera.lookAt(0.32 - 0.84 * back, 2.779, 1.61)
      } else {
        camera.position.set(0.27, 2.831, 2.06 + 0.033 * finish)
        camera.lookAt(0.024, 2.739, 1.6)
      }
    }
    camera.updateMatrixWorld()
    const item = flight || cutShot || finish || lowering ? null : target()
    // Keep the route visible even when the next jump is behind the kitten.
    // Nearby optional actions get a separate paw only when in view.
    let point = goal()
    let extra = null
    if (item) {
      const [action] = item
      if (action === 'gears') point = panel.position
      if (action === 'grain') point = vec(1.04, 0.77, 1)
      if (action === 'pickNut') point = looseNut
      if (action === 'nut') point = gift
      if (action === 'scales') extra = vec(-0.26, 0.96, 2.31)
      if (action === 'exit' && !returning) extra = vec(-2.47, 0.21, 2.76)
    }
    const message = cutShot
      ? {
          meet: 'Plch ztratil oříšek!',
          grain: 'Co se skrývá pod obilím?',
          pickNut: 'Mína bere oříšek do tlamičky.',
          nut: 'Oříšek pro plcha…',
        }[cutShot]
      : flight
      ? ''
      : lowering
      ? 'Lávka se spouští…'
      : finish
      ? 'Plch má svůj oříšek!'
      : stage === 4 && placedTime >= 0
      ? 'Ustup od oříšku a chvíli počkej.'
      : !tier && !item && (errand === 'found' || errand === 'pickup')
      ? errand === 'pickup'
        ? 'Vezmi oříšek před sítem.'
        : 'Prozkoumej obilí u mlýnských kamenů.'
      : !item &&
        !returning &&
        (tier === 4 || tier === 1 || tier === 2 || tier === 5 || tier === 6)
      ? 'Natoč se k další bedně a přibliž se k okraji.'
      : returning && !item
      ? !tier
        ? 'Projdi světlou skulinou ven.'
        : tier === 4
        ? 'Přejdi lávku zpátky.'
        : errand === 'found'
        ? 'Po bednách dolů k obilí.'
        : 'Po bednách dolů ke světlé skulině.'
      : item
      ? item[1]
      : tier === 0 && errand === 'carry'
      ? 'S oříškem po bednách nahoru k plchovi.'
      : tier === 0
      ? 'Sleduj stopy v mouce k bednám. Vedle vchodu najdeš váhy.'
      : tier === 3
      ? 'Přejdi lávku na druhou stranu.'
      : tier === 7
      ? 'Přibliž se k plchovi u truhly.'
      : millTasks[stage]
    return {
      message,
      bridgeReady: wasLowering && !lowering,
      leaving:
        !tier &&
        !flight &&
        abs(pos.x + 2.47) < 0.39 &&
        pos.z > 2.61 &&
        dir.z > 0.12,
      item: lowering || finish ? null : item?.[0],
      speed,
      air: !!flight,
      cut: !!(lowering || finish || wasEating || cutShot),
      showCat: farewell || cutShot === 'nut' || cutShot === 'pickNut',
      carrying: errand === 'carry',
      point: cutShot || finish || lowering ? null : point,
      extra,
    }
  }
  return {
    scene,
    reset,
    update,
    action,
    get errand() {
      return errand
    },
    get tier() {
      return tier
    },
    get returning() {
      return returning
    },
    get busy() {
      return !!(flight || lowering || finish || shot)
    },
    reveal() {
      return goal().clone().sub(pos)
    },
    solve(kind) {
      if (kind === 'gears') {
        lowering = 3.85
        stage = 3
      }
      if (kind === 'grain') {
        stage = 4
        errand = 'pickup'
        returning = false
        elapsedShot = 0
        shot = 'grain'
      }
    },
    dispose() {
      const resources = new Set([fabric, powder, sun.shadow])
      scene.traverse((o) => {
        if (o.geometry) resources.add(o.geometry)
        if (o.material) resources.add(o.material)
        if (o.isInstancedMesh) resources.add(o)
      })
      for (const obj of resources) obj.dispose()
    },
  }
}
