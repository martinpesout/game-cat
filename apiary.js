import * as T from 'three'
import { pondRadius, stations } from './pond-layout.js'
import {barn, underRoof} from './hay-shelter.js'
import { random } from './world.js'
import { hives, spruce, lane, terrain, woodland } from './country.js?pond2'

const { PI, sin, cos, hypot } = Math

// A hanging spray with a woody centre, side shoots and individual needles.
function needles(r) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  function line(x, y, u, v, width, color) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  line(256, 512, 256, 22, 6, '#604633')
  for (let i = 0; i < 36; i++) {
    const side = i % 2 ? 1 : -1
    const base = 502 - i * 12
    const reach = side * (25 + base * 0.38) * (0.6 + 0.4 * r())
    const rise = Math.min(base - 22, 100 + r() * 90)
    line(256, base, 256 + reach, base - rise, 4, '#334221')
    for (let j = 0; j < 90; j++) {
      const t = r(),
        a = Math.atan2(-rise, reach) + (r() - 0.5) * 2.65
      const x = 256 + t * reach,
        y = base - t * rise
      line(
        x,
        y,
        x + 24 * cos(a),
        y + 24 * sin(a),
        2 + r() * 2,
        ['#253921', '#394f2e', '#51633b', '#758449'][Math.floor(r() * 4)]
      )
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({
    map,
    alphaTest: 0.32,
    side: T.DoubleSide,
  })
}

export function apiary(scene, add, mats, shapes, textures, plants) {
  const r = random(8272)
  function finish(key, color, map) {
    mats[key] = new T.MeshStandardMaterial({
      color,
      map,
      bumpMap: map,
      bumpScale: 0.012,
      roughness: 0.88,
    })
  }
  finish('zinc', 0x909290, textures[2])
  const entrances = []
  hives.forEach(([x, z], i) => {
    const y = terrain(x, z)
    const paint = 'hive' + i
    finish(paint, [0x97b6be, 0xeab967, 0x93aa81, 0xd78e68][i], textures[16])
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = x + a * 0.226,
          v = z + b * 0.22
        const foot = terrain(u, v) - 0.065
        add('post', u, (foot + y + 0.33) / 2, v, 0.075, y + 0.33 - foot, 0.075)
      }
    add('rail', x, y + 0.32, z, 0.62, 0.08, 0.64)
    add('iron', x, y + 0.383, z, 0.54, 0.046, 0.54)
    add('rail', x, y + 0.35, z + 0.35, 0.48, 0.032, 0.24, 0, 0.07)
    entrances.push([x, y + 0.386, z + 0.282])
    for (let j = 0; j < 3; j++) {
      const h = y + 0.518 + j * 0.229
      add(paint, x, h, z, 0.56, 0.224, 0.56, 0, 0, 0, 0.84 + 0.15 * r())
      for (const s of [-1, 1]) {
        add('rail', x + s * 0.294, h + 0.038, z, 0.04, 0.045, 0.24)
        for (const a of [-1, 1])
          add(
            'nail',
            x + s * 0.246,
            h + a * 0.071,
            z + 0.282,
            0.012,
            0.012,
            0.008
          )
      }
    }
    add('rail', x, y + 1.116, z, 0.656, 0.062, 0.676)
    add('zinc', x, y + 1.157, z, 0.694, 0.033, 0.718)
    for (const s of [-1, 1]) {
      add('zinc', x + s * 0.343, y + 1.126, z, 0.01, 0.04, 0.718)
      add('zinc', x, y + 1.126, z + s * 0.354, 0.68, 0.04, 0.01)
    }
  })
  const clearPondPath = (x,z) => pondRadius(x,z)>1.026 &&
    !stations.some(({approach,fly}) => Math.hypot(x-approach.x,z-approach.z)<.62 || Math.hypot(x-fly.x,z-fly.z)<.30)
  const grass = []
  for (let i = 0; i < 12400; i++) {
    const x = 38.6 + r() * 21,
      z = -14 + r() * 30
    const gap = Math.abs(z - lane(x))
    if (gap < 0.88 || hypot(x - spruce.x, z - spruce.z) < 1.9) continue
    const size =
      (0.11 + 0.17 * r() + 0.05 * sin(x * 3 + z)) * Math.min(1, gap - 0.48)
    const tuft = [x, z, size, 6 * r(), r(), terrain(x, z)]
    if (!underRoof(x, z) && clearPondPath(x,z)) grass.push(tuft)
  }
  plants.meadow(grass)

  finish('firBark', 0x958071, textures[6])
  shapes.firBark = new T.CylinderGeometry(0.035, 0.34, 1, 24, 12)
  shapes.twig = new T.CylinderGeometry(0.28, 1, 1, 8)
  mats.twig = mats.firBark
  mats.needles = needles(r)
  shapes.needles = new T.PlaneGeometry(1, 1, 2, 3).translate(0, 0.5, 0)
  const p = shapes.needles.attributes.position
  for (let i = 0; i < p.count; i++)
    p.setZ(i, 0.44 * p.getX(i) ** 2 - 0.22 * p.getY(i) ** 2)
  shapes.needles.computeVertexNormals()
  function tree(x, z, scale) {
    const y = terrain(x, z)
    add('firBark', x, y + 5.9 * scale, z, scale, 12.4 * scale, scale)
    for (let tier = 0; tier < 19; tier++) {
      const h = 1.48 + tier * 0.55
      for (let j = 0; j < 8; j++) {
        const a = tier * 2.35 + (j * PI) / 4 + r() * 0.32
        let reach = (3.1 - tier * 0.148) * (0.72 + 0.32 * r())
        const slope = 0.19 - tier * 0.026 + r() * 0.11
        // Keep a needle spray's width clear of the eaves and the entrance.
        if (x > 54 && y + (h - reach * slope) * scale < barn.y + 3.35) {
          for (let d = 0.1; d <= reach; d += 0.1) {
            if (Math.abs(x + d * scale * sin(a) - barn.x) < 2.45 &&
                Math.abs(z + d * scale * cos(a) - barn.z) < 2.09) {
              reach = d - 0.1
              break
            }
          }
          if (reach < .15) continue
        }
        const dx = reach * sin(a),
          dz = reach * cos(a),
          dy = -reach * slope
        const radius = (0.06 - tier * 0.0027) * scale
        add(
          'twig',
          x + (dx * scale) / 2,
          y + (h + dy / 2) * scale,
          z + (dz * scale) / 2,
          radius,
          hypot(dx, dy, dz) * scale,
          radius,
          a,
          PI / 2 + Math.atan(slope)
        )
        for (let k = 0; k < reach * (x < 54 ? 12 : 5); k++) {
          const t = 0.1 + 0.9 * r(),
            side = k % 2 ? 1 : -1
          const size =
            scale * Math.min(1, reach) * (0.58 + 0.58 * r()) * (1 - 0.38 * t)
          add(
            'needles',
            x + dx * t * scale,
            y + (h + dy * t) * scale,
            z + dz * t * scale,
            size * 0.85,
            size,
            size,
            a + side * (0.4 + r()),
            PI / 2 + slope + 0.95 * r(),
            r() - 0.5,
            0.72 + 0.5 * r()
          )
        }
      }
    }
  }
  tree(spruce.x, spruce.z, 1)
  for (const [x,z,s] of woodland) tree(x,z,s)
  for(const z of [-13,14]) for(let i=0;i<6;i++)tree(55+i*4,z+r()*2,.75+r()*.5)
  const verge=[]
  for(let i=0;i<7100;i++){
    const x=59.6+r()*16,z=r()*27-12,gap=Math.abs(z-lane(x))
    if(gap>1 && clearPondPath(x,z))verge.push([x,z,(.07+r()*.21)*Math.min(1,gap-.6),r()*6,r(),terrain(x,z)])
  }
  plants.meadow(verge)
  // Follow the slope with a continuous, uneven mat, sinking the edges into the soil.
  const { x, z } = spruce
  const mat = new T.PlaneGeometry(4, 4, 112, 112).rotateX(-PI / 2)
  const points = mat.attributes.position,
    shades = [],
    tufts = []
  for (let i = 0; i < points.count; i++) {
    const u = x + points.getX(i),
      v = z + points.getZ(i)
    const fold =
      sin(u * 9 + cos(v * 12)) * cos(v * 8) +
      0.5 * sin(29 * u + v) * sin(v * 25)
    const edge = Math.max(
      0,
      hypot(u - x, v - z) - 1.44 + 0.13 * sin(u * 6 + v * 4)
    )
    const depth = 0.035 + 0.018 * fold + 0.012 * r() - edge * 0.17
    const y = terrain(u, v) + depth
    points.setXYZ(i, u, y, v)
    const tone = 0.65 + 0.23 * fold + 0.44 * r()
    shades.push(0.42 * tone, 0.53 * tone, 0.14 * tone)
    if (depth > 0.01 && r() < 0.23)
      tufts.push([u, v, 0.023 + r() * 0.042, r() * 6, 0.22, y - 0.011])
  }
  mat.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  mat.computeVertexNormals()
  const moss = new T.Mesh(
    mat,
    new T.MeshStandardMaterial({
      map: textures[0],
      vertexColors: true,
      bumpMap: textures[0],
      bumpScale: 0.025,
    })
  )
  moss.receiveShadow = true
  scene.add(moss)
  plants.meadow(tufts)
  // Parasol cross section, from the gills under the rolled lip to the brown umbo.
  shapes.parasol = new T.LatheGeometry(
    [
      [0, 0.19],
      [0.04, 0.186],
      [0.099, 0.172],
      [0.103, 0.176],
      [0.098, 0.182],
      [0.036, 0.208],
      [0.015, 0.221],
      [0, 0.224],
    ].map((v) => new T.Vector2(...v)),
    48
  )
  shapes.stipe = new T.CylinderGeometry(0.007, 0.012, 0.2, 14).translate(
    0,
    0.1,
    0
  )
  shapes.ring = new T.TorusGeometry(0.012, 0.004, 6, 18)
    .rotateX(PI / 2)
    .translate(0, 0.136, 0)
  mats.ring = mats.stipe = new T.MeshStandardMaterial({ color: 0xe6d4ad })
  const cap = shapes.parasol.attributes.position,
    colors = []
  for (let i = 0; i < cap.count; i++) {
    const y = cap.getY(i)
    cap.setY(i, y + 0.002 * sin(83 * cap.getX(i) + 38 * cap.getZ(i)))
    colors.push(
      ...new T.Color(
        y > 0.22 ? 0x754727 : y > 0.18 ? 0xd4b68a : 0xffe6bc
      ).toArray()
    )
  }
  shapes.parasol.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const scales = document.createElement('canvas')
  scales.width = 1024
  scales.height = 128
  const ink = scales.getContext('2d')
  ink.fillStyle = '#fff'
  ink.fillRect(0, 0, 1024, 128)
  for (let i = 0; i < 470; i++) {
    ink.fillStyle = r() < 0.5 ? '#b88558' : '#94623f'
    ink.beginPath()
    ink.ellipse(
      1024 * r(),
      5 + 50 * r(),
      2 + r() * 7,
      1 + r() * 2,
      r() - 0.5,
      0,
      2 * PI
    )
    ink.fill()
  }
  const flakes = new T.CanvasTexture(scales)
  flakes.colorSpace = T.SRGBColorSpace
  mats.parasol = new T.MeshStandardMaterial({
    vertexColors: true,
    map: flakes,
    bumpMap: flakes,
    bumpScale: 0.006,
  })
  for (const [dx, dz, size] of [
    [-0.8, -1, 1.28],
    [-1.07, -0.82, 0.9],
    [-0.65, -1.29, 0.72],
    [1, 0.35, 1.1],
    [0.85, 0.56, 0.7],
  ]) {
    const tilt = 0.28 * r() - 0.14
    for (const key of ['parasol', 'stipe', 'ring'])
      add(
        key,
        x + dx,
        terrain(x + dx, z + dz) - 0.01,
        z + dz,
        size,
        size,
        size,
        0,
        tilt
      )
  }
  return swarm(scene, entrances, r)
}

