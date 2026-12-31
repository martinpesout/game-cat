import * as T from 'three'
import { pondRadius } from './pond-layout.js'
import { underRoof } from './hay-shelter.js'
import { random } from './world.js'
import {
  lane,
  terrain,
  puddles,
  poolRadius,
  woodland,
  logs,
} from './country.js?pond2'
import { goals, prints } from './trail.js?woodland1'
const { cos, sin, PI } = Math
const up = new T.Vector3(0, 1, 0)
function normal(x, z) {
  return new T.Vector3(
    terrain(x - 0.05, z) - terrain(x + 0.05, z),
    0.1,
    terrain(x, z - 0.05) - terrain(x, z + 0.05)
  ).normalize()
}
function impression(i, r) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 192
  const c = canvas.getContext('2d')
  c.scale(1.8, 1.8)
  const path = new Path2D(prints[i])
  c.translate(3, 6)
  c.fillStyle = '#ffdc92'
  c.fill(path, 'evenodd')
  c.translate(0, -3)
  c.fillStyle = '#21130a'
  c.shadowColor = '#50260c'
  c.shadowBlur = 6
  c.fill(path, 'evenodd')
  c.globalCompositeOperation = 'destination-out'
  for (let k = 0; k < 2000; k++) {
    c.globalAlpha = r() * 0.75
    c.fillRect(r() * 100, r() * 100, r() * 2, r() * 2)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function ironShoe(textures) {
  const shoe = new T.Group(),
    outline = new T.Shape()
  outline.moveTo(-0.076, -0.086)
  outline.bezierCurveTo(-0.143, 0.144, 0.143, 0.144, 0.076, -0.086)
  outline.lineTo(0.049, -0.08)
  outline.bezierCurveTo(0.11, 0.104, -0.11, 0.104, -0.049, -0.08)
  outline.closePath()
  for (const s of [-1, 1])
    for (const [x, y] of [
      [0.073, -0.044],
      [0.076, -0.008],
      [0.068, 0.026],
      [0.047, 0.055],
    ]) {
      const nail = new T.Path()
      nail.absellipse(s * x, y, 0.004, 0.006, 0, PI * 2)
      outline.holes.push(nail)
    }
  const iron = new T.Mesh(
    new T.ExtrudeGeometry(outline, {
      depth: 0.009,
      bevelSize: 0.0015,
      bevelThickness: 0.001,
      bevelSegments: 2,
      curveSegments: 26,
    }),
    new T.MeshStandardMaterial({
      color: 0x95877d,
      roughness: 0.48,
      metalness: 0.4,
      bumpMap: textures[6],
      bumpScale: 0.001,
    })
  )
  iron.rotation.x = -PI / 2
  shoe.add(iron)
  const contact = new T.Mesh(
    iron.geometry,
    new T.MeshBasicMaterial({
      color: 0x241709,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
  )
  contact.rotation.x = -PI / 2
  contact.scale.set(1.05, 1.05, 0.05)
  contact.position.y = -0.004
  shoe.add(contact)
  shoe.position.copy(goals[4])
  shoe.position.y -= 0.005
  shoe.quaternion.setFromUnitVectors(
    up,
    normal(shoe.position.x, shoe.position.z)
  )
  shoe.rotateY(0.6)
  return shoe
}
export function woodlandDetails(scene, textures) {
  const r = random(18371)
  const root = new T.Group(),
    border = new T.Group()
  root.add(border)
  const dummy = new T.Object3D()
  function batch(parent, geo, mat, n, place) {
    const mesh = new T.InstancedMesh(geo, mat, n)
    for (let i = 0; i < n; i++) {
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      const tint = place(i)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (tint) mesh.setColorAt(i, new T.Color(tint))
    }
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  const sets = []
  function stamp(id, points, stage) {
    const mat = new T.MeshStandardMaterial({
      map: impression(id, r),
      transparent: true,
      opacity: 0.97,
      depthWrite: false,
    })
    const mesh = batch(root, plane, mat, points.length, (i) => {
      const [x, z, a] = points[i]
      dummy.position.set(x, terrain(x, z) + 0.023, z)
      dummy.quaternion.setFromUnitVectors(up, normal(x, z))
      dummy.rotateY(a + 0.18 * (r() - 0.5))
      dummy.scale.setScalar((id ? 0.145 : 0.215) * (0.96 + 0.1 * r()))
    })
    sets.push({ mesh, stage })
  }
  for (const n of [2, 3, 4]) {
    const points = []
    for (let x = goals[n - 1].x; x < goals[n].x; x += 0.48 + r() * 0.21) {
      const z =
        lane(x) -
        0.18 +
        0.16 * sin(1.4 * x) +
        (points.length % 2 ? 0.13 : -0.13)
      if (!puddles.some((p) => poolRadius(p, x, z) < 1.07))
        points.push([
          x,
          z,
          -PI / 2 - Math.atan((lane(x + 0.1) - lane(x - 0.1)) * 5),
        ])
    }
    stamp(0, points, n)
    if (n < 4)
      for (const s of [-1, 1]) {
        const { x, z } = goals[n]
        stamp(
          (n === 2 ? 3 : 5) + (s === 1 ? 1 : 0),
          Array.from({ length: 8 }, (_, i) => [
            x + i * 0.16,
            z + s * i * 0.25,
            s === 1 ? -2.56 : -0.58,
          ]),
          n
        )
      }
  }
  const leaves = new T.MeshStandardMaterial({
    map: textures[5],
    alphaTest: 0.42,
    side: T.DoubleSide,
  })
  const ochre = () =>
    [0xc97429, 0xffcb65, 0xb44b1e, 0x875530, 0xf5bd74][Math.floor(r() * 5)]
  batch(border, plane, leaves, 1650, () => {
    const x = 54 + r() * 19,
      z = lane(x) + (r() < 0.5 ? 1 : -1) * (0.72 + r() ** 2 * 5)
    dummy.position.set(x, pondRadius(x,z)<1.02 ? -1 : terrain(x, z) + .024, z)
    dummy.quaternion.setFromUnitVectors(up, normal(x, z))
    dummy.rotateY(6 * r())
    dummy.rotateX(0.25 * r())
    dummy.scale.setScalar(0.06 + r() * 0.14)
    return ochre()
  })
  // Paired tapering pinnae along each bent fern stem.
  const verts = []
  for (let i = 0; i < 16; i++) {
    const h = i / 16,
      w = 0.15 * (1 - h ** 2),
      y = 0.38 * sin(2.4 * h)
    for (const s of [-1, 1])
      verts.push(0, y, h, w * s, y - 0.04, h + 0.12, 0, y + 0.03, h + 0.09)
  }
  const fern = new T.BufferGeometry()
  fern.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  fern.computeVertexNormals()
  let x, z
  batch(
    border,
    fern,
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
    900,
    (i) => {
      if (i % 9 === 0) {
        x = 54 + r() * 18
        z = lane(x) + (r() < 0.5 ? 1 : -1) * (1.2 + 6 * r())
      }
      dummy.position.set(x, (underRoof(x, z) || pondRadius(x,z)<1.04) ? -1 : terrain(x, z) - 0.014, z)
      dummy.rotation.set(-0.6 * r(), i * 2.4, 0, 'YXZ')
      dummy.scale.setScalar(0.19 + r() * 0.38)
      return [0x756726, 0x687127, 0x9c762b][i % 3]
    }
  )
  for (const [x, z, len] of logs) {
    const left = terrain(x - len / 2, z),
      right = terrain(x + len / 2, z)
    const log = new T.Mesh(
      new T.CylinderGeometry(0.164, 0.207, len, 18),
      new T.MeshStandardMaterial({ map: textures[6], color: 0x795b43 })
    )
    log.position.set(x, 0.12 + (left + right) / 2, z)
    log.rotation.z = -PI / 2 + Math.atan2(right - left, len)
    log.castShadow = log.receiveShadow = true
    border.add(log)
  }
  const ball = new T.SphereGeometry(1, 12, 8)
  batch(
    border,
    ball,
    new T.MeshStandardMaterial({ map: textures[0] }),
    420,
    (i) => {
      const [cx, cz] = woodland[i % woodland.length],
        a = r() * 6.28,
        d = 0.2 + r() * 0.8
      x = cx + cos(a) * d
      z = cz + sin(a) * d
      dummy.position.set(x, terrain(x, z), z)
      dummy.scale.set(0.12 + r() * 0.31, 0.07 + r() * 0.12, 0.16 + r() * 0.24)
      dummy.rotation.y = a
      return i % 4 ? 0x68712a : 0x847159
    }
  )
  const fungi = Array.from({ length: 38 }, (_, i) => {
    const [x, z] = woodland[i % 12]
    return [x + 0.7 + r() * 0.5, z + r() * 0.55, 0.6 + r() * 0.9]
  })
  for (const cap of [false, true])
    batch(border, ball, new T.MeshStandardMaterial(), fungi.length, (i) => {
      const [x, z, s] = fungi[i]
      dummy.position.set(x, (pondRadius(x,z)<1.04 ? -1 : terrain(x,z)) + (cap ? 0.106 : 0.04) * s, z)
      dummy.scale
        .set(...(cap ? [0.071, 0.043, 0.068] : [0.022, 0.068, 0.024]))
        .multiplyScalar(s)
      dummy.rotation.x = 0.18 * sin(i)
      return cap ? 0x934119 : 0xf0cd91
    })
  const shoe = ironShoe(textures)
  border.add(shoe)
  const glint = new T.Mesh(ball, new T.MeshBasicMaterial({ color: 0xfff6b0 }))
  glint.position.set(0.074, 0.019, -0.017)
  shoe.add(glint)
  const pile = goals[4]
  const seeds = Array.from({ length: 138 }, () => {
    const a = 6.28 * r(),
      d = 0.4 * r(),
      len = 0.46 + r() * 0.55
    return [cos(a), sin(a), d, len, 0.09 + r() * 0.095, r() * 6]
  })
  const heap = batch(border, plane, leaves, seeds.length, ochre)
  heap.boundingSphere = new T.Sphere(pile, 2.4)
  let last = -1
  function scatter(t) {
    if (t === last) return
    last = t
    seeds.forEach(([u, v, d, len, size, a], i) => {
      const dist = d + len * (1 - (1 - t) ** 2)
      const x = pile.x + dist * u,
        z = pile.z + dist * v
      dummy.position.set(
        x,
        terrain(x, z) +
          0.033 +
          (0.4 - d) * 0.27 * (1 - t) +
          t * (1 - t) * len * 2.5,
        z
      )
      dummy.scale.setScalar(size)
      dummy.rotation.set(
        0.38 * sin(a) + t * PI * 2,
        a + 5 * t,
        0.2 * cos(a),
        'YXZ'
      )
      dummy.updateMatrix()
      heap.setMatrixAt(i, dummy.matrix)
    })
    heap.instanceMatrix.needsUpdate = true
  }
  scene.add(root)
  return (p, n, light, t, dig) => {
    root.visible = p.x > 19
    if (!root.visible) return
    for (const { mesh, stage } of sets) {
      mesh.visible = n >= (stage === 2 ? 1 : stage) && n <= 6
      mesh.material.emissive.setHex(light && stage === n ? 0xffba39 : 0)
      mesh.material.emissiveIntensity = 0.75 + 0.2 * sin(t * 4)
    }
    border.visible = p.x > 37
    if (!border.visible) return
    scatter(n < 5 ? 0 : Math.min(1, dig / 0.76))
    shoe.visible = n === 4 || n === 5 || (n === 6 && p.distanceTo(pile) < 8)
    glint.scale.setScalar(0.003 + 0.016 * Math.max(0, cos(t * 3)) ** 6)
  }
}
