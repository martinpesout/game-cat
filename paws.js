import * as T from 'three'
import { coat } from './coat.js'

const { sin, cos } = Math
const white = new T.Color(0xffefd7),
  ginger = new T.Color(0xe38a41),
  rust = new T.Color(0x9b4726)
function tabby(t, a) {
  const stripe = Math.max(0, cos(t * 35 + sin(a * 3) * 0.84)) ** 3
  return ginger
    .clone()
    .lerp(rust, 0.7 * stripe)
    .lerp(white, T.MathUtils.smoothstep(t + 0.04 * sin(a * 4), 0.46, 0.57))
}
export function pawModel(firstPerson = false) {
  const paw = new T.Group()
  coat(
    paw,
    [
      ...(firstPerson
        ? [
            [-0.42, -0.19, 0, 0],
            [-0.27, -0.11, 0.048, 0.045],
            [-0.12, -0.018, 0.038, 0.038],
            [-0.059, -0.003, 0.033, 0.034],
          ]
        : [
            [-0.061, 0.035, 0, 0],
            [-0.043, 0.028, 0.032, 0.032],
            [-0.031, 0.018, 0.035, 0.035],
          ]),
      [-0.018, 0.006, 0.031, 0.034],
      [0.013, 0.003, 0.035, 0.031],
      [0.032, 0, 0.041, 0.027],
      [0.052, -0.005, 0.033, 0.021],
      [0.062, -0.007, 0, 0],
    ],
    81,
    10800,
    false,
    (t, a) => tabby(firstPerson ? t * 1.14 : t, a),
  )
  const toe = new T.Group()
  coat(
    toe,
    [
      [-0.024, 0, 0, 0],
      [-0.015, 0.002, 0.011, 0.014],
      [0.006, 0, 0.013, 0.017],
      [0.02, -0.001, 0.009, 0.012],
      [0.025, -0.002, 0, 0],
    ],
    82,
    1250,
    false,
    (t, a) => white.clone().multiplyScalar(0.69 + 0.26 * sin(a) + 0.11 * t),
  )
  for (let i = -1.5; i < 2; i++) {
    const digit = toe.clone()
    digit.position.set(i * 0.019, -0.009, 0.055 - 0.009 * i * i)
    digit.rotation.y = 0.134 * i
    paw.add(digit)
  }
  return paw
}
// The paw crosses the mouse at the end of the fast inward sweep.
export const CONTACT_TIME = 0.19
const SWIPE_END = 0.48
const ease = T.MathUtils.smoothstep

// Bend the foreleg behind the wrist while the toes hook down. Keep a separate
// rest shape per mesh so the skin and its fur always move together.
function wrist(paw) {
  const surfaces = paw.children.filter(child => child.isMesh).map(mesh => {
    mesh.geometry = mesh.geometry.clone()
    const {position, normal} = mesh.geometry.attributes
    const rest = position.array.slice()
    const normals = normal.array.slice()
    const weight = Float32Array.from({length: position.count}, (_, i) =>
      ease(-position.getZ(i), 0.008, 0.058))
    return { position, normal, rest, normals, weight }
  })
  let last = 0
  return angle => {
    if (angle === last) return
    last = angle
    const c = cos(angle), s = sin(angle)
    for (const {position, normal, rest, normals, weight} of surfaces) {
      for (let i=0; i<weight.length; i++) {
        const w = weight[i]
        if (!w) continue
        const j=i*3+1, y=rest[j], z=rest[j+1]+.025
        const a=1+w*(c-1), b=w*s
        position.array[j]=a*y+b*z
        position.array[j+1]=a*z-b*y-.025
        normal.array[j]=a*normals[j]+b*normals[j+1]
        normal.array[j+1]=a*normals[j+1]-b*normals[j]
      }
      position.needsUpdate=normal.needsUpdate=true
    }
  }
}

