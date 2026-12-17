import * as T from 'three'
import { bowl, cartons, puddles, poolRadius, terrain, rope } from './country.js'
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
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i)
      const fold = sin(x * 69 + 0.44 * (0.5 - y / 1.56))
      pos.setXYZ(i, x, y + 0.013 * fold, 0.047 * fold)
    }
    geo.computeVertexNormals()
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
  const ripple = new T.Mesh(
    new T.TorusGeometry(1, 0.022, 6, 40),
    new T.MeshBasicMaterial({
      color: 0xfff9ea,
      transparent: true,
      depthWrite: false,
    })
  )
  ripple.rotation.x = Math.PI / 2
  ripple.position.set(bowl.x, 0.094, bowl.z - 0.022)
  ripple.visible = false
  scene.add(ripple)
  item(
    'milk',
    bowl.x,
    0.093,
    bowl.z,
    (age) => {
      ripple.visible = age < 0.24
      if (!ripple.visible) return
      ripple.scale.setScalar(0.016 + age * 0.39)
      ripple.material.opacity = 0.56 * (1 - age / 0.24)
    },
    0.78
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
export function puddleIndex(p) {
  return puddles.indexOf(waterAt(p))
}
function waterAt(p) {
  return puddles.find(
    (pool) =>
      Math.abs(p.x - pool.x) < pool.rx * 1.15 &&
      Math.abs(p.y - pool.y) < 0.06 &&
      poolRadius(pool, p.x, p.z) < 1
  )
}
export function inPuddle(p) {
  return !!waterAt(p)
}
function wetPaws(scene, r) {
  const prints = [],
    rings = []
  const bead = new T.SphereGeometry(1, 8, 6)
  // At grazing angles a drop reflects more of the bright sky.
  const clear = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 n, view;
      void main(){
        mat3 basis=mat3(instanceMatrix);
        vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        n=normalMatrix*basis*(normal/scale2);
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
        view=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 n, view;
      void main(){
        vec3 normal=normalize(n), eye=normalize(view);
        vec3 reflected=reflect(-eye,normal);
        float edge=pow(1.-clamp(dot(normal,eye),0.,1.),2.);
        float glint=pow(max(0.,dot(reflected,normalize(vec3(-.4,.75,.6)))),12.);
        vec3 tint=mix(vec3(.085,.108,.107),vec3(.88,.96,1.),smoothstep(-.4,.55,reflected.y));
        gl_FragColor=vec4(tint+vec3(2.,1.72,1.23)*glint,.14+.65*edge+.54*glint);
      }`,
  })
  // Each jet breaks into beads. Batch the entire spray into one draw call.
  const drops = Array.from({ length: 160 }, () => ({
    position: new T.Vector3(),
    velocity: new T.Vector3(),
    radius: 0,
  }))
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    clear,
    drops.length
  )
  spray.name = 'Puddle spray'
  spray.frustumCulled = false
  spray.visible = false
  spray.renderOrder = 2
  scene.add(spray)
  const pose = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3()
  function scatter(p, yaw, side, jump, level, motion) {
    const jets = jump ? 32 : 6,
      beads = jump ? 5 : 3
    let index = 0
    for (let i = 0; i < jets; i++) {
      const paw = jump ? (i % 2 ? 1 : -1) : side
      const angle =
        yaw + (i % 4 === 0 ? 2 * PI * r() : (r() - 0.5) * 1.82 - paw * 0.17)
      const reach = jump ? 1.05 + r() * 1.25 : 0.55 + r() * 0.65
      const lift = jump ? 2.15 + r() * 1.32 : 0.85 + r() * 1.1
      for (let j = 0; j < beads; j++) {
        while (index < drops.length && !jump && drops[index].radius) index++
        if (index === drops.length) return
        const drop = drops[index++]
        const scale = 1 - j * 0.105
        const a = angle + 0.14 * (r() - 0.5)
        drop.position.set(
          p.x + 0.072 * paw * cos(yaw) - 0.09 * sin(yaw),
          level,
          p.z - 0.072 * paw * sin(yaw) - 0.09 * cos(yaw)
        )
        drop.velocity.set(
          -sin(a) * reach * scale + motion.x * 0.64,
          lift * scale + 0.15 * r(),
          -cos(a) * reach * scale + motion.z * 0.64
        )
        drop.radius = (0.002 + 0.005 * r()) * (jump ? 1 : 0.78)
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(
      new T.RingGeometry(0.94, 1, 44),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
    )
    ring.rotation.x = -PI / 2
    ring.visible = false
    scene.add(ring)
    ring.userData.bank = new Float32Array(45)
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
    inside = false,
    airborne = false
  function walk(p, yaw, floor, motion = { x: 0, z: 0 }) {
    if (!floor) {
      airborne = true
      inside = false
      return false
    }
    const pool = waterAt(p),
      wet = !!pool,
      jump = airborne
    airborne = false
    if ((wet === inside || !wet) && last.distanceTo(p) < 0.224) return false
    last.copy(p)
    const s = step++ % 2 ? 1 : -1
    inside = wet
    if (wet) {
      remaining = 10
      const ring = rings[ripple++ % 3]
      ring.position.set(p.x, pool.y + pool.depth + 0.004, p.z)
      // Measure the shoreline once along each spoke of the new wave.
      const { bank } = ring.userData
      for (let i = 0; i < bank.length; i++) {
        const a = (i * PI) / 22,
          u = cos(a),
          v = sin(a)
        let radius = 0.36
        while (
          radius > 0 &&
          poolRadius(pool, p.x + u * radius, p.z - v * radius) > 1
        )
          radius -= 0.01
        bank[i] = Math.max(0, radius)
      }
      ring.userData.jump = jump
      ring.visible = true
      ring.scale.setScalar(0.024)
      scatter(p, yaw, s, jump, pool.y + pool.depth + 0.01, motion)
      return jump ? 'splash' : 'water'
    }
    if (remaining && Math.abs(p.y - terrain(p.x, p.z)) < 0.02) {
      const mark = prints[step % prints.length]
      mark.age = 0
      mark.strength = remaining-- * 0.057
      mark.paw.visible = true
      const x = p.x + cos(yaw) * s * 0.073,
        z = p.z - sin(yaw) * s * 0.073
      const normal = new T.Vector3(
        terrain(x - 0.05, z) - terrain(x + 0.05, z),
        0.1,
        terrain(x, z - 0.05) - terrain(x, z + 0.05)
      ).normalize()
      mark.paw.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), normal)
      mark.paw.rotateY(yaw)
      mark.paw.position.set(x, terrain(x, z) + (x > 9 ? 0.021 : 0.012), z)
    }
    return false
  }
  function update(dt) {
    spray.count = 0
    for (const drop of drops) {
      if (!drop.radius) continue
      const { position, velocity, radius } = drop
      position.addScaledVector(velocity, dt)
      position.y -= 4.905 * dt * dt
      velocity.y -= 9.81 * dt
      if (position.y <= terrain(position.x, position.z) + 0.014) {
        drop.radius = 0
        continue
      }
      pose.position.copy(position)
      pose.quaternion.setFromUnitVectors(up, axis.copy(velocity).normalize())
      pose.scale.set(radius, radius * (1 + velocity.lengthSq() * 0.1), radius)
      pose.updateMatrix()
      spray.setMatrixAt(spray.count++, pose.matrix)
    }
    spray.visible = spray.count > 0
    if (spray.visible) spray.instanceMatrix.needsUpdate = true
    for (const ring of rings)
      if (ring.visible) {
        const { bank, jump } = ring.userData
        ring.scale.addScalar(dt * (jump ? 0.58 : 0.37))
        ring.material.opacity = Math.max(0, 0.35 - ring.scale.x)
        ring.visible = ring.material.opacity > 0
        // Clip the expanding wave to the irregular bank.
        const vertices = ring.geometry.attributes.position
        for (let i = 0; i < bank.length; i++) {
          const a = (i * PI) / 22
          const radius = Math.min(1, bank[i] / ring.scale.x)
          const u = cos(a) * radius,
            v = sin(a) * radius
          vertices.setXY(i, u * 0.94, v * 0.94)
          vertices.setXY(i + bank.length, u, v)
        }
        vertices.needsUpdate = true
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
    airborne = false
    inside = false
    for (const mark of prints) mark.paw.visible = false
    for (const ring of rings) ring.visible = false
    for (const drop of drops) drop.radius = 0
    spray.visible = false
  }
  return { walk, update, reset }
}
