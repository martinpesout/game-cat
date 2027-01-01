import { apples } from './orchard.js'
import { boundaries, leafSites } from './country.js?hideaways'
import * as T from 'three'
import { boxes, random, trees } from './world.js?story'
import { ladderBlocks } from './loft.js?hay'
import { pitDistance } from './pit.js?stone'

const tau = Math.PI * 2
const walls = [
  ...boxes.filter((b) => b.solid && b.y - b.h / 2 < 0.35),
  ...ladderBlocks,
  ...boundaries.filter((b) => b.y < 0.4),
]
function blocked(x, z, r, indoors) {
  if (
    indoors
      ? x < -7.52 || x > -0.48 || z < -21.5 || z > -16.62
      : Math.abs(x) > 8.45 || Math.abs(z) > 14.45 || pitDistance(x, z) < 0.71
  )
    return true
  return walls.some(
    (b) => Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r
  )
}

export function roll(ball, dt) {
  const { p, v, r, rotation } = ball
  // Small steps keep the fruit from tunnelling through fence slats.
  const steps = Math.ceil(dt * 120)
  for (let i = 0; i < steps; i++) {
    const step = dt / steps
    for (const axis of ['x', 'z']) {
      const delta = v[axis] * step
      p[axis] += delta
      if (blocked(p.x, p.z, r, ball.yarn)) {
        p[axis] -= delta
        v[axis] *= -0.38
      } else if (delta) {
        rotation.premultiply(
          new T.Quaternion().setFromAxisAngle(
            axis === 'x' ? back : right,
            (axis === 'x' ? -delta : delta) / r
          )
        )
      }
    }
    const speed = v.length()
    if (speed)
      v.multiplyScalar(
        Math.max(0, 1 - (step * (ball.yarn ? 1.18 : 1.75)) / speed)
      )
  }
}
const right = new T.Vector3(1, 0, 0),
  back = new T.Vector3(0, 0, 1)

