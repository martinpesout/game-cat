import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from './world.js'
import { lofts, baleHeight } from './loft.js?hay'

// Short broken stems over a dense layer of pressed straw.
function strawMap(r) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  c.fillStyle = '#755121'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 22000; i++) {
    const x = r() * 590 - 39,
      y = r() * 580 - 34
    c.strokeStyle = [
      '#7b5425',
      '#d59944',
      '#a47230',
      '#5c3919',
      '#f0c46b',
      '#ffe096',
    ][Math.floor(r() * 6)]
    c.lineWidth = 0.5 + r() * 2.9
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + 4 + r() * 38, y + (r() - 0.5) * 43)
    c.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

export function attic(scene, add, mats, shapes) {
  const r = random(835)
  const straw = strawMap(r)
  mats.bale = new T.MeshStandardMaterial({
    map: straw,
    bumpMap: straw,
    bumpScale: 0.011,
    roughness: 1,
  })
  mats.cord = new T.MeshStandardMaterial({ color: 0x684d29 })
  mats.rung = mats.timber
  mats.shaft = mats.plank
  shapes.rung = new T.CylinderGeometry(0.5, 0.5, 1, 14)
  shapes.shaft = new RoundedBoxGeometry(1, 1, 1, 2, 0.09)
  shapes.bale = new RoundedBoxGeometry(1, 1, 1, 4, 0.09)
  // Warp all coincident vertices alike to keep the rounded edges closed.
  const v = shapes.bale.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    v.setXYZ(
      i,
      x + 0.009 * Math.sin(33 * y + 16 * z),
      y + 0.013 * Math.cos(21 * x + 18 * z),
      z + 0.009 * Math.sin(28 * x - 18 * y)
    )
  }
  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  const brush = shade.getContext('2d')
  brush.shadowColor = '#250f04'
  brush.shadowBlur = 12
  brush.fillRect(19, 21, 90, 86)
  mats.baleShade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shade),
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  })
  shapes.baleShade = new T.PlaneGeometry()
  const rooms = lofts.map((room) => buildRoom(scene, add, r, room))
  return (t) => rooms.forEach((update) => update(t))
}
const half = Math.PI / 2
function buildRoom(scene, add, r, room) {
  const { foot, lip, deck, bales, outside, x: cx, z: cz, height, rise } = room
  const ridge = height + rise
  const yaw = outside ? -half : 0
  const tilt = Math.atan2(Math.hypot(lip.x - foot.x, lip.z - foot.z), deck)
  const center = foot.clone().lerp(lip, 0.5)
  for (const s of [-1, 1]) {
    add(
      'shaft',
      center.x + s * 0.304 * Math.cos(yaw),
      center.y,
      center.z - s * 0.304 * Math.sin(yaw),
      0.077,
      lip.distanceTo(foot) + 0.065,
      0.093,
      yaw,
      tilt
    )
    if (outside) continue
    add('timber', foot.x, 2.85, lip.z + s * 0.75, 1, 0.17, 0.19)
    add('timber', foot.x + s * 0.47, 3.04, lip.z, 0.07, 0.23, 1.42)
  }
  for (let j = 1; j <= 12; j++) {
    const p = foot.clone().lerp(lip, j / 12)
    add(
      'rung',
      p.x,
      p.y,
      p.z,
      0.054,
      0.708,
      0.054,
      yaw,
      0,
      half,
      0.74 + 0.25 * r()
    )
    for (const s of [-1, 1])
      add(
        'nail',
        p.x + s * 0.304 * Math.cos(yaw) - 0.045 * Math.sin(yaw),
        p.y + 0.012,
        p.z - 0.045 * Math.cos(yaw) - s * 0.304 * Math.sin(yaw),
        0.016,
        0.016,
        0.009,
        yaw
      )
  }
  if (!outside) add('timber', foot.x, deck - 0.1, lip.z + 0.18, 1, 0.14, 0.18)
  // Old plank floor and a hatch lid propped against the gable.
  for (let j = 0; j < 40; j++) {
    const x = cx - 3.9 + j * 0.2,
      cut = !outside && j >= 2 && j < 7
    add(
      'plank',
      x,
      deck - 0.026,
      cut ? -19.95 : cz,
      0.198,
      cut ? 4.1 : 6,
      0.052,
      0,
      half,
      0,
      0.43 + 0.39 * r()
    )
    if (cut) add('plank', x, deck - 0.026, -16.565, 0.198, 1.13, 0.052, 0, half)
  }
  if (!outside) {
    for (let i = 0; i < 7; i++)
      add(
        'timber',
        -7.55,
        deck + 0.48,
        -17.8 + i * 0.197,
        0.055,
        0.96,
        0.194,
        0,
        0,
        0.125,
        0.64 + r() * 0.24
      )
    for (const z of [-17.72, -16.75])
      add('iron', -7.49, deck + 0.36, z, 0.034, 0.65, 0.054, 0, 0, 0.125)
  }
  // Roof lining and paired rafters, with short collar ties below the ridge.
  const slope = Math.atan2(rise, 3)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const dz = (i + 0.5) / 6
      add(
        'timber',
        cx,
        ridge - 0.13 - (dz * rise) / 3,
        cz + s * dz,
        0.214,
        7.98,
        0.061,
        0,
        half + s * slope,
        half,
        0.38 + 0.39 * r()
      )
    }
    for (let i = 0; i < 9; i++)
      add(
        'timber',
        cx - 3.75 + i * 0.94,
        height + rise / 2 - 0.22,
        cz + s * 1.5,
        0.146,
        Math.hypot(3, rise) + 0.04,
        0.17,
        0,
        half + s * slope,
        0,
        0.57
      )
    // Slatted gables frame a small real opening at either end.
    if (outside && s === 1) continue
    const x = cx + s * 3.94
    for (let i = -16; i <= 16; i++) {
      const dz = i * 0.18,
        top = ridge - (Math.abs(dz) * rise) / 3
      const plank = (lo, hi) =>
        add(
          'plank',
          x,
          (lo + hi) / 2,
          cz + dz,
          0.1,
          hi - lo,
          0.179,
          0,
          0,
          0,
          0.51 + 0.34 * r()
        )
      if (Math.abs(i) < 3) {
        plank(height - 0.03, 3.91)
        plank(4.78, top)
      } else plank(height - 0.03, top)
    }
    for (const side of [-1, 1]) {
      add('timber', x, 4.35, cz + side * 0.46, 0.23, 1.08, 0.085)
      add('timber', x, 4.345 + side * 0.44, cz, 0.3, 0.085, 1.1)
    }
    add('timber', x, 4.35, cz, 0.12, 0.87, 0.045)
  }
  for (let i = 0; i < 5; i++)
    add(
      'timber',
      cx - 3.75 + i * 1.88,
      ridge - 0.79,
      cz,
      0.12,
      2,
      0.135,
      0,
      half,
      0,
      0.56
    )
  add('timber', cx, ridge - 0.32, cz, 0.21, 8, 0.2, 0, 0, half, 0.43)
  const stems = [],
    colors = []
  function stem(x, y, z, dx, dy, dz) {
    stems.push(x, y, z, x + dx, y + dy, z + dz)
    const c = new T.Color()
      .setHSL(0.088 + r() * 0.055, 0.52 + r() * 0.28, 0.22 + r() * 0.41)
      .multiplyScalar(0.31)
    colors.push(c.r * 0.59, c.g * 0.59, c.b * 0.59, c.r, c.g, c.b)
  }
  for (const [x, z, w, d, row = 0] of bales) {
    const y = deck + baleHeight * (row + 0.5)
    if (!row)
      add('baleShade', x, deck + 0.002, z, w * 1.49, d * 1.64, 1, 0, -half)
    add('bale', x, y, z, w, baleHeight, d, 0, 0, 0, 0.77 + r() * 0.23)
    for (const s of [-1, 1]) {
      const along = w > d
      add(
        'cord',
        x + (along ? s * 0.32 : 0),
        y,
        z + (along ? 0 : s * 0.32),
        along ? 0.012 : w + 0.016,
        baleHeight + 0.018,
        along ? d + 0.016 : 0.012
      )
      for (let i = 0; i < 550; i++) {
        const a = r() - 0.5,
          b = r() - 0.5
        stem(
          x + a * w,
          y + b * baleHeight,
          z + s * d * 0.497,
          (r() - 0.5) * 0.17,
          (r() - 0.5) * 0.095,
          s * r() * 0.036
        )
        stem(
          x + s * w * 0.497,
          y + b * baleHeight,
          z + a * d,
          s * r() * 0.035,
          (r() - 0.5) * 0.09,
          (r() - 0.5) * 0.14
        )
        stem(
          x + a * w,
          y + 0.263,
          z + b * d,
          (r() - 0.5) * 0.17,
          r() * 0.029,
          (r() - 0.5) * 0.11
        )
        if (!row && r() < 0.46)
          stem(
            x + a * w * (1 + r() * 1.23),
            deck + 0.004,
            z + b * d * (1 + r() * 1.47),
            (r() - 0.5) * 0.22,
            r() * 0.013,
            (r() - 0.5) * 0.21
          )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(stems, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  scene.add(
    new T.LineSegments(geo, new T.LineBasicMaterial({ vertexColors: true }))
  )
  const sun = new T.PointLight(0xffcf85, 5.8, 5.5)
  sun.position.set(cx + 3.42, 4.21, cz)
  scene.add(sun)
  const motes = new T.BufferGeometry()
  const dust = []
  for (let i = 0; i < 430; i++)
    dust.push(
      cx + 3.5 - r() * 6.9,
      deck + 0.17 + r() * 1.39,
      cz + (r() - 0.5) * 2.28
    )
  motes.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const flecks = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffe6a5,
      size: 0.004,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  )
  scene.add(flecks)
  return (t) => {
    flecks.position.y = 0.077 * Math.sin(0.53 * t)
    flecks.position.z = 0.11 * Math.sin(0.32 * t)
  }
}
