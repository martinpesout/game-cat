import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, mouseHole } from './world.js'
import { bed, bowl } from './country.js'

// The cotton weave, rag rug and painted ceramics share a small palette.
function pattern(kind) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d'),
    r = random(461)
  c.fillStyle = '#ffedcd'
  c.fillRect(0, 0, 512, 512)
  const red = '#a22424',
    blue = '#174479',
    green = '#355533'
  if (kind === 'china') {
    c.translate(256, 256)
    for (const radius of [160, 169, 235, 246]) {
      c.strokeStyle = blue
      c.lineWidth = 6
      c.beginPath()
      c.arc(0, 0, radius, 0, 7)
      c.stroke()
    }
    function petal(x, y, w, h, color) {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, w, h, 0, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 16; i++) {
      c.rotate(Math.PI / 8)
      petal(0, 201, 13, 24, i % 2 ? red : blue)
      petal(34, 200, 7, 12, green)
      if (i % 2) petal(0, 95, 16, 50, green)
      else petal(0, 81, 24, 51, red)
    }
    petal(0, 0, 38, 38, blue)
    petal(0, 0, 24, 24, '#edaa28')
  } else if (kind === 'rug') {
    for (let i = 0; i < 64; i++) {
      c.fillStyle = [red, red, '#e6ab65', blue, blue, '#f9dfb1', red, green][
        Math.min(i, 63 - i) % 8
      ]
      c.fillRect(0, i * 8, 512, 8)
    }
    for (const x of [6, 16, 485, 495]) {
      c.fillStyle = '#efd69d'
      c.fillRect(x, 0, 6, 512)
    }
  } else {
    c.fillStyle = '#b01216a6'
    for (let i = 0; i < 512; i += 64) {
      c.fillRect(i, 0, 32, 512)
      c.fillRect(0, i, 512, 32)
    }
  }
  for (let i = 0; i < 512; i += 2) {
    c.fillStyle = 'rgba(50,20,10,' + r() * 0.24 + ')'
    c.fillRect(0, i, 512, 1)
    c.fillRect(i, 0, 1, 512)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

export function furnish(scene, add, mats, shapes, textures) {
  const r = random(164)
  const plain = (color, map = null) =>
    new T.MeshStandardMaterial({ color, map })
  const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.065)
  const circle = new T.CircleGeometry(0.5, 48)
  const wood = textures[16].clone()
  wood.repeat.x = 0.11
  wood.offset.x = 0.13
  const ceramic = plain(0x387358, textures[12])
  ceramic.roughness = 0.24
  const ring = new T.TorusGeometry(0.44, 0.042, 8, 36)
  const pot = new T.LatheGeometry(
    [
      [0, 0],
      [0.26, 0],
      [0.38, 0.05],
      [0.48, 0.36],
      [0.43, 0.57],
      [0.28, 0.72],
      [0.25, 0.9],
      [0.32, 0.96],
      [0.32, 1],
      [0.22, 1],
      [0.2, 0.9],
      [0.18, 0.7],
      [0, 0.66],
    ].map((p) => new T.Vector2(...p)),
    32
  )
  Object.assign(mats, {
    timber: plain(0xb78a60, wood),
    plank: plain(0xffdfae, wood),
    hearth: plain(0x1d382b),
    glaze: ceramic,
    lip: ceramic,
    table: plain(0xc39669, textures[2]),
    leg: plain(0x91603e, wood),
    cabinet: plain(0x73432a, textures[2]),
    seat: plain(0xb57541, wood),
    china: plain(0xffffff, pattern('china')),
    jug: plain(0xffe6bd),
    brass: plain(0xd59c48),
    cloth: plain(0xffffff, pattern('cloth')),
    rug: plain(0xffffff, pattern('rug')),
    ember: new T.MeshBasicMaterial({ color: 0xff8126 }),
    lace: new T.MeshStandardMaterial({
      color: 0xffefcf,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.72,
    }),
    yarn: plain(0xb42218),
    thread: plain(0xfe6b4c),
  })
  Object.assign(shapes, {
    glaze: round,
    lip: ring,
    china: circle,
    jug: pot,
    brass: new T.SphereGeometry(1, 12, 10),
    yarn: new T.SphereGeometry(1, 32, 24),
    thread: ring,
  })
  // Narrow boards, worn threshold, ceiling joists and skirting.
  for (let i = 0; i < 34; i++)
    add(
      'plank',
      -7.63 + i * 0.22,
      -0.031,
      -19,
      0.218,
      5.56,
      0.078,
      0,
      Math.PI / 2,
      0,
      0.62 + r() * 0.3
    )
  for (let i = 0; i < 8; i++)
    add('timber', -7.5 + i, 2.85, -19, 0.17, 5.48, 0.2, 0, Math.PI / 2)
  // Split the skirting around the worn arch of the mouse hole.
  add('timber', -0.35, 0.09, -19, 0.08, 5.4, 0.18, 0, Math.PI / 2)
  for (const [a, b] of [
    [-21.7, mouseHole.z - 0.18],
    [mouseHole.z + 0.18, -16.3],
  ])
    add('timber', -7.65, 0.09, (a + b) / 2, 0.08, b - a, 0.18, 0, Math.PI / 2)
  function arch(radius) {
    const path = new T.Shape()
    path.moveTo(-radius, 0)
    path.lineTo(-radius, 0.17)
    path.absarc(0, 0.17, radius, Math.PI, 0, true)
    path.lineTo(radius, 0)
    return path
  }
  const trim = arch(0.18)
  trim.holes.push(arch(0.155))
  shapes.arch = new T.ExtrudeGeometry(trim, {
    depth: 0.065,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
  })
  shapes.den = new T.ShapeGeometry(arch(0.155))
  mats.arch = plain(0x653c21, wood)
  mats.den = plain(0x100905)
  add('arch', mouseHole.x - 0.074, 0.008, mouseHole.z, 1, 1, 1, Math.PI / 2)
  add('den', mouseHole.x - 0.071, 0.008, mouseHole.z, 1, 1, 1, Math.PI / 2)
  // Darken the parts of the mouse still inside the recess.
  shapes.recess = shapes.den
  mats.recess = new T.MeshBasicMaterial({
    color: 0x100703,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  })
  for (const depth of [0.055, 0.027, 0.009])
    add('recess', mouseHole.x - depth, 0.008, mouseHole.z, 1, 1, 1, Math.PI / 2)
  kittyCorner(add, mats, shapes)
  add('timber', -4, 0.09, -21.65, 0.08, 7.4, 0.18, Math.PI / 2, Math.PI / 2)
  for (let i = 0; i < 5; i++)
    add(
      'lime',
      -4.95,
      -0.044,
      -15.08 - i * 0.29,
      1.3,
      0.105,
      0.284,
      0,
      0,
      0,
      0.6 + 0.25 * r()
    )
  add('rug', -4.95, 0.01, -18.92, 1.24, 0.006, 3.98)
  for (const x of [-5.62, -4.28]) add('timber', x, 1.23, -16.34, 0.1, 2.46, 0.1)
  add('timber', -4.95, 2.44, -16.34, 1.46, 0.12, 0.1)
  add('brass', -5.48, 1, -17.5, 0.065, 0.05, 0.05)
  // Recessed casement with gathered curtains and flowers.
  for (const x of [-5.56, -4.95, -4.34])
    add('timber', x, 1.61, -21.82, 0.065, 1.64, 0.09)
  for (const y of [0.83, 1.72, 2.39])
    add('timber', -4.95, y, -21.82, 1.3, 0.07, 0.08)
  add('plank', -4.95, 0.81, -21.69, 1.65, 0.09, 0.56)
  add('timber', -4.95, 2.52, -21.49, 1.94, 0.04, 0.05)
  for (const s of [-1, 1]) {
    const x = -4.95 + s * 0.41
    add('jug', x, 0.85, -21.5, 0.24, 0.21, 0.24)
    for (let i = 0; i < 13; i++) {
      add(
        'foliage',
        x + r() * 0.26 - 0.13,
        1.08 + r() * 0.085,
        -21.5 + r() * 0.12,
        0.063,
        0.042,
        0.06
      )
      add(
        'geranium',
        x + r() * 0.25 - 0.125,
        1.17 + r() * 0.14,
        -21.48,
        0.037,
        0.04,
        0.036
      )
    }
  }
  // Two tiers of moulded stove tiles with raised circular centres.
  for (const [width, height, y, n] of [
    [1.52, 1.22, 0.13, 5],
    [1.21, 0.93, 1.4, 4],
  ]) {
    add(
      'hearth',
      -6.84,
      y + height / 2,
      -20.83,
      width - 0.05,
      height,
      width - 0.05
    )
    for (const edge of [y, y + height])
      add('glaze', -6.84, edge, -20.83, width + 0.14, 0.12, width + 0.14)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n - 1; j++)
        for (const side of [0, 1]) {
          const u = (i + 0.5 - n / 2) * 0.3,
            h = y + (j + 0.5) * 0.303
          const x = -6.84 + (side ? width / 2 : u),
            z = -20.83 + (side ? u : width / 2)
          add(
            'glaze',
            x,
            h,
            z,
            0.296,
            0.298,
            0.092,
            (side * Math.PI) / 2,
            0,
            0,
            0.78 + r() * 0.32
          )
          add(
            'lip',
            x + side * 0.047,
            h,
            z + (1 - side) * 0.047,
            0.236,
            0.236,
            0.69,
            (side * Math.PI) / 2
          )
        }
  }
  add('iron', -6.84, 0.56, -20.01, 0.78, 0.62, 0.09)
  add('ember', -6.84, 0.56, -19.955, 0.61, 0.41, 0.02)
  for (let i = -3; i <= 3; i++)
    add('iron', -6.84 + i * 0.084, 0.56, -19.93, 0.019, 0.44, 0.03)
  add('brass', -6.47, 0.56, -19.92, 0.046, 0.046, 0.04)
  add('iron', -7.16, 2.67, -21.14, 0.28, 0.7, 0.28)
  add('jug', -6.56, 2.39, -20.54, 0.28, 0.32, 0.28)
  // Family table, painted plate rail and a cupboard full of earthenware.
  add('cloth', -2.55, 0.843, -20.24, 2.15, 0.02, 1)
  add('cloth', -2.55, 0.735, -19.74, 2.15, 0.22, 0.018)
  add('jug', -2.25, 0.85, -20.25, 0.3, 0.38, 0.3)
  add('timber', -2.55, 0.86, -21.54, 2.36, 0.34, 0.09)
  add('timber', -2.55, 1.58, -21.54, 2.75, 0.085, 0.32)
  for (let i = 0; i < 5; i++)
    add('china', -3.57 + i * 0.51, 1.83, -21.49, 0.435, 0.435, 1, -0.04, -0.16)
  add('art', -2.55, 2.44, -21.678, 1.82, 0.6, 1)
  for (let i = 0; i < 3; i++) {
    const y = 0.83 + i * 0.45
    add('timber', -1.11, y, -19.2, 0.37, 0.07, 1.94)
    for (let j = 0; j < 5; j++)
      add(
        'jug',
        -1.14,
        y + 0.035,
        -19.95 + j * 0.36,
        0.21,
        0.18 + r() * 0.2,
        0.21
      )
  }
  for (const z of [-19.63, -18.77]) {
    add('timber', -1.025, 0.4, z, 0.062, 0.73, 0.81)
    add('brass', -1.09, 0.55, z, 0.052, 0.044, 0.044)
  }
  for (const x of [-6.65, -2.25]) {
    add('art', x, 1.78, -16.322, 1.64, 0.78, 1, Math.PI)
    add('timber', x, 1.34, -16.4, 1.85, 0.074, 0.24)
  }
  const fire = new T.PointLight(0xff862e, 2.3, 3.8)
  fire.position.set(-6.84, 0.56, -19.72)
  const bulb = new T.PointLight(0xffc683, 8, 6)
  bulb.position.set(-3.1, 2.02, -19.67)
  add('iron', -3.1, 2.63, -19.67, 0.022, 0.7, 0.022)
  add('jug', -3.1, 2.14, -19.67, 0.46, 0.24, 0.46)
  add('ember', -3.1, 2.13, -19.67, 0.12, 0.08, 0.12)
  scene.add(fire, bulb)
  return (t) => {
    fire.intensity = 2.3 + 0.16 * Math.sin(t * 7) + 0.09 * Math.sin(t * 17)
  }
}