function swarm(scene, entrances, r) {
  const bees = Array.from({ length: 36 }, (_, i) => ({
    home: entrances[i % entrances.length],
    phase: 6 * r(),
    speed: 0.56 + r() * 0.55,
    reach: 0.35 + r() * 2.5,
  }))
  const bodies = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 7),
    new T.MeshStandardMaterial(),
    bees.length * 5
  )
  const wings = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
    bees.length * 2
  )
  const pose = new T.Object3D(),
    part = new T.Object3D(),
    matrix = new T.Matrix4()
  for (const mesh of [bodies, wings]) {
    mesh.position.set(45, 1, -5)
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 6)
    scene.add(mesh)
  }
  for (let i = 0; i < bodies.count; i++)
    bodies.setColorAt(
      i,
      new T.Color(i % 5 === 1 || i % 5 === 3 ? 0xe99d31 : 0x372515)
    )
  return (t, player) => {
    bodies.visible = wings.visible = player.x > 32
    if (!bodies.visible) return
    bees.forEach(({ home: [x, y, z], phase, speed, reach }, i) => {
      const a = t * speed + phase,
        f = (1 - cos(a)) / 2
      pose.position.set(
        x - 45 + f * (sin(3 * a + phase) + 0.1 * sin(17 * a)),
        y - 1 + f * (0.65 + 0.37 * sin(5 * a) + 0.06 * cos(22 * a)),
        z + 5 + f * reach
      )
      pose.rotation.y = Math.atan2(
        3 * f * cos(3 * a + phase) + 0.5 * sin(a) * sin(3 * a + phase),
        0.5 * reach * sin(a)
      )
      pose.updateMatrix()
      for (let j = 0; j < 5; j++) {
        part.position.set(0, 0, (j - 2) * 0.0042)
        part.rotation.set(0, 0, 0)
        part.scale.setScalar(j === 0 || j === 4 ? 0.0037 : 0.005)
        part.updateMatrix()
        bodies.setMatrixAt(
          i * 5 + j,
          matrix.multiplyMatrices(pose.matrix, part.matrix)
        )
      }
      for (const s of [-1, 1]) {
        part.position.set(s * 0.006, 0.004, -0.003)
        part.rotation.set(0.32, -s * 0.85, s * 0.9 * sin(105 * t + phase))
        part.scale.set(0.004, 0.0005, 0.01)
        part.updateMatrix()
        wings.setMatrixAt(
          i * 2 + (s + 1) / 2,
          matrix.multiplyMatrices(pose.matrix, part.matrix)
        )
      }
    })
    bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true
  }
}
