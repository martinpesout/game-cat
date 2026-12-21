import * as T from 'three'
import { random } from './world.js'
import { hatch, sluice, flourBend } from './mill-story.js'

// The little tracks turn away from the bank and disappear under the sill.
const route = new T.CatmullRomCurve3(
  [
    [sluice.x - 0.65, sluice.z + 0.13],
    [15.55, 1.12],
    [flourBend.x, flourBend.z],
    [13.35, 1.48],
    [11.99, 1.78],
    [hatch.x + 0.08, 2.24],
    [hatch.x, 2.77],
  ].map(([x, z]) => new T.Vector3(x, 0, z))
)
const trail = route.getSpacedPoints(32)
export function trimMillGrass(meadow) {
  for (const tuft of meadow) {
    const [x, z] = tuft
    if (x < 10.5 || x > 17.6 || z < 0) continue
    const distance = Math.min(...trail.map((p) => Math.hypot(x - p.x, z - p.z)))
    tuft[2] *= T.MathUtils.smoothstep(distance, 0.21, 0.56)
  }
}

export function millEntry(scene, wood) {
  const rand = random(9127)
  function paint(width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas.getContext('2d')
  }
  function panel(ctx, w, h, x, y, z, floor = false) {
    const map = new T.CanvasTexture(ctx.canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const plane = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: floor, depthWrite: !floor })
    )
    plane.position.set(x, y, z)
    if (floor) plane.rotation.x = -Math.PI / 2
    else plane.rotation.y = Math.PI
    scene.add(plane)
    return plane
  }
  // Light on the floorboards recedes into a dark, timber-lined passage.
  const room = paint(320, 192)
  room.fillStyle = '#21140f'
  room.fillRect(0, 0, 320, 192)
  const glow = room.createRadialGradient(174, 157, 2, 174, 157, 166)
  glow.addColorStop(0, '#ffd989')
  glow.addColorStop(0.24, '#c28242')
  glow.addColorStop(1, '#21140f')
  room.fillStyle = glow
  room.fillRect(0, 0, 320, 192)
  for (const y of [145, 153, 167, 190]) {
    room.fillStyle = '#34160488'
    room.fillRect(0, y, 320, 2)
  }
  for (const x of [0, 280]) {
    room.fillStyle = '#150c08bb'
    room.fillRect(x, 0, 40, 180)
  }
  panel(room, 0.73, 0.407, hatch.x, 0.207, hatch.z - 0.013)
  const shutter = new T.Mesh(new T.BoxGeometry(0.676, 0.406, 0.047), wood)
  shutter.position.set(hatch.x, 0.21, hatch.z - 0.055)
  scene.add(shutter)
  const dust = paint(1536, 576)
  dust.scale(240, 240)
  dust.translate(-10.95, -0.47)
  for (const [i, p] of trail.entries()) {
    const tangent = route.getTangentAt(i / (trail.length - 1))
    const angle = Math.atan2(tangent.z, tangent.x)
    dust.save()
    dust.translate(p.x, p.z)
    dust.rotate(angle)
    for (let k = 0; k < 200; k++) {
      const radius = 0.24 * rand() ** 1.7
      const a = rand() * Math.PI * 2
      dust.fillStyle = 'rgba(255,232,179,' + rand() * 0.45 + ')'
      dust.fillRect(Math.cos(a) * radius, Math.sin(a) * radius, 0.009, 0.009)
    }
    dust.translate(0, i % 2 ? 0.048 : -0.048)
    dust.fillStyle = 'rgba(255,239,196,.92)'
    function pad(x, y, r) {
      dust.beginPath()
      dust.ellipse(x, y, r, r * 0.79, 0, 0, Math.PI * 2)
      dust.fill()
    }
    pad(-0.015, 0, 0.033)
    for (let j = -1; j <= 1; j++)
      pad(0.029 - 0.009 * Math.abs(j), j * 0.025, 0.013)
    dust.restore()
  }
  const tracks = panel(dust, 6.4, 2.4, 14.15, 0.011, 1.67, true)
  return (open, dt) => {
    shutter.position.y = T.MathUtils.damp(
      shutter.position.y,
      open ? 0.66 : 0.21,
      5,
      dt
    )
    shutter.visible = shutter.position.y < 0.61
    tracks.visible = open
  }
}
