import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { coat } from './coat.js'
import { random } from './world.js'
import { terrain } from './country.js'
const { sin, cos, PI } = Math
const v = (...p) => new T.Vector3(...p)
const sphere = new T.SphereGeometry(1, 20, 16)
const colors = new Map()
function part(parent, color, x, y, z, w, h, d, angle = 0, g = sphere) {
  if (!colors.has(color))
    colors.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: color === 0x150e09 ? 0.18 : 0.83,
      })
    )
  const mesh = new T.Mesh(g, colors.get(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.rotation.x = angle
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
function group(parent, x, y, z) {
  const node = new T.Group()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
function strand(parent, color, points, radius) {
  const path = new T.CatmullRomCurve3(points.map((p) => v(...p)))
  return part(
    parent,
    color,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    new T.TubeGeometry(path, 10, radius, 6)
  )
}
// Bake feathers and strands in local space, keeping articulated joints separate.
function batchDetail(group) {
  const batches = new Map()
  for (const mesh of group.children) {
    if (
      !mesh.isMesh ||
      !colors.has(mesh.material.color?.getHex()) ||
      mesh.geometry.attributes.color
    )
      continue
    if (!batches.has(mesh.material)) batches.set(mesh.material, [])
    batches.get(mesh.material).push(mesh)
  }
  for (const [mat, parts] of batches) {
    if (parts.length < 4) continue
    const merged = mergeGeometries(
      parts.map((piece) => {
        piece.updateMatrix()
        return piece.geometry.clone().applyMatrix4(piece.matrix)
      })
    )
    group.remove(...parts)
    const mesh = new T.Mesh(merged, mat)
    mesh.receiveShadow = true
    group.add(mesh)
  }
}
function shadow(parent, w, d) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 u;void main(){gl_FragColor=vec4(.04,.023,.012,.67*(1.-smoothstep(.06,.5,length(u-.5))));}`,
    })
  )
  mesh.rotation.x = -PI / 2
  mesh.position.y = 0.015
  parent.add(mesh)
  return mesh
}
// A horse's pupil stays nearly horizontal when the head lowers.
// The lids frame a convex cornea and blink around the eye's long axis.
function horseEye(head, s) {
  const socket = group(head, s * 0.137, 0.034, 0.142)
  socket.rotation.z = s * 0.235
  socket.rotation.y = -s * 0.18
  socket.rotation.x = 0.25

  const eye = group(socket, s * 0.009, 0, 0)
  const iris = part(eye, 0x321f13, 0, 0, 0, 0.012, 0.034, 0.019)
  iris.material.roughness = 0.28
  part(eye, 0x0c0907, s * 0.008, 0, 0, 0.005, 0.024, 0.009)
  const cornea = part(eye, 0x131113, s * 0.003, 0, 0, 0.012, 0.034, 0.019)
  cornea.material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 n,v;void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    n=normalize(normalMatrix*normal);v=-p.xyz;
    gl_Position=projectionMatrix*p;
  }`,
    fragmentShader: `varying vec3 n,v;void main(){
    vec3 r=reflect(-normalize(v),normalize(n));
    float glint=pow(max(0.,dot(r,normalize(vec3(.35,.52,.79)))),88.);
    gl_FragColor=vec4(vec3(.78,.89,1.)*.4+glint*1.7,.125*smoothstep(.09,.66,r.y)+glint*.67);
  }`,
  })
  for (const sign of [-1, 1]) {
    const lid = []
    for (let i = 0; i <= 12; i++) {
      const k = i / 6 - 1
      lid.push([
        s * (0.006 - 0.012 * k * k),
        0.039 * k,
        sign * (0.019 - 0.017 * k * k) + k * 0.006,
      ])
    }
    strand(eye, sign > 0 ? 0x20110d : 0x43251c, lid, sign > 0 ? 0.0048 : 0.0059)
  }
  for (let j = 0; j < 12; j++) {
    const y = (j - 5.5) * 0.0046
    strand(
      eye,
      0x211810,
      [
        [s * 0.006, y, -0.017],
        [s * 0.011, y, -0.021],
        [s * 0.014, y - 0.002, -0.026 + 0.003 * sin(j)],
      ],
      0.00054
    )
  }
  batchDetail(eye)
  return eye
}
function bayCoat(node, sections, seed, count, pigment) {
  coat(node, sections, seed, count, false, pigment)
  const skin = node.children.at(-2),
    fur = node.children.at(-1)
  skin.material.roughness = 0.74
  skin.castShadow = false
  skin.receiveShadow = fur.receiveShadow = true
  skin.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 hairPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nhairPoint=position;'
      )
    shader.fragmentShader =
      'varying vec3 hairPoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
  #include <color_fragment>
  vec3 p=hairPoint;
  p.y+=.016*sin(p.z*14.)+.036*sin(p.x*7.+p.z*4.);
  vec3 h=fract(floor(p*vec3(475.,629.,129.))*.1031);
  h+=dot(h,h.yzx+33.33);
  float strand=fract((h.x+h.y)*h.z);
  float coatMix=1.-smoothstep(.002,.012,length(fwidth(p)));
  diffuseColor.rgb*=1.+(strand-.5)*.49*coatMix+.042*sin(p.z*29.+p.y*9.);
  `
      )
  }
}
// A bay with dark points, a tapering blaze and two white socks.
export function horse(scene, sound) {
  const body = group(scene, 32.1, 0.55, 3.52)
  body.rotation.y = -2.73
  const bay = 0x6a301b,
    dark = 0x281713,
    hoof = 0x392c24,
    r = random(73)
  const hair = (t, a) =>
    new T.Color(bay).lerp(
      new T.Color(0xb85b29),
      0.24 + 0.18 * sin(a) + 0.091 * sin(t * 9) + 0.035 * cos(7 * a + 4 * t)
    )
  shadow(body, 1.48, 2.82)
  bayCoat(
    body,
    [
      [-1.02, 1.28, 0, 0],
      [-0.91, 1.31, 0.27, 0.25],
      [-0.7, 1.32, 0.37, 0.352],
      [-0.39, 1.27, 0.342, 0.342],
      [-0.11, 1.235, 0.374, 0.39],
      [0.29, 1.26, 0.396, 0.424],
      [0.57, 1.32, 0.35, 0.393],
      [0.81, 1.27, 0.226, 0.261],
      [0.9, 1.29, 0, 0],
    ],
    213,
    42000,
    hair
  )
  const chestMaterial = body.children.at(-1).material
  const neck = group(body, 0, 1.37, 0.52)
  bayCoat(
    neck,
    [
      [-0.28, 0.05, 0, 0],
      [0, 0.105, 0.254, 0.265],
      [0.2, 0.23, 0.223, 0.326],
      [0.4, 0.427, 0.167, 0.303],
      [0.57, 0.607, 0.126, 0.21],
      [0.7, 0.675, 0.075, 0.126],
      [0.73, 0.69, 0, 0],
    ],
    76,
    21500,
    hair
  )
  const head = group(neck, 0, 0.635, 0.606)
  head.rotation.x = 0.94
  bayCoat(
    head,
    [
      [-0.17, -0.003, 0, 0],
      [-0.053, -0.028, 0.137, 0.157],
      [0.091, -0.04, 0.159, 0.219],
      [0.197, -0.037, 0.134, 0.184],
      [0.285, -0.029, 0.107, 0.15],
      [0.385, -0.014, 0.096, 0.131],
      [0.482, 0.002, 0.097, 0.113],
      [0.557, 0, 0.117, 0.119],
      [0.607, -0.008, 0.111, 0.109],
      [0.65, -0.014, 0.089, 0.073],
      [0.674, -0.012, 0.045, 0.04],
      [0.681, -0.012, 0, 0],
    ],
    211,
    25500,
    (t, a) => {
      const c = hair(t, a).lerp(
        new T.Color(0x342622),
        T.MathUtils.smoothstep(t, 0.46, 0.74)
      )
      const socket = Math.hypot((t - 0.22) * 10, (sin(a) - 0.36) * 2.5)
      c.lerp(
        new T.Color(0x291913),
        0.76 * (1 - T.MathUtils.smoothstep(socket, 0.08, 1.04))
      )
      return c.lerp(
        new T.Color(0xffedc9),
        sin(a) > 0 && t < 0.94
          ? 1 -
              T.MathUtils.smoothstep(
                Math.abs(cos(a) + 0.044 * sin(13 * t)),
                0.053,
                0.138 + 0.16 * (1 - t)
              )
          : 0
      )
    }
  )
  const ears = [],
    eyes = []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.082, 0.098, -0.075)
    const pinna = group(ear, 0, 0, 0)
    pinna.rotation.x = -2.31
    bayCoat(
      pinna,
      [
        [-0.03, 0, 0, 0],
        [0.017, 0, 0.039, 0.037],
        [0.09, 0, 0.053, 0.041],
        [0.167, 0.01, 0.036, 0.027],
        [0.218, 0.023, 0.014, 0.013],
        [0.23, 0.025, 0, 0],
      ],
      825,
      1750,
      (t, a) => {
        const inner = T.MathUtils.smoothstep(-sin(a), 0.44, 0.88)
        return hair(t, a).lerp(
          new T.Color(dark),
          Math.max(inner, T.MathUtils.smoothstep(t, 0.7, 0.98))
        )
      }
    )
    ears.push(ear)
    eyes.push(horseEye(head, s))
    const nose = group(head, s * 0.091, 0.052, 0.569)
    nose.rotation.z = s * 0.48
    nose.rotation.x = -0.48
    part(nose, 0x261815, 0, 0, 0, 0.017, 0.031, 0.053)
    part(nose, 0x120e0c, s * 0.009, 0, 0, 0.01, 0.024, 0.044)
    strand(
      nose,
      0x47312a,
      [
        [s * 0.003, -0.029, 0.025],
        [s * 0.013, -0.012, 0.049],
        [s * 0.016, 0.021, 0.021],
        [s * 0.011, 0.024, -0.016],
        [0, 0.013, -0.054],
      ],
      0.006
    )
    for (let j = 0; j < 7; j++) {
      const z = 0.574 + 0.06 * r(),
        y = -0.026 + r() * 0.035
      strand(
        head,
        0xb79877,
        [
          [s * 0.096, y, z],
          [s * 0.126, y - 0.008, z + 0.02],
          [s * (0.145 + 0.034 * r()), y - 0.019, z + 0.04],
        ],
        0.00067
      )
    }
    strand(
      head,
      0x1d1413,
      [
        [s * 0.108, -0.052, 0.517],
        [s * 0.094, -0.061, 0.618],
        [s * 0.064, -0.048, 0.659],
        [0, -0.045, 0.673],
      ],
      0.005
    )
  }
  const tail = group(body, 0, 1.48, -0.91)
  for (let i = 0; i < 112; i++) {
    const x = r() * 0.14 - 0.07,
      z = r() * 0.09
    const shade = i % 3 ? 0x231614 : 0x43261b
    strand(
      tail,
      shade,
      [
        [x, 0.02, 0.063],
        [x, -0.15, -0.17 - z],
        [x * 1.27, -0.72, -0.245 - z],
        [x * 1.52, -1.16 - r() * 0.19, -0.31 - z],
      ],
      0.004 + r() * 0.004
    )
    const t = r()
    strand(
      neck,
      shade,
      [
        [0.02, 0.332 + 0.528 * t, 0.054 + 0.52 * t],
        [0.105, 0.36 + 0.512 * t, 0.058 + 0.52 * t],
        [0.187, 0.17 + 0.54 * t, 0.05 + 0.477 * t],
        [0.21 - 0.05 * t, 0.055 + 0.54 * t, 0.02 + 0.45 * t],
      ],
      0.003 + r() * 0.005
    )
    if (i < 63)
      strand(
        head,
        shade,
        [
          [x, 0.11, -0.085],
          [x, 0.179 + r() * 0.024, 0.008],
          [x - 0.023, 0.19, 0.085],
          [x - 0.044 + r() * 0.036, 0.145 + r() * 0.018, 0.132 + r() * 0.083],
        ],
        0.0015 + r() * 0.0022
      )
  }
  const legs=[]
  for (const s of [-1, 1])
    for (const front of [true, false]) {
      const z = (front ? 0.58 : -0.68) + s * (front ? 0.052 : 0.12),
        x = s * 0.192
      const leg = group(body, x, 0, z)
      legs.push({leg,z,phase: 0.125 + (front ? 0.25 : 0) + (s === 1 ? 0.5 : 0)})
      // Scapula or thigh, knee or hock, cannon bone, fetlock and angled pastern.
      const sections = front
        ? [
            [1.58, -0.095, 0],
            [1.45, -0.08, 0.116],
            [1.24, 0, 0.163],
            [1.02, -0.069, 0.107],
            [0.8, -0.028, 0.069],
            [0.57, 0.024, 0.067],
            [0.48, 0.016, 0.051],
            [0.252, 0.003, 0.038],
            [0.182, 0.004, 0.056],
            [0.085, 0.054, 0.04],
          ]
        : [
            [1.56, 0.096, 0],
            [1.43, 0.058, 0.124],
            [1.24, 0.014, 0.18],
            [0.94, 0.114, 0.157],
            [0.74, -0.023, 0.102],
            [0.565, -0.148, 0.073],
            [0.49, -0.128, 0.054],
            [0.239, -0.115, 0.043],
            [0.178, -0.104, 0.056],
            [0.073, -0.04, 0.042],
          ]
      const geom = new T.BufferGeometry(),
        verts = [],
        indices = [],
        tints = []
      const curve = new T.CatmullRomCurve3(
        sections.map((a) => v(...a)),
        false,
        'catmullrom'
      )
      for (let i = 0; i <= 40; i++) {
        const { x: y, y: cz, z: radius } = curve.getPoint(i / 40)
        for (let j = 0; j < 20; j++) {
          const a = (PI * j) / 10,
            k = i * 20 + j,
            l = i * 20 + ((j + 1) % 20)
          verts.push(
            radius * cos(a) - s * 0.065 * T.MathUtils.smoothstep(y, 1.23, 1.56),
            y,
            cz +
              radius *
                sin(a) *
                (1 + 0.32 * T.MathUtils.smoothstep(y, 0.65, 0.84))
          )
          const color = new T.Color(dark).lerp(
            hair(y * 0.49, a),
            T.MathUtils.smoothstep(y, 0.5, 0.92)
          )
          if (s > 0 === front && y < 0.255 + 0.025 * cos(4 * a))
            color.set(0xdac6a6)
          tints.push(...color.toArray())
          if (i < 40) indices.push(k, l, k + 20, l, l + 20, k + 20)
        }
      }
      geom.setIndex(indices)
      for (const [key, arr] of [
        ['position', verts],
        ['color', tints],
      ])
        geom.setAttribute(key, new T.Float32BufferAttribute(arr, 3))
      geom.computeVertexNormals()
      leg.add(new T.Mesh(geom, chestMaterial))
      const toe = front ? 0.078 : -0.024
      part(
        leg,
        hoof,
        0,
        0.058,
        toe,
        0.069,
        0.116,
        0.084,
        0,
        new T.CylinderGeometry(0.76, 1, 1, 20)
      )
      shadow(leg, 0.34, 0.43).position.z = toe
    }
  for (const node of [tail, head, neck]) batchDetail(node)
  let approach=0, thanks=0
  function pose(t,p,show,dt=.016){
    const proximity = p ? Math.hypot(p.x - 31.05, p.z - .47) : Infinity
    const target = proximity < (approach === 1 ? 3.65 : 3.2) ? 1 : 0
    const previous = T.MathUtils.smoothstep(approach, 0, 1)
    const nod = thanks > 2.05 && thanks - dt <= 2.05
    approach=T.MathUtils.clamp(approach+Math.sign(target-approach)*dt*.48,0,1)
    thanks=Math.max(0,thanks-dt)
    const walk=T.MathUtils.smoothstep(approach,0,1)
    body.position.x=32.1-.31*walk
    body.position.z=3.52-.69*walk
    // Footfalls remain audible when the player looks away. The lifted half
    // of each stride ends at phase .5 on approach and 0 when backing up.
    if (p && sound && (previous !== walk || nod)) {
      const d = Math.hypot(p.x - body.position.x, p.z - body.position.z)
      for (const { phase } of legs) {
        const contact = ((walk > previous ? 1.5 : 1) - phase) % 1
        if (walk > previous ? previous < contact && walk >= contact
                            : previous > contact && walk <= contact)
          sound('hoof', d)
      }
      if (nod || (walk === 1 && previous < 1)) sound('snort', proximity)
    }
    if (show && !show(body, 3.5)) return
    for(const {leg,z,phase} of legs){
      const u=(walk+phase)%1
      const lift=Math.max(0,Math.sin(2*PI*u))
      const swing=(.37*Math.cos(2*PI*u))*Math.sin(PI*walk)
      leg.rotation.x=swing
      leg.position.z=z-1.22*sin(swing)
      leg.position.y=1.22*(1-cos(swing))+.078*lift*Math.sin(PI*walk)
    }
    const nuzzle=sin(PI*thanks/3)**2
    const near = p
      ? 1 -
        T.MathUtils.smoothstep(Math.hypot(p.x - 32.1, p.z - 3.52), 3.35, 5.75)
      : 0
    const graze = T.MathUtils.lerp(
      0.5 + 0.5 * sin(0.48 * t),
      0.31 + 0.054 * sin(t * 1.15),
      near
    )
    neck.rotation.x = .27*walk+.26*nuzzle + 1.48 * graze + 0.016 * sin(t * 3)
    neck.rotation.y = T.MathUtils.lerp(0.09 * sin(t), 0.18 - walk*.27 + nuzzle*.12*sin(4*t), near)
    head.rotation.x = 0.93 - 0.64 * graze + 0.026 * sin(4 * t)
    tail.rotation.z =
      0.12 * sin(t * 2) + 0.55 * sin(t * 6) * Math.max(0, cos(t * 0.83)) ** 12
    ears.forEach((ear, i) => {
      ear.rotation.z = (i ? 1 : -1) * (0.18 + 0.21 * sin(t * 1.4 + i))
    })
    eyes.forEach((e) => {
      e.scale.z = 1 - 0.96 * Math.max(0, cos(t * 1.88)) ** 140
      e.parent.rotation.x = PI / 2 - head.rotation.x - neck.rotation.x
    })
  }
  pose.greet=()=>{thanks=3}
  return pose
}
export function hen(scene, onMove) {
  const root = group(scene, 0, 0, 0),
    body = group(root, 0, 0.284, 0),
    head = group(body, 0, 0.175, 0.172)
  shadow(root, 0.46, 0.74)
  const red = 0xad2116,
    straw = 0xc67c2e,
    black = 0x1d2622,
    russet = 0x9e4220
  const rng = random(696)
  const feathers = (t, a) =>
    new T.Color(russet).lerp(
      new T.Color(0xe4a153),
      0.38 + 0.17 * sin(a) + 0.21 * cos(39 * a + t * 3)
    )
  coat(
    body,
    [
      [-0.253, 0.06, 0, 0],
      [-0.149, 0.02, 0.116, 0.126],
      [0, 0, 0.137, 0.145],
      [0.127, 0.012, 0.118, 0.15],
      [0.19, 0.06, 0.076, 0.114],
      [0.23, 0.057, 0, 0],
    ],
    412,
    7800,
    true,
    feathers
  )
  coat(
    body,
    [
      [0.025, 0.088, 0, 0],
      [0.091, 0.118, 0.089, 0.092],
      [0.149, 0.133, 0.085, 0.104],
      [0.207, 0.128, 0.057, 0.086],
      [0.246, 0.089, 0, 0],
    ],
    672,
    3650,
    false,
    feathers
  )
  coat(
    head,
    [
      [-0.081, 0.018, 0, 0],
      [-0.045, 0.025, 0.052, 0.059],
      [0.01, 0.021, 0.063, 0.065],
      [0.05, 0.021, 0.046, 0.039],
      [0.072, 0.022, 0, 0],
    ],
    714,
    1650,
    false,
    feathers
  )
  for (let i = 0; i < 6; i++)
    part(
      head,
      red,
      0,
      0.089,
      -0.052 + i * 0.018,
      0.009,
      0.023 + 0.019 * sin(i * 0.66),
      0.016,
      -0.4
    )
  part(
    head,
    straw,
    0,
    0.01,
    0.083,
    0.026,
    0.066,
    0.022,
    PI / 2,
    new T.ConeGeometry(1, 1, 12)
  )
  const legs = []
  for (const s of [-1, 1]) {
    part(head, red, s * 0.014, -0.047, 0.048, 0.014, 0.036, 0.019, -0.2)
    part(head, straw, s * 0.057, 0.032, 0.019, 0.008, 0.016, 0.016)
    part(head, 0x150e09, s * 0.063, 0.032, 0.019, 0.005, 0.009, 0.009)
    part(head, 0xffffff, s * 0.067, 0.035, 0.02, 0.002, 0.002, 0.002)
    part(body, russet, s * 0.108, 0.008, -0.025, 0.046, 0.09, 0.157, -0.2)
    for (let i = 0; i < 14; i++) {
      const k = i / 13
      part(
        body,
        i % 2 ? black : 0x442619,
        s * 0.081 * k,
        0.146 - 0.044 * k,
        -0.215,
        0.013,
        0.028,
        0.106 + 0.065 * rng(),
        1.15 - k * 0.77
      )
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 12; i++) {
        const u = (i + rng() * 0.5) / 12,
          w = j / 4
        const x = 0.119 + 0.035 * sin(PI * u) + 0.009 * w
        const y = 0.082 - 0.148 * u - 0.019 * (1 - w)
        const z = -0.102 + w * 0.165 + 0.013 * rng()
        part(
          body,
          [0x914318, 0xaf5524, 0xba6428, 0x74361b][Math.floor(rng() * 4)],
          s * x,
          y,
          z,
          0.009,
          0.018,
          0.036 + 0.058 * (1 - w) + 0.01 * rng(),
          -0.4 + u * 0.85
        )
      }
    const leg = group(root, s * 0.052, 0.22, 0)
    legs.push(leg)
    part(leg, russet, 0, -0.028, 0, 0.044, 0.082, 0.043)
    strand(
      leg,
      straw,
      [
        [0, -0.062, 0],
        [0, -0.11, -0.028],
        [0, -0.205, 0.008],
      ],
      0.01
    )
    for (const a of [-1, 0, 1])
      strand(
        leg,
        straw,
        [
          [0, -0.205, 0.008],
          [a * 0.018, -0.207, 0.031],
          [a * 0.039, -0.214, 0.079 - 0.016 * Math.abs(a)],
        ],
        0.005
      )
  }
  batchDetail(body)
  let step = 0
  return (t, dt, p, show) => {
    const rush = p && root.position.distanceTo(p) < 1.55
    const speed = rush
      ? 1.75
      : 0.6 * T.MathUtils.smoothstep(sin(t * 0.83), -0.38, 0.35)
    step += dt * speed
    const a = step / 2.5
    const x = 13.27 + 2.67 * sin(a),
      z = -2.82 + 1.84 * cos(a)
    root.position.set(x, terrain(x, z), z)
    if (p) onMove?.(root.position.distanceTo(p), rush)
    if (show && !show(root, 1.2)) return
    root.rotation.y = Math.atan2(2.67 * cos(a), -1.84 * sin(a))
    const gait = step * 19,
      walk = Math.min(1, speed * 2)
    body.position.y = 0.284 + 0.018 * walk * Math.abs(sin(gait))
    body.rotation.x = (1 - walk) * 1.02 * Math.max(0, sin(6 * t)) ** 2
    head.position.z = 0.174 + 0.024 * sin(gait) * walk
    head.rotation.y = (1 - walk) * 0.43 * sin(3 * t)
    legs.forEach((leg, i) => {
      const u = gait + i * PI
      leg.rotation.x = 0.42 * sin(u) * walk
      leg.position.y = 0.22 + 0.035 * walk * Math.max(0, cos(u))
    })
  }
}