// A flattened checked cushion, rolled rim and a low glazed milk bowl.
function kittyCorner(add, mats, shapes) {
  function turn(profile) {
    return new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      64
    )
  }
  const { x, z, height } = bed
  const padding = turn([
    [0, 0],
    [0.48, 0],
    [0.54, 0.024],
    [0.57, 0.07],
    [0.575, 0.125],
    [0.56, 0.162],
    [0.52, 0.18],
    [0.49, 0.172],
    [0.46, 0.14],
    [0.445, 0.085],
    [0.42, 0.055],
    [0, 0.055],
  ])
  const pos = padding.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const angle = Math.atan2(pos.getX(i), pos.getZ(i))
    const fold = 0.005 * Math.sin(angle * 15) + 0.003 * Math.cos(angle * 27)
    const dip = 0.08 * Math.max(0, -Math.cos(angle)) ** 4
    pos.setY(i, pos.getY(i) * (1 + (fold - dip) / 0.18))
  }
  padding.computeVertexNormals()
  shapes.bolster = padding
  mats.bolster = mats.cloth
  add('bolster', x, 0.009, z, 1.12, 1, 0.94)
  shapes.pillow = new T.SphereGeometry(1, 48, 20)
  mats.pillow = new T.MeshStandardMaterial({
    color: 0xd9ae79,
    roughness: 1,
    bumpMap: mats.cloth.map,
    bumpScale: 0.0015,
  })
  add('pillow', x, height - 0.041, z, 0.52, 0.041, 0.44)
  shapes.seam = new T.TorusGeometry(0.565, 0.006, 8, 64)
  mats.seam = mats.thread
  add('seam', x, 0.067, z, 1.12, 0.94, 1, 0, Math.PI / 2)
  shapes.bowl = turn([
    [0, 0],
    [0.108, 0],
    [0.122, 0.01],
    [0.16, 0.086],
    [0.164, 0.102],
    [0.158, 0.11],
    [0.148, 0.107],
    [0.141, 0.086],
    [0.11, 0.025],
    [0, 0.024],
  ])
  mats.bowl = new T.MeshStandardMaterial({ color: 0xffe6be, roughness: 0.23 })
  add('bowl', bowl.x, 0.009, bowl.z, 1, 1, 1)
  shapes.cobalt = new T.TorusGeometry(0.16, 0.004, 8, 48)
  mats.cobalt = new T.MeshStandardMaterial({ color: 0x244d86, roughness: 0.17 })
  for (const [y, r] of [
    [0.109, 1],
    [0.089, 0.99],
    [0.077, 0.95],
  ])
    add('cobalt', bowl.x, y, bowl.z, r, r, 1, 0, Math.PI / 2)
  shapes.milk = turn([
    [0.142, 0.004],
    [0.136, 0],
    [0, 0],
  ])
  mats.milk = new T.MeshStandardMaterial({ color: 0xfff9e9, roughness: 0.12 })
  add('milk', bowl.x, 0.093, bowl.z, 1, 1, 1)
}
