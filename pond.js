import * as T from 'three'
import { terrain } from './country.js?pond2'
import { random } from './world.js'
import { frogModel } from './frog.js?neon-croak'
import {
  flyRoute,
  flySpeed,
  inSwatReach,
  pond,
  pondPoint,
  stations,
} from './pond-layout.js?fly-aim'

const { sin, cos, PI } = Math
const mix = T.MathUtils.lerp
const ease = (t) => T.MathUtils.smoothstep(t, 0, 1)
const v = (x, y, z) => new T.Vector3(x, y, z)
const shoreHeight = pond.y + 0.078

function stoneAt(angle) {
  const [x, z] = pondPoint(angle, 0.94)
  return v(x, shoreHeight, z)
}
const rockPath = [stoneAt(stations[0].angle)]
const seats = [0]
for (let i = 1; i < stations.length; i++) {
  const begin = stations[i - 1].angle,
    end = stations[i].angle
  const hops = Math.ceil(rockPath.at(-1).distanceTo(stoneAt(end)) / 0.58)
  for (let j = 1; j <= hops; j++)
    rockPath.push(stoneAt(mix(begin, end, j / hops)))
  seats.push(rockPath.length - 1)
}
export const frogGoal = (n, moved = false) => {
  const station = stations[Math.min(n, stations.length - 1)]
  const { x, z } = moved && station.rest ? station.rest : station.fly
  return v(x, terrain(x, z) + 0.21, z)
}
export const pondEntry = v(54.65, terrain(54.65, 1.5), 1.5)
export const pondTurn = v(56.7, terrain(56.7, 2.85), 2.85)

