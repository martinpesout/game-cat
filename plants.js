import { verge } from './hedgehog.js'
import { coop } from './coop.js'
import { tree, limbs, radial, radius } from './walnut.js'
import { hideawayClearance } from './country.js?hideaways'
import { villageGrove } from './grove.js?lane'
import * as T from 'three'
import { boxes, trees, random } from './world.js'

const { PI, sin, cos } = Math,
  tau = PI * 2
const up = new T.Vector3(0, 1, 0)
const vec = (x, y, z) => new T.Vector3(x, y, z)

// Bend each spray across its width and curl the tips away from the midrib.
function folded(spray) {
  const g = new T.PlaneGeometry(1, 1, spray ? 4 : 2, 3)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i) + 0.5
    p.setXYZ(
      i,
      x,
      y,
      (spray ? 0.75 : 0.52) * x * x + y * y * (spray ? 0.24 : 0.36),
    )
  }
  g.computeVertexNormals()
  return g
}
// Taper and fluting keep the bark irregular without pulling branch ends apart.
function woodGeometry(trunk) {
  const g = new T.CylinderGeometry(
    trunk ? 0.76 : 0.68,
    1,
    1,
    trunk ? 25 : 10,
    trunk ? 9 : 4,
    true,
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      t = p.getY(i) + 0.5,
      a = Math.atan2(z, x)
    const flute =
      1 +
      0.054 * cos(a * 7 + t) +
      0.031 * sin(11 * a - 3 * t) +
      (trunk ? 0.32 : 0) * (1 - t) ** 5
    const bow = sin(PI * t) * (trunk ? 0.14 : 0.43)
    p.setXYZ(i, x * flute + bow, p.getY(i), z * flute + bow * cos(t * 5))
  }
  g.computeVertexNormals()
  return g
}
function grassGeometry(count) {
  const r = random(101),
    p = [],
    idx = [],
    colors = []
  for (let i = 0; i < count; i++) {
    const angle = tau * r(),
      radius = 0.74 * Math.sqrt(r()),
      h = 0.58 + r() * 0.62 - radius * 0.44
    const bend = 0.18 + r() * 0.52,
      w = 0.017 + 0.031 * r()
    const x = radius * cos(angle),
      z = radius * sin(angle),
      k = p.length / 3
    const color = new T.Color(r() < 0.14 ? 0xe1b554 : 0x839641).multiplyScalar(
      0.64 + 0.55 * r(),
    )
    for (let j = 0; j <= 3; j++) {
      const t = j / 3
      for (const s of [-1, 1]) {
        const width = s * w * (1 - t * t)
        p.push(
          x + cos(angle) * bend * t * t + sin(angle + t) * width,
          h * t,
          z + sin(angle) * bend * t * t - cos(angle + t) * width,
        )
        colors.push(
          ...color
            .clone()
            .multiplyScalar(0.15 + 1.18 * t)
            .toArray(),
        )
      }
      const a = k + j * 2
      if (j < 3) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function plantGarden(scene, surface, view) {
  const orchardRandom = random(874)
  let r = orchardRandom
  const wind = { value: 0 }
  const bark = surface(0xb49978, 6)
  bark.bumpMap = bark.map
  bark.bumpScale = 0.057
  const grass = surface(0xffffff, null, 1, true)
  grass.vertexColors = true
  const twig = folded(true),
    leaf = folded(false)
  // Four triangles per folded spray keep the outer canopy lightweight.
  const spray = new T.PlaneGeometry(1, 1, 2, 1)
  const positions = spray.attributes.position
  for (const i of [1, 4]) positions.setZ(i, -0.22)
  spray.computeVertexNormals()
  const types = {
    bough: [new T.CylinderGeometry(0.65, 1, 1, 6, 1, true), bark],
    ochre: [spray, surface(0xffedb3, 7, 1, true)],
    russet: [spray, surface(0xffdda5, 8, 1, true)],
    wood: [woodGeometry(false), bark],
    stem: [new T.CylinderGeometry(0.54, 1, 1, 6, 1, true), bark],
    trunk: [woodGeometry(true), bark],
    gold: [twig, surface(0xffedb3, 7, 1, true)],
    red: [twig, surface(0xffdda5, 8, 1, true)],
    green: [leaf, surface(0xc9c97d, 9, 1, true)],
    bronze: [leaf, surface(0xe4c373, 10, 1, true)],
    grass: [grassGeometry(15), grass],
  }
  for (const [key, [geo, m]] of Object.entries(types)) {
    if (m === bark) continue
    const base = m.onBeforeCompile,
      cache = m.customProgramCacheKey()
    const blade = key === 'grass'
    const amplitude = blade
      ? 0.024
      : geo === twig || geo === spray
      ? 0.049
      : 0.013
    m.customProgramCacheKey = () => cache + '/wind/' + amplitude
    m.onBeforeCompile = (s) => {
      base(s)
      s.uniforms.plantTime = wind
      s.vertexShader =
        'uniform float plantTime;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
 float gust=sin(worldP.x*1.6+worldP.z*.78+plantTime*1.9)+.32*sin(worldP.z*3.1+plantTime*3.6);
 vec3 drift=vec3(1.,-.12,.33)*gust*${amplitude}*position.y*position.y;
 worldP+=drift;
 vec4 mvPosition=viewMatrix*vec4(worldP,1.);
 gl_Position=projectionMatrix*mvPosition;`,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 float sunward=max(0.,dot(normalize(worldP-cameraPosition),normalize(vec3(.48,.38,-1.))));
 outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.4)*(.16+.96*pow(sunward,5.));
 #include <opaque_fragment>`,
      )
    }
  }
  const distantGrass = grassGeometry(4)
  const groups = new Map(),
    obj = new T.Object3D()
  const outer = new Set(['bough', 'ochre', 'russet'])
  let walnutCrown = false
  function put(key, p, w, h, d, yaw, pitch, roll, tint = 1) {
    obj.position.copy(p)
    // Keep the original seeded crown and RNG sequence above the climbable forks.
    if (walnutCrown) {
      if (p.y < 1.6) return
      obj.position.y += tree.y + 3.18
    }
    obj.rotation.set(pitch, yaw, roll, 'YXZ')
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    const tile = outer.has(key) ? 18 : key === 'grass' ? 5 : 10
    const id = [key, Math.floor(p.x / tile), Math.floor(p.z / tile)].join()
    if (!groups.has(id)) groups.set(id, { key, items: [] })
    groups.get(id).items.push([obj.matrix.clone(), tint])
  }
  function flush() {
    for (const { key, items } of groups.values()) {
      const [geometry, material] = types[key]
      const mesh = new T.InstancedMesh(geometry, material, items.length)
      items.forEach(([matrix, v], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, new T.Color(v, v, v))
      })
      mesh.castShadow = key !== 'grass'
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      mesh.boundingSphere.radius += 0.13
      if (key === 'grass') {
        // Keep the near field dense, sharing the same instance transforms at distance.
        const lod = new T.LOD()
        const far = new T.InstancedMesh(distantGrass, material, items.length)
        far.instanceMatrix = mesh.instanceMatrix
        far.instanceColor = mesh.instanceColor
        far.receiveShadow = true
        lod.position.copy(mesh.boundingSphere.center)
        mesh.position.copy(lod.position).negate()
        far.position.copy(mesh.position)
        lod.addLevel(mesh, 0)
        lod.addLevel(far, 8, 0.12)
        view?.track(lod, mesh, 0.2)
        scene.add(lod)
      } else {
        view?.track(mesh, mesh, 0.2)
        scene.add(mesh)
      }
    }
    groups.clear()
  }
  function limb(a, b, radius, kind) {
    const axis = b.clone().sub(a)
    const rotation = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(up, axis.clone().normalize()),
      'YXZ',
    )
    put(
      kind ?? (radius > 0.13 ? 'trunk' : radius < 0.028 ? 'stem' : 'wood'),
      a.clone().lerp(b, 0.5),
      radius,
      axis.length() + radius * 0.6,
      radius,
      rotation.y,
      rotation.x,
      rotation.z,
      0.74 + r() * 0.26,
    )
  }
  function offset(p, a, width, height) {
    const end = p.clone().add(vec(sin(a) * width, height, cos(a) * width))
    // Train the orchard boughs away from the open hay door and ladder.
    if (end.y > 1.4 && end.x < -6.4 && Math.abs(end.z + 4) < 1.7)
      end.z = -4 + (p.z < -4 ? -1 : 1) * (1.7 + 0.25 * Math.abs(end.z + 4))
    if (end.x < -8.7 && Math.abs(end.z + 4) < 3.8)
      end.x = -8.7 + 0.15 * (end.x + 8.7)
    return end
  }
  // Keep the trunk and scaffold limbs in one continuous sweep per axis.
  // Batch by tree so an unseen crown can be culled with its trunk.
  const vertices = [], uv = [], indices = [], shades = []
  const woodBark = surface(0xb49978, 6)
  woodBark.bumpMap = woodBark.map
  woodBark.bumpScale = 0.057
  woodBark.vertexColors = true
  function flushWood() {
    const shell = new T.BufferGeometry()
    shell.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    shell.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
    shell.setIndex(indices)
    shell.computeVertexNormals()
    const mesh = new T.Mesh(shell, woodBark)
    mesh.castShadow = mesh.receiveShadow = true
    view?.track(mesh, shell)
    scene.add(mesh)
    vertices.length = uv.length = indices.length = shades.length = 0
  }
  function sweep(points, width, steps, rings) {
    if (walnutCrown) {
      for (const p of points) p.y += tree.y + 3.18
    }
    const curve = new T.CatmullRomCurve3(points)
    wood(u => curve.getPoint(u), width, steps, rings)
  }
  for (const [x, z, h] of [...trees, [tree.x, tree.z, 6.1]]) {
    walnutCrown = x === tree.x && z === tree.z
    if (walnutCrown) r = random(2245)
    const base = vec(x, 0, z),
      lean = r() * tau
    const fork = offset(base, lean, 0.1, 1.12 + r() * 0.43)
    r() // Preserve the seeded foliage sequence when replacing instanced wood.
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4
      limb(
        offset(base, a, 0.11, 0.21),
        offset(base, a, 0.45 + r() * 0.42, -0.071),
        0.11 + r() * 0.058,
      )
    }
    const autumn = r() * 0.84
    const crotch = offset(fork, lean + 1, 0.18 + 0.12 * r(), 0.65 + 0.31 * r())
    const leader = offset(crotch, lean - 1, 0.28 + r() * 0.26, 0.84)
    r()
    r()
    const crownBase = base.clone()
    crownBase.y -= 0.1
    const tip = leader.clone().add(leader.clone().sub(crotch).multiplyScalar(0.58))
    sweep(
      [crownBase, fork.clone(), crotch.clone(), leader.clone(), tip],
      u => 0.246 - 0.188 * u + 0.094 * (1 - u) ** 9 +
        0.023 * Math.exp(-(((u - 0.29) / 0.12) ** 2)) - 0.055 * u ** 12,
      32, 24,
    )
    for (let i = 0; i < 10; i++) {
      const a = lean + i * 2.4 + r() * 0.51,
        spread = i < 7 ? 1 : 0.48
      const origin =
        i < 5
          ? fork.clone().lerp(crotch, i / 5)
          : crotch.clone().lerp(leader, (i - 5) / 5)
      const elbow = offset(
        origin,
        a,
        (0.63 + r() * 0.52) * spread,
        0.19 + r() * 0.72,
      )
      const upper = offset(
        elbow,
        a + r() - 0.5,
        (0.63 + r() * 0.55) * spread,
        (((h - elbow.y) * (0.24 + r() * 0.3)) / spread) * 0.72,
      )
      const bend = offset(
        origin.clone().lerp(elbow, 0.48),
        a + 1.57,
        0.11,
        0.063,
      )
      r()
      r()
      r()
      // The lower edge of the collar curves up out of the parent wood.
      const socket = origin.clone()
      socket.y -= 0.13
      const thickness = 1 - i * 0.032
      sweep(
        [socket, bend, elbow.clone(), upper.clone()],
        u => thickness * (0.108 - 0.058 * u + 0.054 * Math.exp(-8 * u) -
          0.048 * u ** 18),
        18, 12,
      )
      for (let j = 0; j < 6; j++) {
        const az = a + 2.4 * j
        const start = elbow.clone().lerp(upper, 0.35 + 0.65 * r())
        const branch = offset(start, az, 0.35 + 0.77 * r(), 0.35 + r() * 0.84)
        limb(start, branch, 0.041)
        for (let k = 0; k < 4; k++) {
          const angle = az + k * 2.4
          const tip = offset(
            branch,
            angle,
            0.24 + 0.46 * r(),
            r() * 0.62 - 0.16,
          )
          limb(branch, tip, 0.016)
          for (let l = 0; l < 3; l++) {
            const size = 0.68 + 0.69 * r()
            put(
              r() < autumn ? 'red' : 'gold',
              tip,
              size,
              size * 0.89,
              size,
              angle + l * 2.18,
              0.39 + r() * 1.57,
              (r() - 0.5) * 0.8,
              0.61 + 0.43 * r(),
            )
          }
        }
      }
    }
    if (!walnutCrown) flushWood()
  }
  walnutCrown = false
  r = orchardRandom
  function wood(path, width, steps, rings, trunk = false) {
    const from = vertices.length / 3
    let across = vec(1, 0, 0)
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        p = path(u)
      const axis = path(Math.min(1, u + 0.001))
        .sub(path(Math.max(0, u - 0.001)))
        .normalize()
      const other = axis.clone().cross(across).normalize()
      across = other.clone().cross(axis)
      for (let j = 0; j <= rings; j++) {
        const a = (tau * j) / rings
        let size =
          width(u) *
          (1 + 0.026 * sin(9 * a + u * 5) + 0.013 * sin(17 * a - 6 * u))
        let shade = 1
        if (trunk) {
          const h = p.y - tree.y
          // Raise the bark lip around a recessed, asymmetric knot in the actual trunk.
          const da = a + PI / 2 - 0.64
          const x = sin(da) * radius(h),
            y = h - 4.38
          if (cos(da) > 0 && Math.abs(y) < 0.39) {
            const r = Math.hypot(
              (x + 0.017 * sin(17 * y) + 0.03 * y) / 0.127,
              y / 0.209,
            )
            const rim = Math.exp(-((r - 1.09) ** 2) / 0.031)
            const depth = 1 - T.MathUtils.smoothstep(r, 0.55, 1)
            size += 0.034 * rim - 0.181 * depth
            shade = 1 - 0.995 * depth + rim * 0.38
          }
          // Root buttresses grow from the same continuous bark surface.
          const flare = Math.max(0, 1 - h / 0.86)
          const ridge =
            (0.5 + 0.5 * cos(8 * a + 0.75 * sin(3 * a) + 0.63 * h)) ** 4
          size += Math.min(0.83, (0.095 + 0.49 * ridge) * flare ** 3)
          shade *= 0.64 + 0.36 * T.MathUtils.smoothstep(h, -0.05, 0.34)
        }
        shades.push(shade, shade, shade)
        const v = p
          .clone()
          .addScaledVector(across, size * cos(a))
          .addScaledVector(other, size * sin(a))
        vertices.push(v.x, v.y, v.z)
        uv.push(
          (j / rings) * (rings > 32 ? 2 : 1),
          trunk ? u * 6 : (u * steps) / 13,
        )
        const k = from + i * (rings + 1) + j,
          l = k + rings + 1
        if (i < steps && j < rings) indices.push(k, k + 1, l, l, k + 1, l + 1)
      }
    }
  }
  wood(
    (u) => radial(0, 0, u * 6.35 - 0.35),
    (u) => radius(u * 6.35 - 0.35) * (1 - T.MathUtils.smoothstep(u, 0.75, 0.937)) + 0.001,
    200,
    96,
    true,
  )
  const seed = random(193)
  for (const b of limbs) {
    const path = (u) => {
      const p = b.point(u * b.length)
      p.y -= b.width(u * b.length) + 0.11 * Math.exp(-12 * u)
      return p
    }
    wood(path, (u) => b.width(u * b.length) + 0.086 * Math.exp(-8 * u) - 0.098 * u ** 36, 32, 30)
    for (let j = 0; j < 7; j++) {
      const a = b.a + (j % 2 ? 1 : -1) * (0.5 + seed())
      const base = path(j === 0 ? 1 : 0.54 + 0.46 * seed())
      const end = offset(base, a, 0.8 + seed() * 0.5, 0.34 + seed() * 0.77)
      wood(
        (u) =>
          base
            .clone()
            .lerp(end, u)
            .add(vec(0, -0.11 * sin(PI * u), 0)),
        (u) => 0.016 + (j === 0 ? 0.092 : 0.046) * (1 - u),
        12,
        12,
      )
      for (let k = 0; k < 6; k++) {
        const along = 0.66 + seed() * 0.34
        const stem = base.clone().lerp(end, along)
        stem.y -= 0.11 * sin(PI * along)
        const tip = offset(
          stem,
          a + seed() * 3 - 1.5,
          0.34 + seed() * 0.33,
          seed() * 0.49,
        )
        const axis = tip.clone().sub(stem)
        const rot = new T.Euler().setFromQuaternion(
          new T.Quaternion().setFromUnitVectors(up, axis.clone().normalize()),
          'YXZ',
        )
        put(
          'stem',
          stem.clone().lerp(tip, 0.5),
          0.012,
          axis.length() + 0.025,
          0.012,
          rot.y,
          rot.x,
          rot.z,
        )
        for (let l = 0; l < 3; l++)
          put(
            seed() < 0.24 ? 'red' : 'gold',
            tip,
            0.72,
            0.56,
            0.63,
            a + l * 2.1,
            seed() * 1.7,
            seed() - 0.5,
            0.72 + seed() * 0.27,
          )
      }
    }
  }
  flushWood()
  for (const { mat, x, z } of boxes) {
    if (mat !== 'hedge') continue
    const height = 0.84 + 0.27 * r()
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      const base = vec(x + 0.38 * (r() - 0.5), 0, z + 0.18 * (r() - 0.5))
      const joint = offset(base, a, 0.12 + r() * 0.16, 0.18 + r() * 0.23)
      const end = offset(
        joint,
        a,
        0.1 + r() * 0.22,
        height * (0.45 + r() * 0.53) - joint.y,
      )
      limb(base, joint, 0.021)
      limb(joint, end, 0.012)
      for (let k = 0; k < 7; k++) {
        const p = joint.clone().lerp(end, k / 6)
        const angle = a + k * 2.4
        const tip = offset(p, angle, 0.12 + 0.17 * r(), 0.03 + 0.16 * r())
        limb(p, tip, 0.005)
        for (let j = 0; j < 5; j++) {
          const size = 0.117 + 0.1 * r()
          put(
            r() < 0.12 ? 'bronze' : 'green',
            p.clone().lerp(tip, 0.28 + j * 0.18),
            0.76 * size,
            size,
            size,
            angle + j * 2.4,
            0.58 + r() * 1.53,
            r() - 0.5,
            0.36 + tip.y * 0.52 + r() * 0.29,
          )
        }
      }
    }
  }
  villageGrove((a, b, radius) => limb(a, b, radius, 'bough'), put)
  flush()
  return {
    update(t) {
      wind.value = t
    },
    meadow(items) {
      for (const [x, z, height, a, t, y = 0] of items) {
        // Allow for blade spread, bend and the strongest wind gust.
        if (Math.abs(x - coop.x) < 0.8 && Math.abs(z - coop.z) < 0.62) continue
        const size = Math.min(height, .024 + Math.max(0, verge(x,z))*.47, (hideawayClearance(x, z) - 0.05) / 1.5)
        if (size < 0.02) continue
        put(
          'grass',
          vec(x, y - 0.004, z),
          size,
          size,
          size,
          a,
          0,
          0,
          0.54 + t * 0.67,
        )
      }
      flush()
    },
  }
}
