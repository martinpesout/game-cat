import * as T from 'three'
import { cartons, puddle, rope } from './country.js'
import { turned } from './mill.js'
import { random } from './world.js'
const { sin, cos, PI } = Math
function cardboard() {
  const rand = random(134),
    pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    const n =
      rand() * 22 + 6 * sin(i * 0.19) + 5 * cos(Math.floor(i / 1024) * 1.5)
    pixels.set([161 + n, 112 + n, 64 + n, 255], i)
  }
  const map = new T.DataTexture(pixels, 256, 256)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.needsUpdate = true
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0015,
    roughness: 0.92,
  })
}
export function furnishings(scene, add, mats, mill) {
  const items = [],
    rand = random(54)
  function item(name, x, y, z, update, reach = 1) {
    const prop = {
      name,
      p: new T.Vector3(x, y, z),
      age: 20,
      update,
      reach,
      hit() {
        this.age = 0
        if (name === 'bell') mill.ring()
      },
    }
    items.push(prop)
  }
  mats.card = cardboard()
  for (const [x, y, z] of cartons) {
    add('card', x, y + 0.01, z, 0.8, 0.019, 0.68, 0, 0, 0, 0.49)
    for (const s of [-1, 1]) {
      add('card', x + s * 0.4, y + 0.22, z, 0.012, 0.44, 0.68, 0, 0, 0, 0.83)
      add('card', x, y + 0.22, z + s * 0.34, 0.81, 0.44, 0.012)
      add(
        'card',
        x + s * 0.526,
        y + 0.453,
        z,
        0.26,
        0.009,
        0.675,
        0,
        0,
        s * 0.12,
        0.91
      )
      add(
        'card',
        x,
        y + 0.4,
        z + s * 0.456,
        0.79,
        0.01,
        0.247,
        0,
        s * 0.346,
        0,
        0.79
      )
      for (let j = 0; j < 4; j++)
        add(
          'card',
          x + s * 0.41,
          y + 0.155,
          z - 0.13 + j * 0.044,
          0.003,
          0.075,
          0.016,
          0,
          0,
          0,
          0.19
        )
    }
  }
  for (const s of [-1, 1]) {
    const geo = new T.PlaneGeometry(0.51, 1.56, 44, 22)
    const cloth = new T.Mesh(geo, mats.lace)
    cloth.position.set(-4.95 + s * 0.612, 1.74, -21.395)
    scene.add(cloth)
    const pos = geo.attributes.position,
      rest = pos.array.slice()
    item(
      'curtain',
      cloth.position.x,
      0.98,
      -21.33,
      (age, t) => {
        const swing = Math.exp(-1.9 * age) * sin(9 * age)
        for (let i = 0; i < pos.count; i++) {
          const x = rest[i * 3],
            y = rest[i * 3 + 1],
            h = 0.5 - y / 1.56
          const fold = sin(x * 69 + 0.44 * h + sin(t * 0.74) * 0.31 * h)
          pos.setXYZ(
            i,
            x + s * h * (0.13 * swing + 0.006 * sin(1.7 * t)),
            y + h * (0.013 * fold + 0.055 * swing * swing),
            0.047 * fold + 0.23 * swing * h * h + 0.017 * h * sin(t * 1.8 + x)
          )
        }
        pos.needsUpdate = true
        geo.computeVertexNormals()
      },
      1.21
    )
  }
  const cup = new T.Group()
  cup.position.set(-3.31, 0.854, -19.83)
  scene.add(cup)
  const porcelain = new T.MeshStandardMaterial({
    color: 0xffefcf,
    roughness: 0.21,
  })
  const mug = new T.Mesh(
    turned([
      [0, 0],
      [0.055, 0],
      [0.066, 0.012],
      [0.074, 0.133],
      [0.072, 0.141],
      [0.064, 0.14],
      [0.058, 0.023],
      [0, 0.02],
    ]),
    porcelain
  )
  mug.castShadow = true
  cup.add(mug)
  const handle = new T.Mesh(
    new T.TorusGeometry(0.045, 0.009, 10, 36),
    porcelain
  )
  handle.position.set(-0.084, 0.078, 0)
  cup.add(handle)
  for (const y of [0.028, 0.115, 0.126]) {
    const stripe = new T.Mesh(
      new T.TorusGeometry(0.065 + y * 0.067, 0.0028, 8, 36),
      mats.glaze
    )
    stripe.position.y = y
    stripe.rotation.x = PI / 2
    cup.add(stripe)
  }
  item(
    'cup',
    -3.31,
    0.9,
    -19.83,
    (age) => {
      cup.rotation.z = 0.27 * sin(age * 24) * Math.exp(-age * 3.4)
      cup.position.y = 0.854 + 0.061 * Math.abs(sin(cup.rotation.z))
    },
    1.1
  )
  item('bell', rope.x, rope.y, rope.z, () => {})
  function nearest(p, yaw) {
    let best = null,
      dist = Infinity
    for (const obj of items) {
      const dx = obj.p.x - p.x,
        dz = obj.p.z - p.z,
        d = p.distanceTo(obj.p)
      if (
        d < obj.reach &&
        d < dist &&
        (Math.hypot(dx, dz) < 0.38 || -sin(yaw) * dx - cos(yaw) * dz > 0.1)
      ) {
        dist = d
        best = obj
      }
    }
    return best
  }
  const water = wetPaws(scene, rand)
  return {
    nearest,
    water,
    reset() {
      water.reset()
      for (const obj of items) obj.age = 20
    },
    update(t, dt) {
      for (const obj of items) {
        obj.age += dt
        obj.update(obj.age, t)
      }
      water.update(dt)
    },
  }
}
export function inPuddle(p) {
  return (
    p.y < 0.06 &&
    ((p.x - puddle.x) / puddle.rx) ** 2 + ((p.z - puddle.z) / puddle.rz) ** 2 <
      1
  )
}
function wetPaws(scene, r) {
  const drops = [],
    prints = [],
    rings = []
  const bead = new T.SphereGeometry(1, 6, 5)
  const clear = new T.MeshStandardMaterial({
    color: 0xc2e1df,
    transparent: true,
    opacity: 0.59,
    roughness: 0.07,
    depthWrite: false,
  })
  for (let i = 0; i < 32; i++) {
    const m = new T.Mesh(bead, clear)
    m.visible = false
    scene.add(m)
    drops.push({ m, v: new T.Vector3() })
  }
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(
      new T.RingGeometry(0.94, 1, 44),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
    )
    ring.rotation.x = -PI / 2
    ring.visible = false
    scene.add(ring)
    rings.push(ring)
  }
  for (let i = 0; i < 12; i++) {
    const paw = new T.Group()
    const mat = new T.MeshStandardMaterial({
      color: 0x36200f,
      transparent: true,
      roughness: 0.19,
      depthWrite: false,
    })
    for (let j = -1; j < 4; j++) {
      const pad = new T.Mesh(bead, mat)
      if (j === -1) pad.scale.set(0.026, 0.001, 0.02)
      else {
        pad.position.set((j - 1.5) * 0.019, 0, -0.036 + 0.007 * (j - 1.5) ** 2)
        pad.scale.set(0.008, 0.001, 0.011)
      }
      paw.add(pad)
    }
    paw.visible = false
    scene.add(paw)
    prints.push({ paw, mat, age: 10 })
  }
  const last = new T.Vector3()
  let remaining = 0,
    step = 0,
    ripple = 0,
    inside = false
  function walk(p, yaw, floor) {
    if (!floor) {
      inside = false
      return false
    }
    const wet = inPuddle(p)
    if ((wet === inside || !wet) && last.distanceTo(p) < 0.224) return false
    last.copy(p)
    const s = step++ % 2 ? 1 : -1
    inside = wet
    if (wet) {
      remaining = 10
      const ring = rings[ripple++ % 3]
      ring.position.set(p.x, 0.016, p.z)
      ring.visible = true
      ring.scale.setScalar(0.024)
      for (const { m, v } of drops) {
        if (m.visible) continue
        m.visible = true
        m.position.set(p.x + s * 0.05, 0.024, p.z)
        const a = 6.28 * r(),
          size = 0.004 + 0.009 * r()
        v.set(cos(a) * r(), 0.45 + r() * 1.33, sin(a) * r())
        m.scale.set(size, size * 1.64, size)
      }
      return true
    }
    if (remaining && p.y < 0.02) {
      const mark = prints[step % prints.length]
      mark.age = 0
      mark.strength = remaining-- * 0.057
      mark.paw.visible = true
      mark.paw.rotation.y = yaw
      mark.paw.position.set(
        p.x + cos(yaw) * s * 0.073,
        0.018,
        p.z - sin(yaw) * s * 0.073
      )
    }
    return false
  }
  function update(dt) {
    for (const { m, v } of drops)
      if (m.visible) {
        v.y -= 9.81 * dt
        m.position.addScaledVector(v, dt)
        if (m.position.y <= 0) m.visible = false
      }
    for (const ring of rings)
      if (ring.visible) {
        ring.scale.addScalar(dt * 0.37)
        ring.material.opacity = Math.max(0, 0.35 - ring.scale.x)
        ring.visible = ring.material.opacity > 0
      }
    for (const mark of prints)
      if (mark.paw.visible) {
        mark.age += dt
        mark.mat.opacity = mark.strength * Math.max(0, 1 - mark.age / 9)
        mark.paw.visible = mark.age < 9
      }
  }
  function reset() {
    remaining = 0
    inside = false
    for (const mark of prints) mark.paw.visible = false
    for (const ring of rings) ring.visible = false
    for (const { m } of drops) m.visible = false
  }
  return { walk, update, reset }
}