export function buildPond(scene, add, view, textures) {
  const r = random(61795)
  const pose = new T.Object3D()
  function batch(geometry, material, count, place, shadows = true) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    for (let i = 0; i < count; i++) {
      pose.rotation.set(0, 0, 0)
      pose.scale.setScalar(1)
      mesh.setColorAt(i, new T.Color(place(i)))
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
    }
    mesh.castShadow = shadows
    mesh.receiveShadow = true
    view.track(mesh)
    scene.add(mesh)
    return mesh
  }
  const rock = new T.IcosahedronGeometry(1, 3)
  const points = rock.attributes.position
  for (let i = 0; i < points.count; i++) {
    const [x, y, z] = [points.getX(i), points.getY(i), points.getZ(i)]
    const n =
      0.96 +
      0.09 * sin(x * 7 + z * 5) * cos(y * 8) +
      0.035 * cos(y * 22 + x * 12)
    points.setXYZ(i, x * n, Math.min(0.69, y * n), z * n)
  }
  // Keep the softened silhouette while giving the flattened top an upward normal.
  const normals = rock.attributes.normal
  for (let i = 0; i < normals.count; i++) {
    const y = points.getY(i)
    if (y > 0.665) {
      const n = v(
        normals.getX(i),
        normals.getY(i) + 1.55,
        normals.getZ(i)
      ).normalize()
      normals.setXYZ(i, n.x, n.y, n.z)
    }
  }
  const stone = new T.MeshStandardMaterial({
    color: 0xaba493,
    roughness: 0.6,
    map: textures[0],
    bumpMap: textures[0],
    bumpScale: 0.014,
  })
  batch(rock, stone, rockPath.length + 36, (i) => {
    const seat = rockPath[i]
    if (seat) {
      pose.position.set(seat.x, seat.y - 0.068, seat.z)
      pose.scale.set(0.18 + r() * 0.065, 0.1, 0.145 + r() * 0.07)
    } else {
      const [x, z] = pondPoint(r() * PI * 2, 0.88 + r() * 0.13)
      pose.position.set(x, terrain(x, z) - 0.009, z)
      pose.scale.set(0.055 + r() * 0.28, 0.033 + r() * 0.22, 0.078 + r() * 0.24)
    }
    pose.rotation.y = r() * 7
    return new T.Color().setHSL(
      0.17 + r() * 0.12,
      0.07 + r() * 0.17,
      0.32 + r() * 0.32
    )
  })

  // Bent, tapering sedge blades around the banks with gaps by the five swarms.
  const blades = []
  for (let i = 0; i < 6; i++) {
    const a = i / 6,
      b = (i + 1) / 6
    const l = (t) => [-0.034 * (1 - t), t, 0.31 * t * t],
      u = (t) => [0.034 * (1 - t), t, 0.31 * t * t]
    blades.push(...l(a), ...u(a), ...l(b), ...u(a), ...u(b), ...l(b))
  }
  const sedge = new T.BufferGeometry()
  sedge.setAttribute('position', new T.Float32BufferAttribute(blades, 3))
  sedge.computeVertexNormals()
  const clumps = Array.from({ length: 104 }, (_, i) => {
    const a = (i / 104) * PI * 2 + r() * 0.07
    return pondPoint(a, 0.92 + r() * 0.17)
  }).filter(
    ([x, z]) =>
      !stations.some(
        ({ fly, frog }, i) =>
          Math.hypot(x - fly.x, z - fly.z) < 0.53 ||
          Math.hypot(x - frog.x, z - frog.z) < (i === 0 ? 0.8 : 0.33)
      )
  )
  batch(
    sedge,
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
    clumps.length * 13,
    (i) => {
      const [x, z] = clumps[Math.floor(i / 13)]
      pose.position.set(
        x + (r() - 0.5) * 0.11,
        terrain(x, z) - 0.02,
        z + (r() - 0.5) * 0.11
      )
      pose.rotation.set(0.34 + r() * 0.48, i * 2.39, 0, 'YXZ')
      pose.scale.setScalar(0.24 + r() * 0.49)
      return new T.Color().setHSL(
        0.105 + r() * 0.12,
        0.26 + r() * 0.23,
        0.21 + r() * 0.24
      )
    }
  )
  const reed = new T.CylinderGeometry(0.003, 0.005, 1, 6)
  const seed = new T.CapsuleGeometry(0.015, 0.083, 3, 7)
  const rushes = Array.from({ length: 39 }, (_, i) => {
    const a = 0.02 + r() * PI * 0.96
    const [x, z] = pondPoint(a, 0.94 + r() * 0.077)
    return {
      x,
      z,
      y: terrain(x, z),
      h: 0.38 + r() * 0.61,
      lean: (r() - 0.5) * 0.38,
    }
  })
  for (const { cover } of stations) {
    if (!cover) continue
    for (let i = 0; i < 34; i++) {
      const a = i * 2.39996,
        d = 0.198 * Math.sqrt(i / 34)
      const x = cover.x + cos(a) * d,
        z = cover.z + sin(a) * d
      rushes.push({
        x,
        z,
        y: terrain(x, z),
        h: 0.38 + r() * 0.49,
        lean: (r() - 0.5) * 0.24,
      })
    }
  }
  for (const [geometry, head] of [
    [reed, false],
    [seed, true],
  ])
    batch(geometry, new T.MeshStandardMaterial(), rushes.length, (i) => {
      const { x, y, z, h, lean } = rushes[i]
      pose.position.set(
        x - sin(lean) * h * (head ? 0.92 : 0.5),
        y + h * (head ? 0.92 : 0.5),
        z
      )
      pose.rotation.z = lean
      if (!head) pose.scale.y = h
      return head ? 0x503824 : 0x77734b
    })
  const pads = new T.CircleGeometry(1, 24, 0.24, 2 * PI - 0.49).rotateX(-PI / 2)
  batch(
    pads,
    new T.MeshStandardMaterial({ roughness: 0.48, side: T.DoubleSide }),
    38,
    (i) => {
      const a = i < 20 ? 0.62 + r() * 0.82 : 2.13 + r() * 0.6
      const [x, z] = pondPoint(a, 0.42 + r() * 0.44)
      pose.position.set(x, pond.y + 0.009 + r() * 0.002, z)
      pose.rotation.y = 6 * r()
      pose.scale.setScalar(0.055 + r() * 0.115)
      return new T.Color().setHSL(
        0.19 + r() * 0.085,
        0.23 + r() * 0.22,
        0.22 + r() * 0.2
      )
    },
    false
  )
  for (let i = 0; i < 170; i++) {
    const [x, z] = pondPoint(r() * 2 * PI, 1 + r() * 0.19)
    const size = 0.056 + r() * 0.087
    add(
      'leaf',
      x,
      terrain(x, z) + 0.019,
      z,
      size,
      size,
      1,
      6 * r(),
      -PI / 2,
      0,
      0.32 + r() * 0.58
    )
  }
  for (const { rest } of stations) {
    if (!rest) continue
    for (let i = 0; i < 19; i++) {
      const a = i * 2.39996,
        d = 0.29 * Math.sqrt(i / 19)
      const x = rest.x + cos(a) * d,
        z = rest.z + sin(a) * d
      const size = 0.07 + r() * 0.084
      add(
        'leaf',
        x,
        terrain(x, z) + 0.024,
        z,
        size,
        size,
        1,
        a,
        -PI / 2,
        0,
        0.65 + r() * 0.35
      )
    }
  }
  return pondLife(scene, view, textures)
}