export function attachPaws(camera) {
  const rig = new T.Group(),
    model = pawModel(true)
  const feet = [model, model.clone()]
  const bend=feet.map(wrist)
  rig.add(...feet)
  rig.rotation.y = Math.PI
  camera.add(rig)
  rig.traverse((node) => node.layers.set(1))
  camera.layers.enable(1)
  let phase=0, motion=0, swipe=SWIPE_END, side=1
  const point=new T.Vector3(), aim=new T.Vector3()
  function track(){
    aim.copy(point).project(camera)
    // Keep the arc within view on portrait screens too.
    const halfHeight=.254*Math.tan(camera.fov*Math.PI/360)
    aim.x=-T.MathUtils.clamp(aim.x,-.62,.62)*halfHeight*camera.aspect
    aim.y=T.MathUtils.clamp(aim.y,-.76,.12)*halfHeight
  }
  function catchMouse(target){
    point.copy(target)
    point.y+=.13
    track()
    side=aim.x>0?1:-1
    swipe=0
  }
  function update(dt, speed, airborne, pitch) {
    const stride = Math.min(1, speed / 1.17)
    motion = T.MathUtils.lerp(motion, stride, 1 - Math.exp(-dt * 13))
    const previous = phase
    phase = (phase + (dt * speed) / (0.6 + 0.1 * stride)) % 1
    if (swipe < CONTACT_TIME) track()
    swipe = Math.min(SWIPE_END, swipe + dt)
    const down = T.MathUtils.smoothstep(-pitch, 0.2, 1.15)
    const width = Math.min(0.114, camera.aspect * 0.108)
    for (const [i, paw] of feet.entries()) {
      const s = i ? 1 : -1
      // Feet bear weight for 61% of the stride and swing low on the return.
      const u = (phase + i * 0.5) % 1
      const swing = Math.max(0, (u - 0.61) / 0.39)
      const reach = airborne
        ? 1
        : motion * (u < 0.61 ? 1 - (2 * u) / 0.61 : -cos(Math.PI * swing))
      const lift = airborne ? 0.82 : motion * sin(Math.PI * swing) ** 2
      const depth = 0.242 + 0.022 * reach + 0.013 * down
      paw.position.set(
        s * (width - 0.006 * reach),
        -0.168 + 0.008 * lift + 0.022 * down + 0.004 * motion,
        depth,
      )
      paw.rotation.order = "XYZ"
      paw.rotation.set(
        -0.065 - 0.085 * lift + 0.018 * reach,
        -s * 0.105,
        s * (0.064 + 0.073 * lift),
      )
      if (s !== side || swipe >= SWIPE_END) {
        bend[i](0)
        continue
      }

      // Lift laterally, rake down across the target, then tuck under the chest.
      // Depth stays nearly constant so the paw never jabs toward the camera.
      const raise=ease(swipe,0,.112)
      const sweep=ease(swipe,.096,.244)
      const curl=ease(swipe,.105,.214)
      const tuck=ease(swipe,.215,.34)
      const release=ease(swipe,.305,SWIPE_END)
      const weight=raise*(1-release)
      const span=Math.min(.135,camera.aspect*.118)
      const x=aim.x+s*(.063+span*(.78-sweep)-.04*tuck)
      const y=aim.y+.092-.074*sweep-.138*tuck
      paw.position.lerp(new T.Vector3(x,y,.228-.014*tuck),weight)
      paw.rotation.set(
        T.MathUtils.lerp(paw.rotation.x,.18+.38*curl,weight),
        T.MathUtils.lerp(paw.rotation.y,-s*(.78+.49*sweep),weight),
        T.MathUtils.lerp(paw.rotation.z,s*(.42-.54*curl),weight),
        'YXZ',
      )
      bend[i](weight*(.57+.39*curl))
    }
    // The two front paws touch down half a stride apart.
    return !airborne && (phase < previous || (previous < 0.5 && phase >= 0.5))
  }
  return { update, catchMouse, rig }
}
