import { millEntry, trimMillGrass } from './mill-entry.js'
import { hatch, sluice } from './mill-story.js'
import { apiary } from './apiary.js?woodland1'
import { stream } from './stream.js'
import * as T from 'three'
import { random } from './world.js'
import { terrain, river, lane, groundAt, rope } from './country.js?woodland1'
const { sin, cos, PI } = Math
export function turned(profile) {
  return new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    48
  )
}
export function countryside(scene, add, mats, shapes, textures, plants) {
  const r = random(320)
  const wood = mats.timber
  const iron = mats.iron
  function mesh(parent, g, m, x, y, z) {
    const piece = new T.Mesh(g, m)
    piece.position.set(x, y, z)
    piece.receiveShadow = true
    parent.add(piece)
    return piece
  }
  // A full top rail holds the two pivot pins. The lower rail ends
  // are cut back for the kitten but remain nailed to the posts.
  add('rail', 8.88, 0.83, -4, 0.099, 0.96, 0.092, PI / 2, 0, PI / 2)
  add('rail', 9.077, 0.96, -4, 0.078, 1.11, 0.105, PI / 2, 0, PI / 2)
  const loose = []
  for (const s of [-1, 1]) {
    const pivot = new T.Group()
    pivot.position.set(9, 0.932, -4 + s * 0.319)
    for (const offset of [0, -0.18]) {
      const plank = mesh(
        pivot,
        shapes.picket,
        mats.picket,
        0,
        -0.37,
        s * offset
      )
      plank.scale.set(0.162, 1.09, 0.055)
      plank.rotation.y = -PI / 2
      plank.castShadow = true
    }
    mesh(
      pivot,
      new T.BoxGeometry(0.074, 0.096, 0.37),
      wood,
      -0.065,
      0,
      -s * 0.08
    )
    for (const x of [-0.11, 0.122])
      mesh(pivot, shapes.nail, iron, x, 0, 0).scale.setScalar(0.021)
    add(
      'rail',
      8.92,
      0.27,
      -4 + s * 0.452,
      0.094,
      0.23,
      0.095,
      PI / 2,
      0,
      PI / 2
    )
    scene.add(pivot)
    loose.push({ pivot, s, velocity: 0 })
  }
  // Country lane. Repeat the path along its length with wandering edges.
  const track = new T.PlaneGeometry(68.5, 2, 548, 16).rotateX(-PI / 2)
  const edge = random(833)
  const p = track.attributes.position
  for (let i = 0; i < p.count; i++) {
    const jitter = i % 549 < 209 ? r() : edge() // preserve the original lane seed
    const x = p.getX(i) + 42.75,
      z = lane(x) + p.getZ(i) * (0.94 + 0.09 * sin(x * 3) + jitter * 0.065)
    p.setXYZ(i, x, terrain(x, z) + 0.014, z)
  }
  track.computeVertexNormals()
  const dirt = textures[1].clone()
  dirt.repeat.set(34.25, 1)
  mesh(
    scene,
    track,
    new T.MeshStandardMaterial({
      map: dirt,
      color: 0xdfbe8a,
      bumpMap: dirt,
      bumpScale: 0.035,
    }),
    0,
    0,
    0
  )
  const meadow = []
  for (let i = 0; i < 11800; i++) {
    const x = 9.6 + r() * 29,
      z = -12 + r() * 25
    const gap = Math.abs(z - lane(x))
    if (
      gap < 0.82 ||
      terrain(x, z) < -0.025 ||
      Math.abs(x - river(z)) < 1.19 ||
      (Math.abs(x - 26) < 1.32 && Math.abs(z + 6) < 1.32) ||
      (x < 17.7 && (z > 2.8 || z < -6.9))
    )
      continue
    const size = (0.07 + r() * 0.19) * Math.min(1, gap - 0.45)
    meadow.push([x, z, size, r() * 6, r(), terrain(x, z)])
    if (i % 8 === 0)
      add(
        'leaf',
        x,
        terrain(x, z) + 0.034,
        z,
        0.16,
        0.17,
        1,
        r() * 6,
        -1.47,
        0,
        0.65 + r() * 0.31
      )
  }
  trimMillGrass(meadow)
  plants.meadow(meadow)
  const water = stream(scene, add, mats, shapes, textures)
  for (let s of [-1, 1]) {
    add('timber', 19.75, -0.08, -2 + s * 0.84, 4.35, 0.24, 0.14)
    for (let i = 0; i < 5; i++) {
      const x = 17.75 + i
      add('timber', x, 0.43, -2 + s * 1.02, 0.105, 1.27, 0.105)
    }
    for (const y of [0.5, 1.01])
      add('rail', 19.75, y, -2 + s * 1.02, 4.2, 0.09, 0.09)
  }
  for (let i = 0; i < 22; i++) {
    const x = 17.7 + ((i + 0.5) * 4.1) / 22
    add(
      'plank',
      x,
      groundAt(x, -2) - 0.046,
      -2,
      0.181,
      0.092,
      2.1,
      0,
      0,
      0.09 * cos(((x - 17.7) * PI) / 4.1),
      0.7 + 0.3 * r()
    )
    for (let s of [-1, 1])
      add(
        'nail',
        x,
        groundAt(x, -2) + 0.003,
        -2 + 0.82 * s,
        0.017,
        0.007,
        0.017
      )
  }
  // A low, broken board over the old flour delivery hatch.
  const updateEntry = millEntry(scene, wood)
  const hx = hatch.x
  add('iron', hx, 0.198, 2.944, 0.78, 0.402, 0.055)
  for (const s of [-1, 1]) {
    add('timber', hx + s * 0.417, 0.257, 2.896, 0.105, 0.52, 0.153)
    add('iron', hx + s * 0.417, 0.38, 2.816, 0.033, 0.034, 0.02)
    add('plank', hx + s * 0.32, 0.25, 2.89, 0.1, 0.47, 0.074, 0, 0, s * 0.14)
    add('timber', 18.72 + s * 0.56, 0.38, 1.22, 0.134, 1.35, 0.16)
  }
  add('timber', hx, 0.475, 2.869, 1.1, 0.132, 0.18, 0, 0, 0.068)
  add('plank', hx - 0.05, 0.045, 2.755, 0.82, 0.055, 0.45, 0.04, -0.11)
  add('wood', 18.72, 0.912, 1.22, 1.4, 0.15, 0.25)
  add('timber', sluice.x + 0.14, 0.456, sluice.z, 0.18, 0.94, 0.18)
  add('iron', sluice.x + 0.14, 0.81, sluice.z, 0.23, 0.09, 0.22)
  add('wood', sluice.x, 0.91, sluice.z, 0.59, 0.071, 0.071, 0, 0, 0.34)
  const gate = mesh(
    scene,
    new T.BoxGeometry(1.02, 0.52, 0.116),
    wood,
    18.72,
    0.13,
    1.19
  )
  let powered = false

  // Oak undershot wheel fixed to the gable on the far side of the mill.
  const wheel = new T.Group()
  wheel.position.set(18.74, 1.21, 6)
  scene.add(wheel)
  const axle = mesh(
    scene,
    new T.CylinderGeometry(0.123, 0.123, 2.83, 24),
    wood,
    18.64,
    1.21,
    6
  )
  axle.rotation.z = PI / 2
  for (let s of [-1, 1]) {
    const side = s * 0.39
    for (const [radius, thick, mat] of [
      [1.38, 0.088, wood],
      [1.462, 0.018, iron],
      [0.255, 0.045, iron],
    ]) {
      mesh(
        wheel,
        new T.TorusGeometry(radius, thick, 8, 64),
        mat,
        side,
        0,
        0
      ).rotation.y = PI / 2
    }
    for (let j = 0; j < 6; j++) {
      mesh(
        wheel,
        new T.BoxGeometry(0.106, 2.75, 0.119),
        wood,
        side,
        0,
        0
      ).rotation.x = (j * PI) / 6
    }
  }
  const blades = new T.InstancedMesh(
    new T.BoxGeometry(0.94, 0.28, 0.05),
    mats.rail,
    28
  )
  const o = new T.Object3D()
  for (let i = 0; i < 28; i++) {
    const a = (i * PI) / 14
    o.position.set(0, 1.42 * cos(a), 1.42 * sin(a))
    o.rotation.x = a + 0.18
    o.updateMatrix()
    blades.setMatrixAt(i, o.matrix)
  }
  wheel.add(blades)
  mesh(
    wheel,
    new T.CylinderGeometry(0.26, 0.26, 0.94, 20),
    wood,
    0,
    0,
    0
  ).rotation.z = PI / 2
  for (let s of [-1, 1])
    add('timber', 19.98, 0.52, 6 + s * 0.41, 0.18, 2, 0.19, 0, -s * 0.44)
  add('timber', 19.98, 1.03, 6, 0.35, 0.21, 1.04)
  // A timber channel guides the current under the paddles.
  for (let s of [-1, 1]) {
    add('plank', 18.74 + s * 0.47, -0.095, 3.35, 0.094, 0.36, 3.92, 0, 0.025)
    for (let z = 1.5; z <= 5.4; z += 1.2)
      add('timber', 18.74 + s * 0.53, -0.29, z, 0.135, 0.89, 0.14)
  }
  add('plank', 18.74, -0.37, 3.35, 0.96, 0.08, 3.92)
  add('lime', 17.27, -0.28, 6, 0.64, 0.59, 6.17)
  // Mill loft shutters over the axle, facing the stream.
  add('timber', 17.59, 3.8, 6, 0.12, 1.28, 1.24)
  for (let i = 0; i < 8; i++)
    add(
      'plank',
      17.67,
      3.8,
      5.51 + i * 0.14,
      0.06,
      1.15,
      0.132,
      0,
      0,
      0,
      0.52 + (i % 3) * 0.08
    )
  for (const s of [-1, 1])
    for (const y of [3.41, 4.19])
      add('iron', 17.71, y, 6 + s * 0.41, 0.036, 0.07, 0.38)
  add('timber', 17.7, 3.13, 6, 0.35, 0.135, 1.42)
  // Masonry bell tower with a recessed door, open lantern and patinated roof.
  for (let s of [-1, 1]) {
    add('lime', 26 + 1.14 * s, 1.89, -6, 0.24, 2.75, 2.52)
    add('lime', 26 + 0.86 * s, 1.89, -4.86, 0.8, 2.75, 0.24)
    add('blue', 26 + 0.86 * s, 0.82, -4.72, 0.8, 0.54, 0.04)
    add('timber', 26 + 0.47 * s, 1.56, -4.74, 0.092, 2.05, 0.17)
    for (let q of [-1, 1])
      add('timber', 26 + s * 0.82, 3.98, -6 + q * 0.82, 0.18, 1.65, 0.18)
  }
  add('lime', 26, 1.89, -7.14, 2.5, 2.75, 0.24)
  add('lime', 26, 2.91, -4.86, 1, 0.71, 0.24)
  add('timber', 26, 2.56, -4.75, 1.11, 0.12, 0.19)
  add('timber', 26, 4.54, -6, 2.14, 0.21, 0.23)
  for (const s of [-1, 1])
    add('timber', 26 + s * 1.14, 3.26, -6, 0.2, 0.16, 2.77)
  add('plank', 26, 0.558, -6, 2.24, 0.032, 2.42)
  add('art', 26, 2.94, -4.73, 1.34, 0.5, 1)
  for (const s of [-1, 1]) {
    add('blue', 26 + s * 1.263, 0.82, -6, 0.032, 0.54, 2.53)
    add('timber', 26 + s * 1.28, 2.14, -6, 0.048, 0.94, 0.45)
    add('iron', 26 + s * 1.31, 2.14, -6, 0.022, 0.78, 0.316)
    add('lime', 26 + s * 1.35, 1.65, -6, 0.28, 0.095, 0.66)
  }
  // Devotional print on the rear wall, with a recessed oak frame and gilt slip.
  const print = new T.MeshStandardMaterial({
    map: textures[17], roughness: 0.76, emissiveMap: textures[17],
    emissive: 0x362919,
  })
  mesh(scene, new T.PlaneGeometry(0.52, 0.78), print, 26, 1.78, -6.984)
  add('timber', 26, 1.78, -7.002, 0.604, 0.864, 0.032)
  for (const s of [-1, 1]) {
    add('timber', 26 + s * 0.281, 1.78, -6.977, 0.046, 0.864, 0.052)
    add('timber', 26, 1.78 + s * 0.411, -6.977, 0.516, 0.046, 0.052)
    add('ochre', 26 + s * 0.259, 1.78, -6.967, 0.013, 0.787, 0.016)
    add('ochre', 26, 1.78 + s * 0.389, -6.967, 0.505, 0.013, 0.016)
    add('plank', 26 + s * 0.294, 1.78, -6.95, 0.01, 0.858, 0.009, 0, 0, 0, 0.56)
    add('plank', 26, 1.78 + s * 0.424, -6.95, 0.578, 0.01, 0.009, 0, 0, 0, 0.56)
  }
  // Timber soffit, fascia and drip edge around an open central well.
  for (const s of [-1, 1]) {
    for (const [y, d, w, h, mat] of [
      [3.207, 1.252, 0.46, 0.104, 'plank'],
      [3.26, 1.461, 0.099, 0.172, 'timber'],
      [3.289, 1.508, 0.046, 0.054, 'iron'],
    ]) {
      add(mat, 26, y, -6 + s * d, 3.016, h, w)
      add(mat, 26 + s * d, y, -6, w, h, 3.016 - 2 * w)
    }
    for (const u of [-0.98, -0.49, 0, 0.49, 0.98]) {
      add('timber', 26 + u, 3.137, -6 + s * 1.33, 0.092, 0.097, 0.385)
      add('timber', 26 + s * 1.33, 3.137, -6 + u, 0.385, 0.097, 0.092)
    }
  }
  const roof = new T.MeshStandardMaterial({
    color: 0x37534c,
    roughness: 0.65,
    metalness: 0.25,
  })
  for (const [y, top, bottom, h] of [
    [3.46, 1.42, 2.13, 0.37],
    [5.49, 0.05, 1.87, 1.61],
  ]) {
    mesh(
      scene,
      new T.CylinderGeometry(top, bottom, h, 4, 1, y < 4),
      roof,
      26,
      y,
      -6
    ).rotation.y = PI / 4
    roof.side = T.DoubleSide
  }
  add('iron', 26, 6.57, -6, 0.055, 0.83, 0.055)
  add('iron', 26, 6.69, -6, 0.46, 0.057, 0.055)
  const bronze = new T.MeshStandardMaterial({
    color: 0xcd8740,
    metalness: 0.45,
    roughness: 0.34,
    side: T.DoubleSide,
  })
  const bell = new T.Group()
  bell.position.set(26, 4.44, -6)
  scene.add(bell)
  mesh(
    bell,
    turned([
      [0.48, -0.83],
      [0.5, -0.79],
      [0.39, -0.68],
      [0.29, -0.48],
      [0.24, -0.16],
      [0.21, -0.1],
      [0.08, -0.06],
      [0.06, 0],
      [0, 0],
    ]),
    bronze,
    0,
    0,
    0
  )
  for (const [y, radius] of [
    [-0.76, 0.47],
    [-0.65, 0.385],
    [-0.19, 0.25],
  ])
    mesh(
      bell,
      new T.TorusGeometry(radius, 0.014, 8, 40),
      bronze,
      0,
      y,
      0
    ).rotation.x = PI / 2
  mesh(bell, new T.SphereGeometry(0.081, 16, 12), iron, 0, -0.86, 0)
  const pull = new T.Group()
  pull.position.set(rope.x, 3.62, rope.z)
  scene.add(pull)
  const hemp = new T.MeshStandardMaterial({
    color: 0xc2a06b,
    map: textures[16],
  })
  mesh(pull, new T.CylinderGeometry(0.019, 0.019, 2.56, 12), hemp, 0, -1.28, 0)
  mesh(pull, new T.TorusGeometry(0.082, 0.019, 8, 32), hemp, 0, -2.63, 0)
  for (let i = 0; i < 5; i++)
    mesh(
      pull,
      new T.TorusGeometry(0.026, 0.01, 6, 16),
      hemp,
      0,
      -2.475 - i * 0.015,
      0
    ).rotation.x = PI / 2
  let elapsed = 20
  // Split rail pasture and a fence at the boundary of the meadow.
  function fence(x, z, dx, dz, n) {
    for (let i = 0; i <= n; i++) {
      const a = x + i * dx,
        b = z + i * dz,
        y = terrain(a, b)
      const greeting = z===1 && dx && a<=32
      add('post', a, y + (greeting?.77:.68), b, .16, greeting?1.57:1.39, .16, 0, 0, r()*.04)
      if (i === n) break
      const dy = terrain(a + dx, b + dz) - y
      for (const h of [0.48, greeting && !i ? 1.42 : 1.12])
        add(
          'rail',
          a + dx / 2,
          y + h + dy / 2,
          b + dz / 2,
          dx || 0.088,
          0.116,
          dz || 0.088,
          0,
          dz ? -Math.atan(dy / dz) : 0,
          dx ? Math.atan(dy / dx) : 0,
          0.64 + r() * 0.34
        )
    }
  }
  for (const x of [30, 38]) fence(x, 1, 0, 2, 3)
  for (const z of [1, 7]) fence(30, z, 2, 0, 4)
  fence(22, -9.3, 2, 0, 7)
  fence(22, 11.1, 2, 0, 7)
  for (const z of [-9.3, 11.1]) fence(36, z, 2, 0, 9)
  fence(54, -9.3, 0, 2.34, 4)
  fence(54, 2.94, 0, 2.04, 4)
  for(const z of [-9.3,11.1]) fence(54,z,2.125,0,8)
  fence(71,-9.3,0,2.04,10)
  const fly = apiary(scene, add, mats, shapes, textures, plants)
  return {
    water,
    power(on){powered=on},
    ring() {
      elapsed = 0
    },
    update(t, dt, player) {
      const pressure = Math.max(
        0,
        1 - Math.hypot((player.x - 9) / 0.59, (player.z + 4) / 0.79)
      )
      for (const board of loose) {
        const { pivot, s } = board
        const goal = s * (-0.069 - 0.54 * Math.sin((pressure * PI) / 2))
        board.velocity +=
          ((goal - pivot.rotation.x) * 138 - board.velocity * 13) * dt
        pivot.rotation.x += board.velocity * dt
      }
      updateEntry(powered,dt)
      fly(t, player)
      water.update(t, player)
      gate.position.y+=((powered?.62:.13)-gate.position.y)*(1-Math.exp(-dt*2))
      wheel.rotation.x -= dt*(.024+.336*(gate.position.y-.13)/.49)
      water.chute.position.y=powered?-.074:-.21
      elapsed += dt
      bell.rotation.x = 0.72 * sin(7 * elapsed) * Math.exp(-elapsed * 0.73)
      pull.rotation.z = 0.14 * sin(9 * elapsed) * Math.exp(-elapsed * 1.4)
      pull.scale.y = 1 + 0.088 * Math.exp(-elapsed * 6)
    },
  }
}