// The same height profile is used for the real swarm and the aiming guide.
function flightPoint(origin, direction, distance, point) {
  const x = origin.x + direction.x * distance
  const z = origin.z + direction.z * distance
  const glide = mix(origin.y, pond.y + 0.22, ease(distance / (flySpeed * 0.81)))
  return point.set(x, Math.max(glide, terrain(x, z) + 0.09), z)
}

function trajectoryPreview(scene) {
  const material = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color() } },
    vertexShader: `
      varying vec2 strokeUV;
      void main() {
        strokeUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      varying vec2 strokeUV;
      void main() {
        float edge = abs(strokeUV.y * 2. - 1.);
        float core = 1. - smoothstep(.055, .15, edge);
        float halo = exp(-4.5 * edge * edge) * (1. - smoothstep(.76, 1., edge));
        float cap = smoothstep(0., .045, strokeUV.x) *
                    (1. - smoothstep(.95, 1., strokeUV.x));
        gl_FragColor = vec4(mix(tint, vec3(.83, 1., 1.), .69 * core),
                            max(.94 * core, .58 * halo) * cap);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  })
  const root = new T.Group()
  scene.add(root)
  root.visible = false
  function strip(name, samples) {
    const geometry = new T.BufferGeometry()
    const points = new T.BufferAttribute(new Float32Array(samples * 6), 3)
    points.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', points)
    const uv = [],
      indices = []
    for (let i = 0; i < samples; i++) {
      const t = i / (samples - 1),
        j = 2 * i
      uv.push(t, 0, t, 1)
      if (i > 0) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.frustumCulled = false
    mesh.renderOrder = 20
    // Keep virtual indicators out of water's reflected camera.
    mesh.layers.set(2)
    root.add(mesh)
    return {
      mesh,
      update(x, z, endX, endZ, width) {
        const dx = endX - x,
          dz = endZ - z
        const norm = width / (Math.hypot(dx, dz) || 1)
        for (let i = 0; i < samples; i++) {
          const t = i / (samples - 1)
          for (let j = 0; j < 2; j++) {
            const side = j ? 1 : -1
            const px = x + t * dx + side * dz * norm
            const pz = z + t * dz - side * dx * norm
            const py = Math.max(pond.y, terrain(px, pz)) + 0.072
            points.setXYZ(2 * i + j, px, py, pz)
          }
        }
        points.needsUpdate = true
      },
    }
  }
  const beam = strip('fly-route', 25)
  const left = strip('fly-chevron-left', 5)
  const right = strip('fly-chevron-right', 5)
  const halt = strip('fly-route-stop', 9)
  return (origin, route) => {
    root.visible = Boolean(route)
    if (!route) return
    const blocked = route.outcome === 'reeds'
    material.uniforms.tint.value.setHex(blocked ? 0xff5443 : 0x24e4f7)
    const { x: dx, z: dz } = route.direction
    const endX = origin.x + dx * route.distance
    const endZ = origin.z + dz * route.distance
    beam.update(origin.x, origin.z, endX, endZ, 0.055)
    left.mesh.visible = right.mesh.visible = !blocked
    halt.mesh.visible = blocked
    if (blocked) {
      halt.update(
        endX - dz * 0.086,
        endZ + dx * 0.086,
        endX + dz * 0.086,
        endZ - dx * 0.086,
        0.045
      )
    } else {
      const tailX = endX - dx * 0.13,
        tailZ = endZ - dz * 0.13
      left.update(tailX - dz * 0.074, tailZ + dx * 0.074, endX, endZ, 0.038)
      right.update(tailX + dz * 0.074, tailZ - dx * 0.074, endX, endZ, 0.038)
    }
  }
}

function pondLife(scene, view, textures) {
  const frog = frogModel()
  scene.add(frog.root)
  const r = random(9904)
  const flies = new T.Group()
  scene.add(flies)
  const body = new T.MeshStandardMaterial({ color: 0x211c11, roughness: 0.39 })
  const wing = new T.MeshStandardMaterial({
    color: 0xddd4ab,
    transparent: true,
    opacity: 0.61,
    depthWrite: false,
  })
  const shapes = new T.SphereGeometry(1, 10, 7)
  const swarm = Array.from({ length: 10 }, (_, i) => {
    const node = new T.Group()
    flies.add(node)
    const abdomen = new T.Mesh(shapes, body)
    abdomen.scale.set(0.005, 0.0045, 0.011)
    node.add(abdomen)
    const wings = [-1, 1].map((s) => {
      const mesh = new T.Mesh(shapes, wing)
      mesh.position.x = s * 0.007
      mesh.scale.set(0.009, 0.0012, 0.004)
      node.add(mesh)
      return mesh
    })
    return {
      node,
      wings,
      phase: r() * 2 * PI,
      radius: i ? 0.055 + r() * 0.14 : 0,
    }
  })
  const floats = []
  for (let i = 0; i < 23; i++) {
    const leaf = new T.Mesh(
      new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
      new T.MeshStandardMaterial({
        map: textures[5],
        color: i % 3 === 0 ? 0xc2874a : 0xdfa457,
        alphaTest: 0.47,
        side: T.DoubleSide,
        roughness: 0.5,
      })
    )
    leaf.scale.setScalar(0.06 + r() * 0.085)
    const [x, z] = pondPoint(r() * PI * 2, 0.22 + r() * 0.58)
    leaf.position.set(x, pond.y + 0.011, z)
    scene.add(leaf)
    floats.push({ leaf, x, z, a: r() * 7 })
  }
  const ripples = Array.from({ length: 4 }, () => {
    const ring = new T.Mesh(
      new T.RingGeometry(0.94, 1, 40).rotateX(-PI / 2),
      new T.MeshBasicMaterial({
        color: 0xb8c3ad,
        opacity: 0,
        transparent: true,
        depthWrite: false,
      })
    )
    scene.add(ring)
    return ring
  })
  const preview = trajectoryPreview(scene)
  let station,
    flight,
    hop,
    index,
    motion,
    rippleTime,
    replayDirection,
    callStart = 0,
    callLength = 0,
    moved,
    missed
  const center = v(0, 0, 0),
    prey = v(0, 0, 0)
  function reset(progress) {
    station = Math.min(progress, 4)
    flight = hop = null
    moved = missed = false
    preview(null, null)
    index = seats[station]
    motion = 0
    callLength = 0
    replayDirection = -1
    rippleTime = -10
    frog.root.position.copy(rockPath[index])
  }
  reset(0)
  function ready(p, yaw) {
    const layout = stations[station]
    const f = moved ? layout.rest : layout.fly
    if (flight || hop || !inSwatReach(p, f)) return false
    return (p.x - f.x) * sin(yaw) + (p.z - f.z) * cos(yaw) > 0.1
  }
  function swat(p, t) {
    const origin = frogGoal(station, moved)
    flight = {
      origin,
      route: flyRoute(p, origin, stations[station], moved),
      start: t,
    }
    return origin
  }
  function update(t, won, onStrike) {
    motion = t
    const origin = frogGoal(station, moved)
    center.copy(origin)
    let target = null,
      reach = 0,
      eating = false,
      leap = 0
    if (flight && t >= flight.start) {
      const { origin, route, start } = flight
      const age = t - start
      if (flight.catch == null && flight.miss == null && flight.land == null) {
        const travelled = age * flySpeed
        flightPoint(
          origin,
          route.direction,
          Math.min(travelled, route.distance),
          center
        )
        if (travelled >= route.distance) {
          flight.contact = center.clone()
          if (route.outcome === 'catch') {
            const filmed =
              onStrike?.(frog.root.position, flight.contact) === true
            flight.catch = t + (filmed ? 0.22 : 0)
            flight.rest = filmed ? 1.06 : 0.57
            flight.near = center.clone().lerp(frog.root.position, 0.25)
            flight.near.y = center.y - 0.015
          } else if (route.outcome === 'land') {
            flight.land = t
          } else {
            flight.miss = t
            missed = true
          }
        }
      }
      if (flight.catch != null) {
        const strike = t - flight.catch
        target = flight.near
        reach =
          strike <= 0
            ? 0
            : strike < 0.082
            ? strike / 0.082
            : Math.max(0, 1 - (strike - 0.082) / 0.115)
        eating = strike >= 0.082
        center.copy(flight.contact).lerp(target, ease(1 + strike / 0.22))
        if (eating && !flight.reward) {
          flight.reward = true
          won()
        }
        if (strike > flight.rest) {
          const forward = station < 4 && (!flight.replay || replayDirection > 0)
          const next = forward ? station + 1 : station === 0 ? 1 : station - 1
          hop = { start: t, next, direction: Math.sign(seats[next] - index) }
          flight = null
        }
      } else if (flight.land != null) {
        const settle = ease((t - flight.land) / 0.34)
        center.copy(flight.contact).lerp(frogGoal(station, true), settle)
        if (settle === 1) {
          moved = true
          missed = false
          flight = null
        }
      } else if (flight.miss != null) {
        const back = ease((t - flight.miss - 0.2) / 1.2)
        center.copy(flight.contact).lerp(origin, back)
        center.y += sin(back * PI) * 0.18
        if (back === 1) flight = null
      }
    }
    if (hop) {
      const step = Math.min(1, (t - hop.start) / 0.4)
      const nextIndex = index + hop.direction
      const from = rockPath[index],
        to = rockPath[nextIndex]
      const u = ease((step - 0.1) / 0.8)
      leap = u
      frog.root.position.copy(from).lerp(to, u)
      frog.root.position.y +=
        4 * u * (1 - u) * (0.105 + 0.14 * from.distanceTo(to))
      frog.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z)
      if (step === 1) {
        index = nextIndex
        rippleTime = t
        if (index === seats[hop.next]) {
          station = hop.next
          moved = missed = false
          hop = null
          center.copy(frogGoal(station, moved))
        } else hop.start = t + 0.09
      }
    }
    if (!hop) {
      const focus = target ?? center
      const yaw = Math.atan2(
        focus.x - frog.root.position.x,
        focus.z - frog.root.position.z
      )
      frog.root.rotation.y +=
        T.MathUtils.euclideanModulo(yaw - frog.root.rotation.y + PI, 2 * PI) *
          0.23 -
        PI * 0.23
    }
    const blink =
      eating && flight
        ? 1 -
          T.MathUtils.smoothstep(Math.abs(t - flight.catch - 0.34), 0.035, 0.1)
        : 0
    const u = callLength > 0 ? (t - callStart) / callLength : 1
    const throat = !flight && !hop && u > 0 && u < 1 ? sin(PI * u) ** 1.5 : 0
    const tip = frog.pose(t, leap, target, reach, blink, throat)
    if (tip && eating) prey.copy(tip)
    flies.position.copy(center)
    for (let i = 0; i < swarm.length; i++) {
      const { node, wings, phase, radius } = swarm[i]
      node.visible = !hop && (!eating || i > 0 || Boolean(tip))
      const a = t * (6 + i * 0.21) + phase
      node.position.copy(eating && i === 0 ? prey : center)
      node.position.x += radius * sin(a)
      node.position.y += radius * 0.42 * sin(a * 1.41)
      node.position.z += radius * cos(a)
      node.position.sub(center)
      node.rotation.y = a + PI / 2
      wings[0].rotation.z = 0.73 * sin(t * 181 + phase)
      wings[1].rotation.z = -wings[0].rotation.z
    }
  }
  return {
    reset,
    ready,
    swat(p, t, progress) {
      const point = swat(p, t)
      // When the journal is complete, the frog can revisit the stones in reverse.
      if (station === 0 || station === 4)
        replayDirection = station === 0 ? 1 : -1
      flight.replay = progress >= 5
      return point
    },
    goal: () => frogGoal(station, moved),
    listen(t, play) {
      if (flight || hop || t < callStart + callLength) return
      const length = play(frog.root.position)
      if (length <= 0) return
      callStart = t
      callLength = length
    },
    aim(player, yaw, enabled) {
      if (!enabled || !ready(player, yaw)) return preview(null, null)
      const origin = frogGoal(station, moved)
      preview(origin, flyRoute(player, origin, stations[station], moved))
    },
    hint() {
      if (hop || flight) return ''
      if (stations[station].cover && !moved)
        return missed
          ? 'Mušky se vrátily. Zkus je vyplašit podél břehu k listí.'
          : 'Vyplaš mušky podél břehu k hromádce listí.'
      if (moved) return 'Teď obejdi mušky a pošli je k žabce.'
      return missed ? 'Mušky se vrátily. Zkus hrábnout víc směrem k žabce.' : ''
    },
    get busy() {
      return Boolean(hop || flight)
    },
    update,
    draw(t, player) {
      const near = player.x > 49
      view.show(frog.root, 0.67)
      frog.root.visible &&= near
      // Actual bounds are tested in world space before the reflection pass.
      flies.visible = near && view.pose(flies, 0.55)
      for (const { leaf, x, z, a } of floats) {
        leaf.visible = near
        leaf.position.set(
          x + 0.047 * sin(t * 0.71 + a),
          pond.y + 0.008 + 0.002 * sin(t * 2 + a),
          z + 0.066 * cos(t * 0.62 + a)
        )
        leaf.rotation.set(
          0.025 * cos(t * 2 + a),
          a + 0.24 * sin(t * 0.41 + a),
          0.03 * sin(t * 2 + a)
        )
      }
      for (let i = 0; i < ripples.length; i++) {
        const ring = ripples[i]
        const age = motion - rippleTime - i * 0.092
        ring.visible = near && age >= 0 && age < 1
        if (ring.visible) {
          ring.position.copy(rockPath[index])
          ring.position.y = pond.y + 0.012 + i * 0.001
          ring.scale.setScalar(0.11 + age * 0.4)
          ring.material.opacity = 0.26 * (1 - age)
        }
      }
    },
  }
}