function toys(scene, mats, shapes) {
  const r = random(1834)
  const balls = []
  function ball(x, z, radius, yarn = false) {
    const p = new T.Vector3(x, radius + 0.009, z)
    const b = {
      p,
      origin: p.clone(),
      v: new T.Vector3(),
      rotation: new T.Quaternion(),
      r: radius,
      yarn,
    }
    balls.push(b)
    return b
  }
  for (const [x, z] of trees)
    for (let i = 0; i < 18; i++) {
      const a = x + r() * 4 - 2,
        b = z + r() * 4 - 2
      if (!blocked(a, b, 0.09, false)) ball(a, b, 0.052 + 0.014 * r())
    }
  const place = apples(scene, balls.length + 3)
  ;[-3.26, -2.86, -2.06].forEach((x, i) =>
    place(
      balls.length + i,
      new T.Vector3(x, 0.925, -20.05),
      0.079,
      new T.Quaternion()
    )
  )
  const matrix = new T.Matrix4()
  function placeApple(b, i) {
    place(i, b.p, b.r, b.rotation)
  }
  const wool = ball(-1.67, -18.72, 0.156, true)
  // The garden shadow map is baked on frame one. Move soft contact
  // shadows with the fruit and wool instead of leaving them at spawn.
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;
        void main(){
          v=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec2 v;
        void main(){
          gl_FragColor=vec4(.04,.016,.004,.58*(1.-smoothstep(.0,1.,length(v))));
        }`,
    }),
    balls.length
  )
  shadows.frustumCulled = false
  scene.add(shadows)
  function placeShadow(b, i) {
    const size = b.r * 3.1
    shadows.setMatrixAt(
      i,
      matrix.makeScale(size, 1, size).setPosition(b.p.x, 0.017, b.p.z)
    )
    shadows.instanceMatrix.needsUpdate = true
  }
  const yarn = new T.Group()
  const core = new T.Mesh(shapes.yarn, mats.yarn)
  core.scale.setScalar(wool.r)
  core.receiveShadow = true
  yarn.add(core)
  const loops = new T.InstancedMesh(shapes.thread, mats.thread, 31)
  const loop = new T.Object3D()
  for (let i = 0; i < 31; i++) {
    loop.scale.set(0.344, 0.344, 0.105)
    loop.rotation.set(Math.sin(i * 0.26), i * 0.18, 0, 'YXZ')
    loop.updateMatrix()
    loops.setMatrixAt(i, loop.matrix)
  }
  yarn.add(loops)
  const thread = new T.InstancedMesh(
    new T.CylinderGeometry(0.005, 0.005, 1, 6),
    mats.thread,
    180
  )
  thread.frustumCulled = false
  scene.add(yarn, thread)
  const end = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  function unwind(to) {
    const d = end.distanceTo(to)
    if (d < 0.045) return
    // Reclaim the oldest part of the trail so the thread always meets the ball.
    if (thread.count === thread.instanceMatrix.count) {
      thread.instanceMatrix.array.copyWithin(0, 16)
      thread.count--
    }
    loop.position.lerpVectors(end, to, 0.5)
    loop.quaternion.setFromUnitVectors(up, to.clone().sub(end).normalize())
    loop.scale.set(1, d + 0.006, 1)
    loop.updateMatrix()
    thread.setMatrixAt(thread.count++, loop.matrix)
    thread.instanceMatrix.needsUpdate = true
    end.copy(to)
  }
  function reset() {
    balls.forEach((b, i) => {
      b.p.copy(b.origin)
      b.v.setScalar(0)
      b.rotation.identity()
      placeShadow(b, i)
      if (!b.yarn) placeApple(b, i)
    })
    thread.count = 0
    end.set(wool.p.x - 1.03, 0.02, wool.p.z)
    for (let i = 1; i <= 19; i++)
      unwind(
        new T.Vector3(
          wool.p.x - (19 - i) * 0.054,
          0.02,
          wool.p.z + 0.085 * Math.sin((19 - i) * 0.49)
        )
      )
    yarn.position.copy(wool.p)
    yarn.quaternion.identity()
  }
  function update(dt) {
    balls.forEach((b, i) => {
      if (!b.v.lengthSq()) return
      roll(b, dt)
      placeShadow(b, i)
      if (!b.yarn) return placeApple(b, i)
      yarn.position.copy(b.p)
      yarn.quaternion.copy(b.rotation)
      unwind(new T.Vector3(b.p.x, 0.02, b.p.z))
    })
  }
  return { balls, wool, reset, update }
}

export function leafPiles(scene, material, sites = leafSites, height = () => 0, count = 240) {
  const r = random(982)
  const leaves = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 2, 2),
    material,
    count * sites.length
  )
  const pos = leaves.geometry.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, 0.17 * Math.abs(pos.getX(i)) + 0.06 * Math.sin(pos.getY(i) * 5))
  leaves.geometry.computeVertexNormals()
  leaves.receiveShadow = true
  leaves.frustumCulled = false
  scene.add(leaves)
  const o = new T.Object3D()
  const piles = sites.map(([x, z], k) => {
    const pile = {
      p: new T.Vector3(x, height(x,z) + 0.02, z),
      age: 0,
      opened: false,
      leaves: [],
    }
    for (let j = 0; j < count; j++) {
      const a = tau * r(),
        d = 0.61 * Math.sqrt(r()),
        size = 0.14 + 0.15 * r()
      const i = k * count + j
      const start = new T.Vector3(
        x + Math.cos(a) * d,
        0.036 + (0.33 - 0.24 * r()) * (1 - (d * d) / 0.38),
        z + Math.sin(a) * d
      )
      start.y += height(start.x,start.z)
      const spread = 0.4 + r() * 0.97
      const end = new T.Vector3(
        x + Math.cos(a) * spread,
        0.024 + r() * 0.016,
        z + Math.sin(a) * spread
      )
      end.y += height(end.x,end.z)
      const color = new T.Color().setHSL(
        0.04 + r() * 0.085,
        0.44 + r() * 0.43,
        0.29 + r() * 0.41
      )
      leaves.setColorAt(i, color)
      pile.leaves.push({
        start,
        end,
        i,
        a,
        size,
        tilt: r() - 0.5,
        flight: 0.44 + r() * 0.78,
        spin: 3 + r() * 8,
      })
    }
    return pile
  })
  function draw(pile) {
    for (const l of pile.leaves) {
      const t = Math.min(1, pile.age / l.flight)
      const air = 4 * t * (1 - t)
      o.position.lerpVectors(l.start, l.end, t)
      o.position.y += air * l.flight * l.flight * 0.78
      if (!pile.opened && pile.stir && l.start.y > 0.135) {
        const pulse = Math.max(0, Math.sin(pile.stir * 3)) ** 4
        o.position.y += 0.034 * pulse * Math.sin(pile.stir * 21 + l.a)
      }
      o.scale.setScalar(l.size)
      o.rotation.set(
        -1.57 + l.tilt * (1 - t) + air * l.spin,
        l.a + t * l.spin,
        air * l.tilt * 6,
        'YXZ'
      )
      o.updateMatrix()
      leaves.setMatrixAt(l.i, o.matrix)
    }
    leaves.instanceMatrix.needsUpdate = true
  }
  function resetPile(pile) {
    pile.age = pile.stir = pile.lastStir = 0
    pile.opened = false
    draw(pile)
  }
  function reset() {
    piles.forEach(resetPile)
  }
  function update(dt) {
    for (const pile of piles) {
      if (pile.opened && pile.age < 1.23) pile.age += dt
      else if (pile.stir !== pile.lastStir) pile.lastStir = pile.stir
      else continue
      draw(pile)
    }
  }
  return { piles, reset, resetPile, update, show: visible => { leaves.visible = visible } }
}

export function playthings(scene, mats, shapes) {
  const balls = toys(scene, mats, shapes)
  const leaves = leafPiles(scene, mats.leaf)
  const targets = [...leaves.piles, ...balls.balls]
  function nearest(p, yaw) {
    let best = null,
      score = Infinity
    for (const item of targets) {
      if (item.opened || Math.abs(item.p.y - p.y) > 0.46) continue
      const dx = item.p.x - p.x,
        dz = item.p.z - p.z,
        d = Math.hypot(dx, dz)
      const forward = -Math.sin(yaw) * dx - Math.cos(yaw) * dz
      const error = d - forward
      if (d > (item.leaves ? 1.06 : 0.93) || (d > 0.48 && error > 0.27))
        continue
      const weight = d + error * 3 - (item.leaves ? 2 : 0)
      if (weight < score) {
        score = weight
        best = item
      }
    }
    return best
  }
  function strike(item, p, yaw) {
    if (!item || item.p.distanceTo(p) > 1.3) return
    if (item.leaves) item.opened = true
    else
      item.v
        .set(-Math.sin(yaw), 0, -Math.cos(yaw))
        .multiplyScalar(item.yarn ? 1.98 : 2.38)
  }
  function reset() {
    balls.reset()
    leaves.reset()
  }
  reset()
  return {
    nearest,
    strike,
    reset,
    balls: balls.balls,
    wool: balls.wool,
    piles: leaves.piles,
    update(dt) {
      balls.update(dt)
      leaves.update(dt)
    },
  }
}
