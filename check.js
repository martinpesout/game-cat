import {coop,inCoop} from './coop.js'
import { boxes, route, cottages } from './world.js'
import { strict as assert } from 'node:assert'
import { statSync } from 'node:fs'
assert.equal(statSync('assets/gi.bin').size, 3 * (144 * 240 + 12 * 20 * 18))
let last = [-1.85, 13.55],
  sum = 0
for (let [x, z] of route) {
  const [a, b] = last
  sum += Math.hypot(x - a, z - b)
  for (let i = 0; i < 101; i++) {
    const hit = boxes.find(
      (o) =>
        o.solid &&
        o.h > 0.35 &&
        o.y - o.h / 2 < 0.34 &&
        Math.abs(a + ((x - a) * i) / 100 - o.x) < o.w / 2 + 0.125 &&
        Math.abs(b + ((z - b) * i) / 100 - o.z) < o.d / 2 + 0.125
    )
    if (hit) {
      console.log(last, [x, z], hit.mat, hit.x, hit.z)
      process.exitCode = 1
      break
    }
  }
  last = [x, z]
}
console.log(route.length, 'stops,', Math.round(sum), 'm')

// Drive the same collisions and gravity as the player, jumping on approach.
import * as T from 'three'
import { advance } from './physics.js'
const p = new T.Vector3(-1.85, 0, 13.55)
let vy = 0,
  jumps = 0
for (const [x, z] of route) {
  const v = new T.Vector3(x - p.x, 0, z - p.z).normalize().multiplyScalar(1.17)
  let elapsed = 0,
    grounded = true
  while (Math.hypot(x - p.x, z - p.z) > 0.01) {
    if (
      grounded &&
      [7, -1, -9].some((h) => Math.abs(p.z - h) < 0.52 && (p.z - h) * v.z < 0)
    ) {
      vy = 4.05
      jumps++
    }
    const result = advance(p, v, vy, 1 / 120)
    grounded = result.floor
    vy = result.vy
    assert.ok(++elapsed < 1500, 'Blocked on way to ' + [x, z])
  }
}
assert.equal(jumps, 3)
console.log('Reached the finish with', jumps, 'jumps')

// Exercise the articulated model through a stride, leap and stop.
import { createMouse } from './mouse.js'
const mouse = createMouse()
for (let i = 0; i < 120; i++) {
  const jump = i >= 40 && i < 80 ? Math.sin(((i - 40) * Math.PI) / 40) : 0
  mouse.animate(i / 60, 1 / 60, i < 85 ? 3.1 / 60 : 0, jump)
  mouse.root.updateMatrixWorld(true)
  mouse.root.traverse((node) =>
    assert.ok(node.matrixWorld.elements.every(Number.isFinite))
  )
}
mouse.root.traverse((node) => {
  if (node.geometry)
    assert.ok(node.geometry.attributes.position.array.every(Number.isFinite))
})
console.log('Mouse animation passed')

import { createChick } from './chick.js'
import { plantGarden } from './plants.js'
const chick = createChick()
const start = chick.root.position.clone()
for (let i = 0; i <= 420; i++) {
  chick.update(i / 30)
  chick.root.updateMatrixWorld(true)
  chick.root.traverse((node) =>
    assert.ok(node.matrixWorld.elements.every(Number.isFinite))
  )
  assert.ok(chick.root.position.x > 0.8 && chick.root.position.x < 1.9)
  assert.ok(chick.root.position.z > 11.2 && chick.root.position.z < 11.7)
}
assert.ok(start.distanceTo(chick.root.position) < 1e-6)
import { villageGrove } from './grove.js'
{
  let branches = 0,
    sprays = 0
  const roots = villageGrove(
    (a, b) => {
      assert.ok(b.y > a.y)
      branches++
    },
    (key, p) => {
      assert.ok(p.y > 0)
      sprays++
    }
  )
  assert.ok(roots.length > 30 && branches > roots.length * 20)
  assert.ok(sprays > roots.length * 40 && sprays < 5000)
  for (const p of roots) {
    assert.ok(Math.abs(p.x) > 12 || Math.abs(p.z) > 18)
    for (const [x, z] of cottages)
      assert.ok(Math.abs(p.x - x) > 6 || Math.abs(p.z - z) > 5)
  }
  console.log('Village grove, roof clearance and canopy budget passed')
}
const gardenScene = new T.Scene()
const plants = plantGarden(gardenScene, () => new T.MeshStandardMaterial())
plants.meadow([[1, 2, 0.14, 0.8, 0.42]])
plants.update(1)
gardenScene.traverse((mesh) => {
  if (!mesh.isMesh) return
  if (mesh.isInstancedMesh) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
  assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite))
})
console.log('Chick foraging loop and plant batches passed')

import { butterflies } from './butterflies.js'
const clearing = new T.Scene()
const flock = butterflies(clearing, new T.Texture())
assert.equal(clearing.children.length, 9)
for (let step = 0; step < 600; step++) {
  flock.update(step / 30)
  for (const insect of clearing.children) {
    assert.ok(insect.position.y > 0.3)
    for (const hedge of [7, -1, -9])
      assert.ok(Math.abs(insect.position.z - hedge) > 0.8)
  }
}
console.log('Butterfly flight paths passed')

import { createBrood } from './chick.js'
const birds = [chick, createChick()]
const brood = createBrood(birds)
for (const bird of birds) {
  brood.reset()
  const start = bird.root.position.clone()
  const cat = start.clone().add(new T.Vector3(0, 0, 1.3))
  let high = 0
  for (let i = 0; i < 90; i++) {
    brood.update(i / 60, 1 / 60, cat, 1.17)
    high = Math.max(high, bird.root.position.y)
  }
  assert.ok(high > 0.48)
  assert.ok(bird.root.position.y < 0.02)
  assert.ok(bird.root.position.distanceTo(cat) > 2)
}
console.log('Both chicks flutter away and land')

import { hidingPose, buildHideaways } from './hideaways.js'
import { attachPaws } from './paws.js'
import { kitten } from './kitten.js'
const catModel = kitten()
catModel.animate(1)
catModel.root.updateMatrixWorld(true)
catModel.root.traverse((node) =>
  assert.ok(node.matrixWorld.elements.every(Number.isFinite))
)
const camera = new T.PerspectiveCamera(67, 1.6, 0.035, 80)
const paws = attachPaws(camera)
paws.update(0, 0, false, 0)
const initial = paws.rig.children.map((p) => p.position.clone())
paws.catchMouse(new T.Vector3(0.05, -0.36, -0.75))
paws.update(0.14, 0, false, 0)
assert.ok(paws.rig.children[0].position.y > initial[0].y + 0.02)
assert.ok(paws.rig.children[1].position.equals(initial[1]))
paws.update(0.4, 0, false, 0)
assert.ok(paws.rig.children[0].position.equals(initial[0]))
assert.ok(statSync('assets/pawsteps.mp3').size > 0)
assert.ok(statSync('assets/puzzle-win.mp3').size > 0)
for (const clip of ['mill-bridge', 'gear-taps', 'gear-mesh', 'gear-drive', 'grain-shift', 'grain-pour', 'hazelnut'])
  assert.ok(statSync('assets/' + clip + '.mp3').size > 0)
function contacts(speed, airborne = false) {
  const feet = attachPaws(camera)
  let count = 0
  for (let i = 0; i < 180; i++)
    if (feet.update(1 / 60, speed, airborne, 0)) count++
  return count
}
assert.equal(contacts(0), 0)
assert.equal(contacts(2.12, true), 0)
assert.equal(contacts(0.52), 4)
assert.equal(contacts(1.17), 10)
assert.equal(contacts(2.12), 18)
console.log('Kitten, paw swipe and footfall cadence passed')

import { soundtrack, nextSong, gardenSounds } from './music.js'
const player = {
  src: 'assets/autumn-whispers.mp3',
  currentTime: 0,
  duration: 240,
  paused: true,
  async play() {
    this.paused = false
  },
  pause() {
    this.paused = true
  },
}
const loftPlayer = { ...player, src: 'assets/misty-village-paths.mp3' }
const millPlayer = { ...player, src: 'assets/little-tracks-in-the-old-mill.mp3' }
assert.ok(statSync(millPlayer.src).size > 3000000)
const songs = soundtrack(player, loftPlayer, millPlayer, () => 0)
for (const name of ['autumn-whispers', 'morning-mist', 'chase', 'chase-2'])
  assert.ok(statSync('assets/' + name + '.mp3').size > 3000000)
assert.ok(statSync('assets/light-rain.mp3').size > 600000)
for (const previous of [0, 1, 2, 3]) {
  for (const t of [0, 30, 55, 80]) {
    for (const draw of [0, 0.22, 0.23, 0.99]) {
      const next = nextSong(previous, t, () => draw)
      assert.notEqual(next, previous)
      if (rainAt(t) > 0) assert.equal(next, previous === 1 ? 0 : 1)
    }
  }
}
assert.equal(nextSong(2, 55, () => 0.8), 0)
assert.equal(nextSong(2, 55, () => 0.1), 3)
songs.play()
assert.equal(player.volume, 0)
player.currentTime = 2
songs.update(2000)
assert.equal(player.volume, 0.1)
player.currentTime = 237.5
songs.update(237500, 30)
assert.equal(player.volume, 0.1)
assert.equal(player.src, 'assets/autumn-whispers.mp3')
player.pause()
player.onended()
songs.update(240000, 55)
songs.update(250000, 55)
songs.blend(1)
songs.update(310000, 55)
songs.blend(0)
songs.update(311000, 55)
songs.pause()
songs.play()
songs.update(320000, 55)
songs.update(329999, 55)
assert.ok(player.paused)
songs.update(330000, 30)
assert.equal(player.src, 'assets/morning-mist.mp3')
assert.ok(!player.paused)
for (const file of ['assets/chase.mp3', 'assets/chase-2.mp3']) {
  player.pause()
  player.onended()
  songs.update(0, 30)
  songs.update(20000, 55)
  assert.equal(player.src, file)
  assert.equal(player.paused, false)
}
assert.ok(statSync(loftPlayer.src).size > 3000000)
songs.blend(0.5)
assert.ok(!player.paused && !loftPlayer.paused)
songs.blend(1)
assert.ok(player.paused && !loftPlayer.paused)
songs.pause()
assert.ok(player.paused && loftPlayer.paused)
songs.play()
assert.ok(player.paused && !loftPlayer.paused)
songs.blend(0)
assert.ok(!player.paused && loftPlayer.paused)
songs.pause()
player.onended()
assert.equal(player.paused, true)
songs.restart()
assert.equal(player.src, 'assets/autumn-whispers.mp3')
player.currentTime = 10
songs.play()
songs.inMill(true, 0)
songs.update(700)
assert.ok(!player.paused && !millPlayer.paused && loftPlayer.paused)
assert.equal(player.volume, 0.1)
assert.equal(millPlayer.volume, 0.135)
songs.update(1400)
assert.ok(player.paused && !millPlayer.paused)
songs.journal(true, 1400)
songs.update(1850)
assert.equal(millPlayer.volume, 0.27 * 0.75)
songs.duck(true)
assert.ok(millPlayer.volume < 0.06)
songs.duck(false)
songs.journal(false, 1850)
songs.update(2300)
songs.pause()
assert.ok(millPlayer.paused)
songs.restart(true)
songs.play()
assert.ok(player.paused && loftPlayer.paused && !millPlayer.paused)
songs.inMill(false, 2300)
songs.update(3700)
songs.update(3800)
assert.ok(!player.paused && loftPlayer.paused && millPlayer.paused)
songs.pause()
console.log('Music rotation, mill crossfades, ducking and restart passed')

{
  const original = globalThis.Audio
  const clips = {}
  globalThis.Audio = class {
    constructor(src) { clips[src] = this }
    async play() { this.paused = false }
    pause() { this.paused = true }
  }
  const param = () => ({ setTargetAtTime(value) { this.value = value } })
  const node = () => ({
    connect(next) { this.next = next; return next },
    gain: param(), frequency: param(), pan: param(),
  })
  try {
    const sounds = gardenSounds({
      createGain: node, createBiquadFilter: node, createStereoPanner: node,
      createMediaElementSource: clip => (clip.output = node()),
      destination: node(), currentTime: 0,
    })
    const rain = clips['assets/light-rain.mp3']
    const roof = rain.output.next
    const gain = roof.next.gain
    sounds.play(0, null, 0, 0)
    assert.ok(rain.loop && !rain.paused)
    assert.equal(gain.value, 0)
    sounds.move(0, null, 0, 30)
    assert.ok(gain.value > 0.3)
    const open = roof.frequency.value
    sounds.move(-19, null, 0, 30)
    assert.ok(gain.value > 0 && gain.value < 0.1 && roof.frequency.value < open)
    sounds.move(0, null, 0, 55)
    assert.equal(gain.value, 0)
    sounds.pause()
    assert.ok(Object.values(clips).every(clip => clip.paused))
  } finally {
    if (original) globalThis.Audio = original
    else delete globalThis.Audio
  }
  console.log('Rain follows weather, shelter and ambience pause passed')
}

const visitor = new T.Vector3(-4.95, 0, -11.54)
for (const direction of [-1, 1]) {
  for (let i = 0; i < 720; i++)
    advance(visitor, { x: 0, z: direction * 1.17 }, 0, 1 / 120)
  assert.ok(direction < 0 ? visitor.z < -18 : visitor.z > -12)
}
visitor.set(-2.55, 0, -20.24)
let jumpVelocity = 4.05
for (let i = 0; i < 120; i++) {
  jumpVelocity = advance(visitor, { x: 0, z: 0 }, jumpVelocity, 1 / 120).vy
  assert.ok(visitor.y + 0.46 < 0.746)
}
assert.equal(visitor.y, 0)
console.log('Cottage entrance, return and table clearance passed')

import { portrait, orbitPath } from './orbit.js'
const spot = new T.Vector3(-1.85, 0, 13.55)
for (const seated of [true, false]) {
  const pose = portrait(camera, catModel, spot, -0.48, seated, false)
  pose(0)
  const initialCamera = camera.position.clone()
  for (const t of [0.4, 0.9, 3, 6, 9]) {
    pose(t)
    catModel.root.updateMatrixWorld(true)
    assert.ok(camera.position.distanceTo(initialCamera) > 0.1)
    assert.ok(catModel.root.position.equals(spot))
    catModel.root.traverse((node) =>
      assert.ok(node.matrixWorld.elements.every(Number.isFinite))
    )
  }
}
const wallView = orbitPath(new T.Vector3(-4.95, 0, -21.3), 0, 1.6)
for (let t = 0; t < 20; t += 0.1)
  assert.ok(-21.3 + 1.06 * Math.cos(wallView(t)) > -21.7)
assert.ok(statSync('assets/squeak.mp3').size > 0)
console.log(
  'Seated and standing orbits, cottage wall clearance and mouse sound passed'
)

const mouth = catModel.root.getObjectByName('mouth')
const tongue = catModel.root.getObjectByName('tongue')
catModel.animate(0, 1, 0, true, 1)
assert.ok(mouth.visible && tongue.visible)
const meowLength = tongue.scale.z
catModel.animate(0, 1, 0, true, 0, 0.67)
assert.ok(mouth.visible && tongue.scale.z > meowLength)
for (const wash of [1.7, 2.35, 3.2]) {
  catModel.animate(0, 1, 0, true, 0, wash)
  assert.ok(!mouth.visible && !tongue.visible)
  catModel.root.updateMatrixWorld(true)
  catModel.root.traverse((node) => {
    assert.ok(node.matrixWorld.elements.every(Number.isFinite))
    if (node.morphTargetInfluences)
      assert.ok(
        node.morphTargetInfluences.every((value) => value >= 0 && value <= 1)
      )
  })
}
console.log('Meowing, licking and face washing passed')

import {
  atLadder,
  cottageLoft,
  gardenLoft,
  climbPose,
  baleHeight,
} from './loft.js'
const { deck, base, landing } = cottageLoft
const explorer = new T.Vector3(-4.95, 0, -18.96)
function walkFor(seconds, x, z, vertical = 0) {
  for (let i = 0; i < seconds * 120; i++)
    vertical = advance(explorer, { x, z }, vertical, 1 / 120).vy
}
walkFor(1.2, -1.17, 0)
assert.ok(atLadder(explorer))
for (let i = 0; i <= 100; i++) {
  climbPose(explorer, i / 100, base, landing, cottageLoft)
  assert.ok(
    !boxes.some(
      (b) =>
        b.mat === 'wood' &&
        Math.abs(explorer.x - b.x) < b.w / 2 &&
        Math.abs(explorer.y + 0.39 - b.y) < b.h / 2 &&
        Math.abs(explorer.z - b.z) < b.d / 2
    )
  )
}
assert.ok(explorer.distanceTo(landing) < 1e-6 && atLadder(explorer))
walkFor(1, -1, 0)
assert.ok(explorer.x > -6.5 && explorer.y === deck)
explorer.copy(landing)
walkFor(1, 0, -1.44)
assert.ok(!atLadder(explorer))
walkFor(3, 1.3, 0)
assert.ok(explorer.x > -2.2 && explorer.y === deck)
explorer.set(-5.3, deck, -19.44)
walkFor(1, 0, -0.8, 4.05)
assert.ok(Math.abs(explorer.y - deck - baleHeight) < 1e-6)
climbPose(explorer, 0, base, landing, cottageLoft)
walkFor(0.1, 0, 0)
assert.ok(atLadder(explorer) && explorer.y === 0)
console.log(
  'Ladder access, open hatch, attic passage, straw jump and return passed'
)
explorer.set(-5.96, 0, -4)
walkFor(0.8, -1, 0)
assert.equal(atLadder(explorer), gardenLoft)
for (let i = 0; i <= 100; i++) {
  climbPose(explorer, i / 100, gardenLoft.base, gardenLoft.landing, gardenLoft)
  if (explorer.x < -8.88) assert.ok(explorer.y > 1.2)
}
assert.equal(atLadder(explorer), gardenLoft)
walkFor(2, -1, 0)
assert.ok(explorer.x < -12.4 && explorer.y === gardenLoft.deck)
walkFor(2, 1, 0)
assert.equal(atLadder(explorer), gardenLoft)
climbPose(explorer, 0, gardenLoft.base, gardenLoft.landing, gardenLoft)
walkFor(0.5, 1, 0)
assert.ok(explorer.x > -6.3 && explorer.y === 0)
assert.ok(statSync('assets/creak.mp3').size > 70000)
console.log('Garden ladder, fence clearance, neighbour loft and return passed')

import { pit, pitDistance, fireVolume } from './pit.js?stone'
import { firePit } from './fire.js?ember'
const fireside = new T.Scene()
const burn = firePit(fireside, Array(18).fill(new T.Texture()))
burn(0)
const light = fireside.getObjectByProperty('isPointLight', true)
const startLight = light.intensity
burn(0.35)
assert.notEqual(light.intensity, startLight)
assert.ok(statSync('assets/fire.mp3').size > 0)
assert.equal(fireVolume(4.8), 0)
assert.ok(fireVolume(1) > fireVolume(3) && fireVolume(3) > 0)
for (const jump of [0, 4.05]) {
  explorer.set(pit.x, 0, pit.z + 1.4)
  walkFor(1, 0, -2.12, jump)
  assert.ok(pitDistance(explorer.x, explorer.z) >= pit.radius + 0.18)
  assert.ok(explorer.z < pit.z + 0.65)
}
console.log(
  'Fire animation, approach distance, collision and sound falloff passed'
)

import { rescue, mouseMind } from './adventure.js'
import { playthings } from './playthings.js'
import { cottageRoute } from './world.js'
{
  const scene = new T.Scene()
  const toys = playthings(scene, {}, {})
  const quest = rescue(scene, () => {})
  const mind = mouseMind()
  const cat = new T.Vector3()
  const dt = 1 / 60
  const tick = (speed = 0) => quest.update(1, dt, cat, speed, () => {})
  quest.start()
  quest.call(cat)
  assert.ok(!quest.called)
  cat.copy(quest.p)
  tick(2)
  assert.ok(quest.scared)
  for (let i = 0; i < 60; i++) tick()
  quest.call(cat)
  assert.ok(quest.called)
  cat.set(0, 0, 0)
  const waiting = quest.p.clone()
  tick()
  assert.ok(waiting.equals(quest.p))
  let rescued = 0
  for (let i = 0; i < 620; i++) {
    cat.copy(quest.p)
    if (tick(1)) rescued++
  }
  assert.equal(rescued, 1)
  assert.ok(!quest.active && inCoop(quest.p))
  quest.reset()
  assert.ok(quest.p.equals(waiting) && !quest.called)
  const catches = (stops) =>
    stops.filter(([, , kind]) => ['leaves', 'shy', 'mouse'].includes(kind))
      .length
  assert.equal(catches(route), 12)
  assert.equal(catches(cottageRoute), 4)
  for (const stop of route.filter((s) => s[2] === 'leaves')) {
    mind.reset(stop, toys.piles)
    cat.copy(mind.anchor)
    cat.z += 0.85
    for (let i = 0; i < 80; i++) mind.react(mind.anchor, cat, 0, dt)
    assert.ok(mind.hidden && mind.peek && !mind.ready)
    const heap = toys.nearest(cat, 0)
    assert.ok(heap.leaves)
    toys.strike(heap, cat, 0)
    toys.update(0.5)
    assert.ok(!mind.hidden && mind.ready)
  }
  for (const stop of route.filter((s) => s[2] === 'shy')) {
    mind.reset(stop, toys.piles)
    cat.copy(mind.anchor)
    cat.z += 1.3
    mind.react(mind.anchor, cat, 0.52, dt)
    assert.ok(mind.ready && !mind.detour)
    mind.react(mind.anchor, cat, 2, dt)
    assert.ok(mind.startled && !mind.ready)
    const escaped = mind.target.clone()
    cat.copy(escaped)
    cat.z += 1.6
    for (let i = 0; i < 100; i++) mind.react(escaped, cat, 0, dt)
    assert.ok(mind.ready && !mind.startled)
  }
  const fruit = scene.children.find(
    (child) => child.isInstancedMesh && child.geometry.type === 'SphereGeometry'
  )
  const applePosition = new T.Matrix4()
  fruit.getMatrixAt(0, applePosition)
  cat.setFromMatrixPosition(applePosition)
  const apple = toys.nearest(cat, 0)
  assert.ok(apple && !apple.leaves && !apple.yarn)
  toys.strike(apple, cat, 0)
  toys.update(0.1)
  assert.ok(apple.p.distanceTo(apple.origin) > 0.01)
  const wool = toys.wool
  cat.copy(wool.p)
  cat.x -= 0.6
  assert.equal(toys.nearest(cat, -Math.PI / 2), wool)
  toys.strike(wool, cat, -Math.PI / 2)
  toys.update(0.38)
  assert.ok(wool.v.x < 0 && wool.p.x <= -1.156)
  toys.update(2)
  assert.equal(wool.v.length(), 0)
  toys.reset()
  assert.ok(wool.p.equals(wool.origin) && toys.piles.every((p) => !p.opened))
  console.log('Rescue, hiding, stealth, escape, wool bounce and restart passed')
}

import { profiles, progress } from './profiles.js'
{
  const data = new Map()
  const storage = () => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  })
  const load = () =>
    profiles(storage, () => assert.fail('Unexpected storage failure'))
  const first = load()
  assert.ok(first.current.guest)
  assert.ok(!first.name('Host'))
  const rescueSave = {
    index: 1,
    points: 1,
    pose: [-2, 0, 11, 0.42, -0.08],
    chick: { called: true, x: -2.3, z: 11.2 },
  }
  first.save(rescueSave)
  assert.equal(first.current.save, undefined)
  assert.equal(data.size, 0)
  assert.ok(first.name('Bára'))
  assert.ok(first.name('Beruška', true))
  first.save(rescueSave)
  assert.ok(!first.name(' beruška '))
  assert.ok(first.name('Veverka'))
  assert.equal(first.current.save, undefined)
  first.save({
    index: 2,
    points: 0,
    pose: [-6, 3.14, -17.56, 0, 0],
  })
  const second = load()
  assert.ok(second.current.guest)
  const before = [...data.values()]
  second.save(rescueSave)
  assert.deepEqual([...data.values()], before)
  assert.ok(!before[0].includes('Host'))
  second.select(2)
  assert.equal(second.current.name, 'Veverka')
  assert.match(progress(second.current), /Půda/)
  second.select(1)
  assert.deepEqual(second.current.save, rescueSave)
  assert.match(progress(second.current), /kurníku/)
  const q = rescue(new T.Scene(), () => {})
  q.start(second.current.save.chick)
  assert.ok(q.active && q.called && q.p.x === -2.3)
  q.complete()
  assert.ok(!q.active && inCoop(q.p))
  second.save({
    index: route.length,
    points: 13,
    pose: [-6, 0, -19, 0, 0],
  })
  assert.ok(load().players[1].won)
  assert.match(progress(load().players[1]), /Dobrodružství 2 \/ 8/)
  for(let i=0;i<3;i++)collect(second.current,'nuts',i)
  second.save(second.current.save)
  assert.doesNotMatch(progress(load().players[1]), /Dohráno/)
  for(let i=0;i<4;i++)collect(second.current,'nest',i)
  second.current.album.millStep = 5
  second.current.album.birds = 37
  for (let i = 0; i < 5; i++) collect(second.current, 'concert', i)
  second.save(second.current.save)
  assert.equal(load().players[1].album.birds, 37)
  assert.match(progress(load().players[1]), /6 \/ 8/)
  second.current.album.shoeStep=7
  second.current.album.frogCount=5
  second.save(second.current.save)
  assert.match(progress(load().players[1]), /Dohráno/)
  let conflict = false
  const older = profiles(storage, () => {
    conflict = true
  })
  older.select(1)
  second.select(2)
  second.name('Veveruška', true)
  older.save(rescueSave)
  assert.ok(
    conflict && load().players[1].won && load().players[2].name === 'Veveruška'
  )
  let warning = false
  const temporary = profiles(
    () => {
      throw Error('Storage disabled')
    },
    () => {
      warning = true
    }
  )
  assert.ok(warning && temporary.name('Mína'))
  console.log(
    'Guest without writes, separate profiles, reload, chick, attic, completion and storage fallback passed'
  )
}

import {
  lane,
  gateZ,
  hideaways,
  nearbyHideaway,
  hideawayClearance,
  inHideaway,
  puddles,
  hives,
  terrain,
  river,
  bed,
  resting,
} from './country.js'
import { furnishings, inPuddle } from './play.js'
import { beeVolume, brookVolume, henVolume, windVolume } from './foley.js'
import { rainAt, cloudMap, clearingAt } from './weather.js'
for (const file of ['bees', 'brook', 'splash', 'hen', 'hoofsteps', 'horse-snort', 'spruce-wind', 'frog-croak'])
  assert.ok(statSync('assets/' + file + '.mp3').size > 0)
assert.equal(windVolume({x:31,z:0}),0)
assert.ok(windVolume({x:45,z:2.6}) > windVolume({x:45,z:-4}))
assert.ok(windVolume({x:64,z:0}) > windVolume({x:53,z:0}))
assert.ok(windVolume({x:57,z:-3.85}) < windVolume({x:57,z:0}))
assert.equal(henVolume(1), 1)
assert.ok(henVolume(2) > henVolume(5))
assert.equal(henVolume(7), 0)
for (const [x, z] of hives) {
  assert.ok(beeVolume({ x, z: z + 1 }) > beeVolume({ x, z: z + 4 }))
  assert.equal(beeVolume({ x, z: z + 8 }), 0)
}
assert.equal(brookVolume({ x: 0, z: 0 }), 0)
assert.ok(
  brookVolume({ x: river(-2), z: -2 }) >
    brookVolume({ x: river(-2) + 3, z: -2 })
)
assert.equal(rainAt(0), 0)
assert.ok(rainAt(30) > 0.99)
assert.equal(cloudMap().image.data.length, 256 * 256)
let clearSeconds = 0
for (let frame = 1; frame <= 300 * 30; frame++) {
  const t = frame / 30
  const clear = clearingAt(t)
  assert.equal(clear * rainAt(t), 0)
  assert.ok(Math.abs(clear - clearingAt(t - 1 / 30)) < 0.011)
  if (clear === 1) clearSeconds += 1 / 30
}
assert.ok(clearSeconds > 20 && clearSeconds < 90)
console.log(
  'Hive and brook sound falloff, splash recording and autumn weather passed'
)
import { underRoof } from './hay-shelter.js'
import { hen, horse } from './farm.js'
{
  const cat = new T.Vector3(7, 0, gateZ)
  function walkTo(x, z) {
    const origin = cat.clone()
    for (let i = 0; i < 520; i++) {
      const velocity = new T.Vector3(x - cat.x, 0, z - cat.z)
      if (velocity.length() < 0.015) return
      advance(cat, velocity.setLength(1.8), 0, 1 / 120)
    }
    assert.fail(
      'Blocked from ' +
        origin.toArray() +
        ' towards ' +
        [x, z] +
        ' at ' +
        cat.toArray()
    )
  }
  for (let x = 8; x <= 70; x++) walkTo(x, lane(x))
  for (let x = 69; x >= 67; x--) walkTo(x, lane(x))
  for (const {approach:{x,z}} of [...stations].reverse()) walkTo(x,z)
  walkTo(56.7,2.85)
  walkTo(57,lane(57))
  walkTo(57.5, -1.5)
  walkTo(57.5, -3.55)
  assert.ok(underRoof(cat.x, cat.z))
  walkTo(57.5, -1.5)
  walkTo(57, lane(57))
  for (let x = 56; x >= 45; x--) walkTo(x, lane(x))
  walkTo(45, 1.8)
  walkTo(45, lane(45))
  walkTo(44.25, -5.8)
  walkTo(45, lane(45))
  for (let x = 44; x >= 26; x--) walkTo(x, lane(x))
  walkTo(26, -3)
  walkTo(26, -5.5)
  let rang = false
  const scene = new T.Scene()
  const props = furnishings(
    scene,
    () => {},
    { lace: new T.MeshStandardMaterial(), glaze: new T.MeshStandardMaterial() },
    {
      ring() {
        rang = true
      },
    }
  )
  const bell = props.nearest(cat, 0)
  assert.equal(bell.name, 'bell')
  bell.hit()
  assert.ok(rang)
  walkTo(26, -3)
  walkTo(26, lane(26))
  for (let x = 25; x >= 7; x--) walkTo(x, lane(x))
  for (const sign of [-1, 1]) {
    cat.set(9 - sign, 0, -5.2)
    for (let i = 0; i < 170; i++)
      advance(cat, { x: 2 * sign, z: 0 }, 0, 1 / 120)
    assert.ok((9 - cat.x) * sign > 0.36)
  }
  cat.set(17, 0, 1)
  for (let i = 0; i < 240; i++) advance(cat, { x: 2, z: 0 }, 0, 1 / 120)
  assert.ok(cat.x < river(1) - 1.31)
  for (const [x, y, z, w, d, , , side] of hideaways) {
    if(y===0){
      assert.equal(hideawayClearance(x,z),0)
      assert.equal(hideawayClearance(x+w,z+d),0)
      assert.ok(hideawayClearance(x+.7,z)>.25)
    }
    cat.set(x, y, z)
    assert.ok(inHideaway(cat))
    const approach = side ? {x, y, z:z+.77*side} : {x:coop.x,y:.09,z:coop.z}
    assert.equal(nearbyHideaway(approach, side < 0 ? Math.PI : 0), hideaways.findIndex(h=>h[0]===x))
    advance(cat, { x: 0, z: 0 }, 0, 1 / 120)
    assert.equal(cat.y, y)
  }
  const responses = buildHideaways(scene, () => {}, { track() {} })
  assert.equal(responses.length, 5)
  for (const [i, [x, y, z, , , , , side]] of hideaways.entries()) {
    const start = side ? new T.Vector3(x, y, z + side * .8) : new T.Vector3(coop.x, .09, coop.z)
    const safe = start.clone()
    const cam = new T.PerspectiveCamera()
    for (const still of [false, true]) {
      let contacts = 0
      const pose = hidingPose(i, cam, catModel, start, still, responses[i], () => contacts++)
      pose(0, 0)
      assert.equal(contacts, still ? 1 : 0)
      pose(1.4, 0)
      const lowered = catModel.head.position.y
      pose(3, 0)
      pose(6, 0)
      assert.equal(contacts, 1)
      if (!still) assert.ok(catModel.head.position.y > lowered + .15)
      assert.ok(cam.quaternion.toArray().every(Number.isFinite))
      assert.ok(start.equals(safe))
      assert.equal(catModel.root.position.x, x)
      assert.equal(catModel.root.position.z, z)
    }
  }
  assert.equal(nearbyHideaway({ x: coop.x, y: 0, z: coop.z - .6 }, Math.PI), -1)
  assert.equal(hideawayIndex({ x: 15, y: 0, z: 1.98 }), -1)
  // Jump in and out using the same launch speed as the space key.
  const [cx, cy, cz] = hideaways[0]
  cat.set(cx, cy, cz + 0.82)
  for (const dir of [-1, 1]) {
    let vy = 4.05
    for (let i = 0; i < 115; i++)
      vy = advance(cat, { x: 0, z: i < 86 ? dir * 1.17 : 0 }, vy, 1 / 120).vy
    assert.equal(inHideaway(cat), dir === -1)
  }
  assert.equal(puddles.length, 3)
  for (const pool of puddles) {
    props.water.reset()
    cat.set(pool.x, pool.y, pool.z)
    assert.equal(terrain(cat.x, cat.z), pool.y)
    assert.ok(inPuddle(cat))
    assert.equal(props.water.walk(cat, 0, true), 'water')
    assert.ok(!props.water.walk(cat, 0, true))
    let jumpSpeed = 4.05
    const hits = []
    for (let i = 0; i < 130; i++) {
      const result = advance(cat, { x: 0, z: 0 }, jumpSpeed, 1 / 120)
      jumpSpeed = result.vy
      const hit = props.water.walk(cat, 0, result.floor)
      if (hit) hits.push(hit)
      props.update(i / 120, 1 / 120)
    }
    assert.deepEqual(hits, ['splash'])
    const spray = scene.getObjectByName('Puddle spray')
    assert.ok(spray.visible && spray.count > 60)
    const matrix = new T.Matrix4()
    let visibleAhead = 0
    for (let i = 0; i < spray.count; i++) {
      spray.getMatrixAt(i, matrix)
      const { x, y, z } = new T.Vector3().setFromMatrixPosition(matrix).sub(cat)
      if (z < -0.15 && Math.abs(x) < -z && Math.abs(y - 0.39) < -0.6 * z)
        visibleAhead++
    }
    assert.ok(visibleAhead > 10)
    for (let i = 0; i < 60; i++) props.water.update(1 / 60)
    assert.equal(spray.visible, false)
    cat.z -= 1
    cat.y = terrain(cat.x, cat.z)
    assert.ok(!inPuddle(cat))
    assert.ok(!props.water.walk(cat, 0, true))
    props.update(1, 0.02)
  }
  assert.equal(props.nearest(cat.set(-3.31, 0, -19.35), 0).name, 'cup')
  assert.ok(!props.nearest(cat.set(-4.34, 0, -20.88), 0))
  assert.ok(!resting(cat.set(-6.3, 0, -19.45)))
  assert.ok(!resting(cat.set(-1.67, 0, -18.72)))
  assert.ok(resting(cat.set(bed.x, 0, bed.z)))
  assert.ok(!resting(cat.set(bed.x, 3.14, bed.z)))
  let distance, rushing
  const sounds = []
  const mare = horse(scene, kind => sounds.push(kind)),
    chicken = hen(scene, (d, rush) => {
      distance = d
      rushing = rush
    })
  cat.set(30,.55,.44)
  for(let i=0;i<180;i++) mare(i/60,cat,()=>false,1/60)
  assert.deepEqual(sounds,['hoof','hoof','hoof','hoof','snort'])
  mare.greet()
  for(let i=0;i<180;i++) mare(i/60,cat,null,1/60)
  assert.deepEqual(sounds.slice(5),['snort'])
  cat.set(27,.55,.44)
  for(let i=0;i<90;i++) mare(i/30,cat,null,1/30)
  assert.deepEqual(sounds.slice(6),['hoof','hoof','hoof','hoof'])
  chicken(0, 0, cat, () => false)
  assert.ok(distance > 7 && !rushing)
  chicken(0, 0, cat.set(13.27, 0, -0.98), () => false)
  assert.ok(distance < 1 && rushing)
  for (let t = 0; t < 6; t += 0.1) {
    mare(t, cat)
    chicken(t, 0.1, cat)
  }
  scene.updateMatrixWorld()
  scene.traverse((o) =>
    assert.ok(o.matrixWorld.elements.every(Number.isFinite))
  )
  console.log(
    'Loose pickets both ways, locked gate, bridge, paddock, bell, hideaways, water, mug, bed and animals passed'
  )
}

import { rescued, finished } from './profiles.js'
{
  const chickFirst = { index: 0, points: 1, rescued: true }
  assert.ok(rescued(chickFirst) && !finished(chickFirst))
  const mouseFirst = {
    index: route.length,
    points: 12,
    chick: { called: true, x: -2.3, z: 11.2 },
    rescued: false,
  }
  assert.ok(!rescued(mouseFirst) && !finished(mouseFirst))
  assert.ok(finished({ ...mouseFirst, points: 13, chick: null, rescued: true }))
  assert.ok(rescued({ index: 2, points: 2, chick: null }))
  assert.ok(!rescued({ index: 1, points: 1, chick: mouseFirst.chick }))
  const escort = rescue(new T.Scene(), () => {})
  escort.start()
  const player = escort.p.clone()
  escort.call(player)
  const tick = () => escort.update(1, 1 / 60, player, 1, () => {})
  for (let i = 0; i < 50; i++) tick()
  const waiting = escort.p.clone()
  player.set(0, 0, -12)
  for (let i = 0; i < 100; i++) tick()
  assert.ok(escort.p.equals(waiting))
  let rewards = 0
  for (let i = 0; i < 750; i++) {
    player.copy(escort.p)
    if (tick()) rewards++
  }
  assert.equal(rewards, 1)
  console.log(
    'Both story orders, old saves and interrupted chick escort passed'
  )
}

import { dozeDuration, eyelids } from './orbit.js'
{
  assert.equal(eyelids(0), 0)
  assert.ok(eyelids(0.32) > 0.6 && eyelids(0.95) < 0.01)
  assert.ok(eyelids(1.7) > 0.9 && eyelids(2.8) < 0.2)
  assert.equal(eyelids(dozeDuration), 1)
  const hearth = new T.Box3(
    new T.Vector3(-7.71, 0, -21.7),
    new T.Vector3(-5.96, 2.4, -19.89)
  )
  const visitor = new T.Vector3(bed.x, 0, bed.z)
  const saved = visitor.clone()
  for (const aspect of [1.6, 0.56]) {
    const lens = new T.PerspectiveCamera(67, aspect, 0.035, 80)
    for (const yaw of [0, Math.PI / 2, Math.PI]) {
      const pose = portrait(lens, catModel, visitor, yaw, true, false, true)
      for (const t of [0, 0.45, 1.3, 1.95, 2.55, 3.8, 5, 10, 15]) {
        pose(t)
        catModel.root.updateMatrixWorld(true)
        const bounds = new T.Box3().setFromObject(catModel.root, true)
        assert.ok(
          !hearth.intersectsBox(bounds),
          'Stove overlaps kitten at ' + t + ' z=' + bounds.min.z
        )
        assert.ok(!hearth.containsPoint(lens.position))
        assert.equal(catModel.root.position.y, bed.height)
        assert.ok(lens.position.z < -16.4 && lens.position.z > -19.7)
        assert.ok(saved.equals(visitor))
      }
    }
  }
  console.log('Sleepy blinks, stove clearance and unchanged player pose passed')
}

import { idleRoutine } from './idle.js'
import { moments } from './moments.js'
{
  const kittenAt = new T.Vector3(0, 0, 11)
  const saved = kittenAt.clone()
  const idle = idleRoutine(() => 0.5)
  const insect = { position: new T.Vector3(1, 0.8, 10) }
  const sample = (t) => idle(t, kittenAt, Math.PI, [insect], 1)
  assert.ok(sample(6).gaze < -0.5 && sample(7).tilt < 0)
  assert.equal(sample(14).sit, 1)
  assert.ok(sample(18.6).wash > 0)
  assert.equal(sample(30.6).stretch, 1)
  assert.equal(sample(32.8).yawn, 1)
  assert.equal(sample(46).nap, 1)
  assert.equal(sample(46).sleep, 0)
  assert.equal(sample(62).sleep, 1)
  const pose = portrait(camera, catModel, kittenAt, 0, false, false)
  for (const t of [0, 6, 12, 18.6, 29, 30.6, 32.8, 43, 47, 63]) {
    pose(t, 0, -1, t, sample(t))
    catModel.root.updateMatrixWorld(true)
    catModel.root.traverse((n) =>
      assert.ok(n.matrixWorld.elements.every(Number.isFinite))
    )
    if (t === 32.8) assert.ok(mouth.visible)
  }
  assert.ok(saved.equals(kittenAt))
  assert.ok(!mouth.visible)
  const film = moments()
  for (const [kind, x, z, target] of [
    ['mouse', 0, 10.7, new T.Vector3(0, 0, 10)],
    ['door', -4.95, -16.13],
    ['yarn', -2.27, -18.72, new T.Vector3(-1.67, 0.156, -18.72)],
    ['splash', puddles[0].x, 10],
    ['leaves', 4, 12],
    ['jump', 1, 7.63],
  ]) {
    film.reset()
    const pos = new T.Vector3(x, 0, z)
    const input = new Set(['KeyW'])
    film.start(kind, 0, pos, 0, target, input)
    assert.ok(film.active && film.held('KeyW',input))
    input.add('KeyA')
    input.delete('KeyW')
    assert.ok(!film.held('KeyA',input) && !film.held('KeyW',input))
    for (let i = 0; i < 14; i++) {
      const t = i / 30
      if (kind === 'jump') pos.set(x, 4.05 * t - 4.75 * t * t, z - 1.4 * t)
      if (kind === 'door') pos.z = z - 1.17 * t
      const old = pos.clone()
      assert.ok(
        film.frame(t, camera, catModel, pos, 1, t * 7, 0),
        kind + ' blocked at ' + t
      )
      assert.ok(old.equals(pos))
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
      if (kind === 'door') assert.ok(camera.position.z < -16.45)
    }
    assert.ok(!film.frame(2, camera, catModel, pos, 0, 0, 0))
    assert.ok(!film.active && film.held('KeyA',input))
    assert.equal(film.rate, 1)
    film.start('splash', 3, pos, 0)
    assert.equal(film.rate, 1)
    film.start(kind, 12, pos, 0, target)
    assert.equal(film.frame(12, camera, catModel, pos, 0, 0, 0), false)
    film.start('splash', 44, pos, 0)
    assert.ok(film.rate < 1)
    film.cancel()
    assert.equal(film.rate, 1)
  }
}
console.log(
  'Idle sequence, butterfly gaze, six camera moments, cooldowns and cancellation passed'
)

import { visibility, horizons } from './visibility.js'
{
  const eye = new T.PerspectiveCamera(60, 1, 0.035, 80)
  eye.position.set(0, 1, 0)
  const view = visibility([
    { mat: 'lime', x: 0, y: 1.5, z: -4, w: 4, h: 3, d: 0.3 },
  ])
  const pool = { visible: false }
  const stream = { surface: { visible: false }, chute: {} }
  const animal = new T.Group()
  animal.position.set(0, 1, -8)
  const prepare = (first = false) => view.prepare(eye, first, pool, stream)
  prepare(true)
  assert.ok(view.show(animal, 0.4)) // Keep all casters in the shadow pass.
  prepare()
  assert.equal(view.show(animal, 0.4), false)
  animal.position.x = 3.9
  assert.ok(view.show(animal, 0.4) && animal.visible) // Partly past the wall.
  animal.position.set(0, 1, 8)
  assert.equal(view.show(animal, 0.4), false)
  eye.lookAt(animal.position)
  prepare()
  assert.ok(view.show(animal, 0.4) && animal.visible)

  // An animal above the top edge may still appear in the puddle.
  eye.lookAt(0, -5, 8)
  animal.position.set(0, 5, 8)
  prepare()
  assert.equal(view.show(animal, 0.4), false)
  const mirror = new T.Mesh(new T.PlaneGeometry(1, 1))
  mirror.rotation.x = -Math.PI / 2
  mirror.position.z = 1.4
  view.prepare(eye, false, mirror, stream)
  assert.ok(mirror.visible && view.show(animal, 0.4))

  const bank = new T.PlaneGeometry(4, 8, 4, 8)
  bank.rotateX(-Math.PI / 2)
  bank.translate(24, 0, 0)
  const hidden = horizons(bank)
  const water = new T.Box3(
    new T.Vector3(18, -0.24, -1),
    new T.Vector3(20, -0.24, 1)
  )
  assert.ok(hidden(water, new T.Vector3(40, 0.4, 0)))
  assert.ok(!hidden(water, new T.Vector3(40, 4, 0)))
  assert.ok(!hidden(water, new T.Vector3(21, 0.4, 0)))
  for (let i = 20; i < 25; i++) bank.attributes.position.setY(i, -1)
  assert.ok(!hidden(water, new T.Vector3(40, 0.4, 0)))
  console.log('Shadow pass, wall edges, returning animals and water horizon passed')
}

import { mouseFarewell } from './adventure.js'
import { mouseHole } from './world.js'
{
  assert.equal(route.at(-1)[2], 'mouse')
  assert.ok(!route.some(([, , kind]) => kind === 'yarn'))
  const mouse = new T.Group()
  mouse.position.set(route.at(-1)[0], 0.009, mouseHole.z)
  mouse.userData.lastCatch = mouse.position.clone()
  mouse.userData.lastYaw = 0
  const ending = moments()
  const lens = new T.PerspectiveCamera(67, 1.6, 0.035, 80)
  const viewer = new T.Vector3(-5.6, 0, -19)
  ending.start('mouse', 0, viewer, 0, mouse.position)
  ending.farewell(0.19, mouse.position)
  assert.ok(!ending.held('KeyW', new Set(['KeyW'])))
  for (const [t, visible] of [
    [0, true],
    [0.8, true],
    [1.5, false],
    [2.3, true],
    [4, false],
    [Infinity, false],
  ]) {
    mouseFarewell(mouse, t)
    assert.equal(mouse.visible, visible)
    const filming = ending.frame(t + 0.19, lens, catModel, viewer, 0, 0, 0)
    assert.equal(filming, t < 3.56)
    if (filming) {
      const focus = new T.Vector3(
        Math.max(mouseHole.x, mouse.position.x),
        0.14,
        mouseHole.z
      ).project(lens)
      assert.ok(Math.abs(focus.x) < 0.6 && Math.abs(focus.y) < 0.6)
    }
    assert.ok(Number.isFinite(mouse.rotation.y))
    if (t === 2.3)
      assert.ok(
        mouse.position.x < mouseHole.x && mouse.position.x > mouseHole.x - 0.15
      )
  }
}
{
  for (const [speed, start] of [
    [1.17, 7.53],
    [2.12, 7.9],
    [1.17, 7.62],
  ]) {
    const film = moments()
    const pos = new T.Vector3(1, 0, start)
    const velocity = new T.Vector3(0, 0, -speed)
    film.start('jump', 0, pos, 0)
    let vy = 4.05,
      landed = 0
    const lens = new T.PerspectiveCamera(67, 1.6, 0.035, 80)
    for (let i = 1; i <= 140; i++) {
      const t = i / 100
      const result = advance(pos, velocity, vy, 0.01)
      vy = result.vy
      if (result.landed && pos.y === 0) landed = t
      const active = film.frame(
        t,
        lens,
        catModel,
        pos,
        speed,
        t * 7,
        0,
        result.floor,
        vy
      )
      if (!landed || t - landed < 0.17)
        assert.ok(active, JSON.stringify({ speed, t, landed, vy, pos }))
      if (active) {
        assert.equal(lens.position.y, 1.44)
        assert.ok(catModel.root.position.equals(pos))
      }
    }
    assert.ok(landed && !film.active)
  }
}
console.log('Final catch, mouse farewell and complete beam jumps passed')

import { houseMouse } from './adventure.js'
import { bowl } from './country.js'
{
  const visits = houseMouse(() => 0.25)
  const mouse = new T.Group()
  const cat = new T.Vector3(-6, 0, -19)
  visits.update(mouse, new T.Vector3(-6, 3.14, -19), 24)
  assert.ok(!mouse.visible && !visits.catchable)
  let trips = 0,
    peeks = 0,
    wasOut = false
  for (let i = 0; i < 60 * 90; i++) {
    const visible = mouse.visible
    visits.update(mouse, cat, 1 / 60)
    if (mouse.visible && !visible) peeks++
    if (visits.catchable && !wasOut) {
      trips++
      if (trips !== 2) {
        assert.ok(visits.catch(mouse))
        assert.ok(!visits.catch(mouse) && !visits.catchable)
      }
    }
    wasOut = visits.catchable
    assert.ok(Number.isFinite(mouse.position.x + mouse.rotation.y))
  }
  assert.ok(trips >= 3 && peeks >= trips * 2)
  visits.reset()
  visits.update(mouse, cat, 0)
  assert.ok(!mouse.visible && !visits.catchable)
}
{
  const film = moments()
  const lens = new T.PerspectiveCamera(67, 1.6, 0.035, 80)
  const cat = new T.Vector3(bowl.x, 0, bowl.z - 0.55)
  const start = cat.clone()
  let sips = 0
  film.drink(0, () => sips++)
  for (let i = 0; i <= 250; i++) {
    const before = sips
    const active = film.frame(i / 100, lens, catModel, cat, 0, 0, 0, true, 0)
    if (i < 245) assert.ok(active)
    if (tongue.visible) {
      // The centre of the moving lip gap must stay inside the tongue
      // ellipsoid during extension and retraction, including partial laps.
      const lips = mouth.geometry.attributes.position
      const center = new T.Vector3().fromBufferAttribute(
        lips,
        (lips.count - 1) / 2
      )
      tongue.updateMatrix()
      center.applyMatrix4(tongue.matrix.clone().invert())
      assert.ok(center.length() < 0.8, 'Detached tongue at ' + i / 100)
    }
    if (before === sips) continue
    catModel.root.updateMatrixWorld(true)
    const tip = new T.Box3().setFromObject(tongue, true)
    assert.ok(tongue.visible && Math.abs(tip.min.y - 0.093) < 0.006)
    assert.ok(Math.hypot(tip.min.x - bowl.x, tip.min.z - bowl.z) < 0.12)
  }
  assert.equal(sips, 6)
  assert.ok(!film.active && cat.equals(start))
}
console.log(
  'Repeat visits, one catch per outing and six laps at the milk surface passed'
)

import { badges, collect, count, stories } from './memories.js'
import { lines, nestCue } from './guide.js'
import { shoeStep, goals, trailAction, optionsFor } from './trail.js'
import { stations, flyRoute, flyHeading, inSwatReach } from './pond-layout.js'
import { accessible } from './country.js'
for (const id of Object.keys(lines)) {
  assert.ok(statSync(`assets/guide/${id}.mp3`).size > 4000, id)
}
import {
  hideawayIndex,
  hideaways as locations,
  puddles as pools,
} from './country.js'
import { puddleIndex } from './play.js'
{
  let data = null
  const load = () =>
    profiles(
      () => ({
        getItem: () => data,
        setItem: (_, value) => {
          data = value
        },
      }),
      () => assert.fail('Album storage')
    )
  const players = load()
  const fresh = { index: 0, points: 0, pose: [0, 0, 0, 0, 0], rescued: false }
  collect(players.current, 'apple')
  players.save(fresh)
  assert.equal(data, null)
  players.name('Míša')
  players.current.album = {box:31}
  assert.equal(count(players.current, badges.find(b=>b[0]==='hideaway')), 0)
  assert.equal(count(players.current, badges[0]), 0)
  for (const badge of badges) {
    const [id, , , goal = 1] = badge
    assert.ok(lines[id])
    for (let i = 0; i < goal; i++) {
      assert.equal(collect(players.current, id, i), badge)
      assert.equal(collect(players.current, id, i), undefined)
      assert.equal(count(players.current, badge), i + 1)
    }
  }
  players.save({ ...fresh, index: route.length, rescued: true })
  players.save(fresh)
  players.name('Anička')
  const restored = load()
  restored.select(1)
  for (const badge of badges)
    assert.equal(count(restored.current, badge), badge[3] ?? 1)
  restored.select(2)
  for (const badge of badges) assert.equal(count(restored.current, badge), 0)
  for (let i = 0; i <= route.length; i++) {
    const [mouse, chick] = stories({
      ...fresh,
      index: i,
      chick: { called: true },
    })
    assert.ok(lines[mouse[3]])
    assert.equal(mouse[1] === mouse[2], i === route.length)
    assert.equal(chick[1], 1)
  }
  assert.equal(stories({ index: 1 })[1][1], 2)
  assert.equal(stories()[1][1], 0)
  locations.forEach(([x, y, z], i) => assert.equal(hideawayIndex({ x, y, z }), i))
  pools.forEach((pool, i) => assert.equal(puddleIndex(pool), i))
  console.log(
    'Album badges, locations, replay, profiles, guest and story narration passed'
  )
}

import { gameGuide, narrator } from './guide.js'
{
  const originalAudio = globalThis.Audio
  let voice
  globalThis.Audio = class {
    constructor() { voice = this }
    async play() {}
    pause() {}
  }
  const reader = narrator({}, () => false, songs)
  songs.play()
  for (const mix of [0, 1]) {
    songs.blend(mix)
    const track = mix ? loftPlayer : player
    const full = track.volume
    songs.journal(true, 0)
    songs.update(225)
    assert.ok(track.volume < full && track.volume > full * 0.75)
    songs.update(450)
    assert.equal(track.volume, full * 0.75)
    reader.speak('welcome')
    assert.ok(track.volume < full * 0.25)
    voice.onended()
    assert.equal(track.volume, full * 0.75)
    reader.speak('welcome')
    reader.stop()
    songs.journal(false, 500)
    songs.update(950)
    assert.equal(track.volume, full)
    assert.equal(track.paused, false)
  }
  songs.blend(0)
  songs.pause()
  if (originalAudio) globalThis.Audio = originalAudio
  else delete globalThis.Audio
  console.log('Journal music fades and narration in garden and loft passed')
}

{
  const clips = []
  const guide = gameGuide(songs, (src) => {
    const clip = { ...player, src }
    clips.push(clip)
    return clip
  })
  guide.reset(true)
  guide.enable(true)
  guide.update(1, null, true)
  assert.match(clips[0].src, /intro\.mp3/)
  assert.ok(player.volume < 0.1)
  guide.enable(false)
  assert.ok(clips[0].paused)
  assert.equal(player.volume, 0.2)
  guide.enable(true)
  assert.ok(!clips[0].paused)
  guide.announce('firstCatch')
  guide.update(7, 'beam', false)
  assert.equal(clips.length, 1)
  clips[0].onended()
  guide.update(5, 'beam', false)
  guide.update(2, 'leaves', false)
  assert.equal(clips.length, 1)
  guide.update(2, 'leaves', false)
  assert.match(clips[1].src, /leaves\.mp3/)
  clips[1].onended()
  guide.update(6, 'leaves', false)
  guide.update(3, 'leaves', false)
  assert.equal(clips.length, 2)
  guide.announce('stamp')
  guide.announce('finished')
  guide.update(2, null, true)
  assert.equal(clips.length, 2)
  guide.update(1, null, false)
  assert.match(clips[2].src, /finished\.mp3/)
  guide.reset(false)
  guide.enable(true)
  guide.update(10, null, false)
  assert.equal(clips.length, 3)
  assert.equal(player.volume, 0.2)
  console.log('New game introduction, music balance, pause, hint timing and priority passed')
}

import { discoveries, waypoint, turnTo, pawMarkers } from './senses.js'
{
  const toys = playthings(new T.Scene(), {}, {})
  const origin = new T.Vector3(-1.85, 0, 13.55)
  const guest = {}
  const first = discoveries(guest, toys, origin)[0]
  assert.equal(first.p, toys.piles[3].p)
  assert.ok(collect(guest, 'pile', 3))
  assert.ok(!discoveries(guest, toys, origin).some((d) => d.p === first.p))
  const old = profiles(
    () => ({
      getItem: () => JSON.stringify([{ name: 'Julie', album: { pile: 7 } }]),
    }),
    () => assert.fail('Unexpected profile failure')
  )
  const pile = badges.find((b) => b[0] === 'pile')
  assert.equal(count(old.players[1], pile), toys.piles.length)
  const player = {}
  for (const [id, , , goal = 1] of badges)
    for (let i = 0; i < goal; i++) collect(player, id, i)
  assert.deepEqual(discoveries(player, toys, origin), [])
  const bank = new T.Vector3(26, 0, -6)
  assert.equal(waypoint(origin, bank).z, -4)
  assert.equal(waypoint(bank, origin).z, -2)
  assert.equal(waypoint(origin, toys.wool.p).x, -4.95)
  const turn = turnTo(
    origin,
    Math.PI - 0.1,
    0,
    origin.clone().add(new T.Vector3(0.1, 0, 1))
  )
  assert.equal(turn(0).yaw, Math.PI - 0.1)
  assert.ok(
    turn(2).done && turn(2).yaw > Math.PI && turn(2).yaw < Math.PI + 0.2
  )
  const children = Array.from({ length: 3 }, () => ({
    hidden: true, style: {},
    lastElementChild: {},
  }))
  const marks = pawMarkers({ children })
  const camera = new T.PerspectiveCamera(67, 1.6, 0.035, 80)
  camera.position.copy(origin)
  camera.position.y = 0.39
  camera.rotation.set(-0.095, 0.06, 0, 'YXZ')
  camera.updateMatrixWorld()
  marks.place(camera, new T.Vector3(0, 0, 10), 0.37)
  marks.place(camera, new T.Vector3(-3.85, 0, 10.72), 0.46)
  marks.finish()
  assert.deepEqual(
    children.map((c) => c.hidden),
    [false, false, true]
  )
  marks.finish()
  assert.ok(children.every((c) => c.hidden))
  console.log(
    'Senses, opening markers, discoveries, legacy badges and turn direction passed'
  )
}

import { treeInput, climber, limbs, nuts, radial, top, tree, nearTree } from './walnut.js'
import { squirrel } from './squirrel.js'
{
  const input = (...keys) => treeInput(code => keys.includes(code))
  for (const [letter, arrow] of [['W', 'Up'], ['S', 'Down'], ['A', 'Left'], ['D', 'Right']]) {
    const expected = input('Key' + letter)
    assert.deepEqual(input('Arrow' + arrow), expected)
    assert.deepEqual(input('Key' + letter, 'Arrow' + arrow), expected)
  }
  assert.deepEqual(input('ArrowUp', 'ArrowLeft'), { forward: 1, side: -1 })
  assert.deepEqual(input('KeyW', 'ArrowDown', 'KeyD', 'ArrowLeft'), { forward: 0, side: 0 })
  const approach = radial(0, 1.65, 0)
  for (let i = 0; i < 180; i++) advance(approach, { x: 0, z: -1 }, 0, 1 / 90)
  assert.ok(nearTree(approach) && approach.distanceTo(tree) > 0.55)
  const c = climber(),
    p = radial(-1.22, 0.84, 0)
  function walk(seconds, forward = 0, side = 0) {
    for (let i = 0; i < Math.round(seconds * 60); i++)
      c.move(p, 1 / 60, forward, side)
  }
  assert.ok(nearTree(p))
  c.start(p)
  walk(0.6)
  assert.ok(!c.jump(p))
  walk(1.09, 1)
  const grip = p.clone()
  walk(0.7)
  assert.ok(grip.distanceTo(p) < 0.0001)
  assert.ok(c.jump(p))
  walk(0.6)
  walk(2, 1)
  assert.equal(c.lane, 0)
  assert.ok(p.distanceTo(nuts[0]) < 0.78)
  assert.ok(c.jump(p))
  walk(0.6)
  assert.equal(c.lane, 3)
  assert.ok(p.distanceTo(nuts[1]) < 0.78)
  walk(1.24, -1)
  assert.equal(c.lane, -1)
  walk(0.1)
  walk(4, 1)
  assert.equal(c.height, top)
  walk(1.1, 0, -1)
  assert.ok(c.jump(p))
  walk(0.6)
  walk(2, 1)
  assert.equal(c.lane, 2)
  assert.ok(p.distanceTo(nuts[2]) < 0.78)
  walk(8, -1)
  assert.ok(!c.active && nearTree(p) && p.y === terrain(p.x, p.z))
  for (const [i, b] of limbs.entries()) {
    const cat = climber(),
      start = radial(b.a, 0.86, 0)
    cat.start(start)
    cat.move(start, 0.5, 0, 0)
    for (let j = 0; j < Math.round((60 * (b.h - 0.59)) / 0.86); j++)
      cat.move(start, 1 / 60, 1, 0)
    assert.equal(
      cat.options(start)[0]?.i,
      i,
      'Every fork can be reached directly'
    )
  }
  const scene = new T.Scene(),
    calls = [],
    animal = squirrel(scene, (distance, kind) => calls.push(kind))
  animal.update(0, 0, tree.clone().add(new T.Vector3(-6, 0, 0)))
  let t = 0
  const squirrelRoot = scene.children[0]
  assert.ok(Math.abs(squirrelRoot.position.y - tree.y) < 0.2)
  for (let frame = 0; frame < 230; frame++) {
    const before = squirrelRoot.position.clone()
    animal.update(t += 1 / 60, 1 / 60, tree)
    assert.ok(before.distanceTo(squirrelRoot.position) < 0.12)
  }
  assert.ok(squirrelRoot.position.y > tree.y + 1.4)

  for (const i of [1, 2, 0]) {
    assert.ok(animal.fetch(i))
    assert.ok(!animal.fetch(i))
    const root = scene.children[0]
    for (let j = 0; j < 1100 && animal.busy; j++) {
      const prev = root.position.clone()
      t += 1 / 60
      animal.update(t, 1 / 60, nuts[i])
      if (t > 0.02)
        assert.ok(
          prev.distanceTo(root.position) < 0.12,
          'continuous squirrel route'
        )
    }
    assert.ok(!animal.busy && !animal.fetch(i))
  }
  assert.deepEqual(calls, ['greeting', 'nut', 'nut', 'hop'])
  animal.reset(5)
  assert.ok(!animal.fetch(0) && animal.fetch(1))
  assert.equal(stories({ album: { nuts: 5 } })[2][1], 2)
  console.log(
    'Walnut ascent, branch jump, three nuts, descent and squirrel travel passed'
  )
}
{
  const kitten = new T.Vector3(coop.x, 0, coop.z - 1.25)
  function walk(x, z, frames, vy = 0) {
    for (let i = 0; i < frames; i++)
      vy = advance(kitten, { x, z }, vy, 1 / 90).vy
  }
  walk(0, 1, 135)
  assert.ok(inCoop(kitten) && Math.abs(kitten.y - 0.09) < 0.001)
  walk(0, 1, 60, 4.05)
  assert.ok(inCoop(kitten) && kitten.z < coop.z + 0.34)
  walk(0, -1, 150)
  assert.ok(!inCoop(kitten) && kitten.y === 0)
  kitten.x += 0.43
  walk(0, 1, 160)
  assert.ok(kitten.z < coop.z - 0.45)
  console.log('Coop ramp, roof, wall, and return passed')
}

import { lesson, tunes, byBells, rack } from './bells.js'
{
  const path = new T.Vector3(rack.x - 0.8, 0.55, rack.z)
  assert.ok(byBells(path))
  assert.ok(!byBells(new T.Vector3(25.12, 0.55, -3.8)))
  for (let i = 0; i < 80; i++) advance(path, { x: 1.5, z: 0 }, 0, 1 / 60)
  assert.ok(path.x < rack.x - 0.16 && byBells(path))
  assert.ok(!byBells(new T.Vector3(26, 0.55, -6)))
  const heard = [], won = [], rewards = []
  const visit = start => lesson(start, n => heard.push(n), i => won.push(i), final => rewards.push(final))
  let game = visit(0)
  function listen() {
    heard.length = 0
    for (let i = 0; i < 100 && game.phase !== 'play'; i++) game.update(0.1)
    assert.equal(game.phase, 'play')
    assert.deepEqual(heard, tunes[game.round])
  }
  game.hit(3)
  assert.equal(heard.length, 0)
  listen()
  game.hit(1)
  game.hit(5)
  assert.equal(game.step, 0)
  assert.equal(game.phase, 'retry')
  game.hit(3)
  assert.deepEqual(won, [])
  listen()
  game.replay()
  for (const [round, melody] of tunes.entries()) {
    listen()
    for (const n of melody.slice(0, -1)) game.hit(n)
    game.hit(melody.at(-1) % 5 + 1)
    assert.equal(game.step, 0)
    assert.equal(game.phase, 'retry')
    assert.equal(won.length, round)
    listen()
    assert.equal(game.round, round)
    assert.equal(game.step, 0)
    for (const n of melody) game.hit(n)
  }
  assert.equal(game.phase, 'complete')
  assert.deepEqual(rewards, [false, false, false, false, true])
  game.replay()
  assert.equal(game.phase, 'complete')
  assert.equal(lesson(3).round, 3)
  function expectFreePlay() {
    heard.length = 0
    for (let i = 0; i < 120; i++) game.update(0.1)
    assert.equal(game.phase, 'free')
    assert.deepEqual(heard, [])
  }
  expectFreePlay()
  game.replay()
  expectFreePlay()
  game = visit(5)
  function listenBonus() {
    heard.length = 0
    for (let i = 0; i < 100 && game.phase !== 'play'; i++) game.update(0.1)
    assert.equal(game.phase, 'play')
    assert.ok(game.bonus)
    assert.equal(heard.length, 5)
    assert.ok(heard.every(n => Number.isInteger(n) && n >= 1 && n <= 5))
    assert.ok(new Set(heard).size >= 3)
    return heard.slice()
  }
  let notes = listenBonus()
  for (let i = 0; i < 50; i++) {
    game.hit(notes[0] % 5 + 1)
    assert.equal(game.phase, 'retry')
    assert.deepEqual(listenBonus(), notes)
    game.replay()
    assert.deepEqual(listenBonus(), notes)
    notes.forEach(n => game.hit(n))
    assert.equal(game.phase, 'won')
    assert.equal(rewards.at(-1), false)
    expectFreePlay()
    if (i % 2) game = visit(5)
    else game.replay()
    const next = listenBonus()
    assert.notDeepEqual(next, notes)
    notes = next
  }
  assert.equal(rewards.length, 55)
  game.free()
  game.hit(2)
  assert.equal(heard.at(-1), 2)
  assert.deepEqual(won, [0, 1, 2, 3, 4])
  game.replay()
  listenBonus()
  game.free()
  game.restart()
  assert.equal(game.round, 0)
  listen()
  console.log('Bell tower, rewards, fifty bonus rounds, retries and free play passed')
}

import { actions, groundAction } from './action.js'
{
  const pile = { leaves: true, p: new T.Vector3(0, 0, -0.75) }
  const action = (options) => groundAction({
    position: new T.Vector3(), velocity: new T.Vector3(), ...options,
  })
  assert.equal(action({}), 'jump')
  assert.equal(action({ item: pile }), 'leaves')
  assert.equal(action({ item: pile, velocity: new T.Vector3(0, 0, -1.17) }), 'leap')
  assert.equal(action({ item: pile, velocity: new T.Vector3(0, 0, 2) }), 'leaves')
  assert.equal(action({ item: pile, velocity: new T.Vector3(0, 0, -0.52) }), 'leaves')
  assert.equal(action({ item: {}, beam: true }), 'jump')
  assert.equal(action({ item: {}, inHideaway: true }), 'jump')
  assert.equal(action({ item: {}, ladder: 'down' }), 'down')
  assert.equal(action({ item: {}, tree: true }), 'tree')
  assert.equal(action({ item: {}, mouse: true }), 'mouse')
  assert.equal(action({ item: {} }), 'apple')
  assert.equal(action({ item: { yarn: true } }), 'yarn')
  assert.equal(action({ bells: true }), 'melody')
  for (const name of ['cup', 'bell', 'milk']) {
    assert.equal(action({ item: { name } }), name)
    assert.ok(actions[name].paw)
  }
  console.log('Shared Space and touch action priorities passed')
}

import { hedgehog } from './hedgehog.js'
{
  const scene = new T.Scene()
  const hog = hedgehog(scene, new T.MeshBasicMaterial())
  const player = new T.Vector3(-5.3, 0, -1.65)
  const save = {}
  const progress = () => stories(save).find(t => t[5] === 'nest')
  let clock = 0
  function walk(seconds, visible = true) {
    for (let frame=0;frame<seconds*60;frame++) {
      const prev = hog.root.position.clone()
      hog.update(clock += 1/60,1/60,player,()=>visible)
      assert.ok(hog.root.position.distanceTo(prev) <= .007)
    }
  }
  assert.equal(hog.find(player), false, 'no encounter through the hedge')
  player.z = .78
  assert.ok(!hog.nearest(player,0))
  assert.equal(nestCue(hog, player), 'nest')
  assert.ok(hog.find(player))
  assert.equal(nestCue(hog, player), 'nestLeaves')
  assert.ok(!hog.find(player))
  collect(save,'nest',0)
  assert.equal(progress()[1],1)
  walk(5,false)
  assert.ok(hog.root.position.z > .7)
  walk(10)
  const wait = hog.root.position.clone()
  for (let i=0;i<3;i++) {
    const target = hog.goal(player)
    player.set(target.x+.64,0,target.z)
    const item = hog.nearest(player, Math.PI/2)
    assert.equal(item.p,target)
    assert.equal(groundAction({item,position:player,velocity:new T.Vector3(-1,0,0)}),'nest')
    assert.ok(hog.sweep(item))
    assert.ok(!hog.sweep(item))
    collect(save,'nest',item.i+1)
    assert.equal(progress()[1],i+2)
    walk(1)
    if(i<2) {
      hog.reset(save.album.nest)
      assert.ok(wait.distanceTo(hog.root.position)<.001)
      assert.notEqual(hog.goal(player),target)
    }
  }
  assert.ok(hog.done && !hog.sleeping)
  assert.equal(nestCue(hog, player), null)
  walk(8)
  assert.ok(hog.sleeping && !hog.nearest(player,0))
  assert.equal(nestCue(hog, player), 'nestHome')
  assert.equal(nestCue(hog, new T.Vector3(5,0,10)), null)
  const home = hog.root.position.clone()
  assert.ok(home.distanceTo(wait)>.85)
  hog.reset(save.album.nest)
  assert.ok(hog.sleeping && home.distanceTo(hog.root.position)<.001)
  assert.equal(progress()[3],'nestHome')
  hog.reset()
  assert.ok(!hog.found && !hog.sleeping)
  console.log('Hedgehog encounter, movement, three leaf sweeps, resume and sleeping passed')
}

import { species as fieldBirds, challenge as birdRound, rounds as birdLessons } from './species.js'
import { aviary } from './songbirds.js'
import { byFeeder, feeder } from './country.js'
{
  const seen = new Set()
  const profile = {}
  for (const [level, lesson] of birdLessons.entries()) {
    const q = birdRound(level)
    assert.equal(q.mode, lesson.mode)
    q.birds.forEach(id => seen.add(id))
    assert.equal(q.pick(q.birds.find(id => id !== q.answer[0])), 'retry')
    if (q.mode === 'pair') {
      assert.equal(q.pick(q.answer[0]), 'next')
      assert.equal(q.pick(q.answer[0]), 'retry')
      assert.equal(q.pick(q.answer[1]), 'retry')
    }
    assert.equal(q.answer.map(id => q.pick(id)).at(-1), 'won')
    assert.equal(q.pick(q.answer[0]), undefined)
    assert.ok(collect(profile, 'concert', level))
    assert.equal(collect(profile, 'concert', level), undefined)
  }
  assert.equal(seen.size, fieldBirds.length)
  for (const b of fieldBirds) assert.ok(statSync(b.src).size > 10000)
  assert.ok(statSync('assets/concert/atlas.webp').size > 0)
  for (let i=0;i<50;i++) {
    const q = birdRound(5, ['name','song','pair',undefined][i%4])
    assert.equal(new Set(q.birds).size, 4)
    assert.equal(new Set(q.answer).size, q.mode === 'pair' ? 2 : 1)
    assert.equal(q.answer.map(id => q.pick(id)).at(-1), 'won')
  }
  const pos = new T.Vector3(feeder.x, 0, feeder.z+1.3)
  assert.ok(byFeeder(pos))
  assert.ok(!byFeeder({ x: feeder.x, y: 0, z: -4 }))
  assert.ok(!byFeeder(pos.clone().setY(3)))
  assert.equal(groundAction({ concert: true }), 'concert')
  assert.equal(groundAction({ concert: true, beam: true }), 'jump')
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(65, 16/9)
  const flock = aviary(scene, () => {})
  const show = root => root.visible = true
  for (let i=0;i<180;i++) flock.update(i/30,1/30,pos,i<10?2:0,show)
  for (const lesson of birdLessons) {
    flock.display(lesson.birds)
    flock.sing(lesson.answer[0])
    for (let i=0;i<60;i++) flock.frame(camera,1/30,false)
    for (const aspect of [0.55, 1, 16/9]) {
      camera.aspect = aspect
      const rowWidth = flock.frame(camera, 0, true)
      assert.ok(rowWidth > 40 && rowWidth <= aspect * 100)
    }
    scene.updateMatrixWorld()
    scene.traverseVisible(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite)))
    assert.equal(scene.children.filter(b=>b.visible).length, lesson.birds.length)
  }
  flock.display(null)
  flock.update(6,1/30,pos,0,show)
  console.log('Bird identification, sequence retries, bonus rounds, recordings and animated poses passed')
}

import { playConcert } from './concert.js'
{
  const original = { Audio: globalThis.Audio, document: globalThis.document }
  const element = () => ({
    children: [], dataset: {}, style: { setProperty(key, value) { this[key] = value } },
    classList: { toggle() {}, add() {}, remove() {} },
    replaceChildren(...items) { this.children = items },
  })
  const nodes = {}
  const dialog = {
    dataset: {}, showModal() {}, close() {},
    querySelector: key => nodes[key] ??= element(),
  }
  const bars = dialog.querySelector('.phrases').children = [element(), element()]
  globalThis.document = { querySelector: () => dialog, createElement: element }
  let audio, order, wins = 0
  globalThis.Audio = class {
    constructor(src) { this.src = src }
    async play() { audio = this }
    pause() {}
  }
  const flock = { display(ids) { order = ids }, sing() {}, frame: () => 80 }
  const start = muted => playConcert(flock, 4, muted, () => wins++, () => {}, () => {})
  let game = start(false)
  const pick = id => game.keydown({ code: 'Digit' + (order.indexOf(id)+1), stopPropagation() {} })
  const choices = nodes['.birdChoices']
  assert.ok(choices.hidden)
  audio.onended() // Guide finishes
  audio.onplaying()
  audio.currentTime = 1
  audio.duration = 2
  game.frame()
  assert.equal(bars[0].style['--played'], '50.0%')
  audio.onended()
  assert.ok(choices.hidden)
  await new Promise(resolve => setTimeout(resolve, 650))
  audio.onplaying()
  assert.match(nodes['.feedback'].textContent, /Druhý/)
  pick(2)
  assert.ok(choices.hidden)
  audio.onended()
  assert.equal(choices.hidden, false)
  assert.equal(nodes.strong.textContent, 'Teď hádej!')
  pick(2)
  assert.equal(nodes.strong.textContent, 'A teď druhý!')
  pick(2)
  assert.ok(choices.hidden)
  assert.equal(bars[1].style['--played'], '0%')
  audio.onended()
  const interrupted = audio
  nodes['.again'].onclick()
  interrupted.onended()
  assert.ok(choices.hidden)
  audio.onerror()
  assert.equal(choices.hidden, false)
  game.close()
  game = start(true)
  assert.equal(choices.hidden, false)
  pick(2)
  assert.match(nodes.strong.textContent, /Sýkora/)
  pick(0)
  assert.equal(wins, 1)
  game.close()
  for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete globalThis[key]
    else globalThis[key] = value
  }
  console.log('Concert cues, listening lock, replay, retry, audio failure and mute passed')
}

import { workshop } from './mill-games.js'
{
  const {document,Image,window,Path2D} = globalThis
  const noop = () => {}
  // Read wheel sizes and positions from the actual drawing commands.
  const drawn = new Map()
  let centre
  const context = new Proxy({
    translate(x,y) { if(y===158 || y===426) centre=[x,y].join() },
    clip(path) { drawn.set(centre,path.edges/5) },
  },{get:(obj,key)=>obj[key]??noop})
  globalThis.Path2D = class {
    edges = 0
    lineTo(){this.edges++}
    closePath(){}
  }
  const canvas = {
    getContext: () => context,
    getBoundingClientRect: () => ({left:10, top:20, width:320, height:179.2}),
  }
  const dialog = {
    querySelector: key => key === 'canvas' ? canvas : {focus:noop},
    classList: {remove: noop,add:noop}, showModal: noop, close: noop,
  }
  globalThis.document = {querySelector: () => dialog}
  globalThis.Image = class {}
  const events = new Map()
  globalThis.window = {
    addEventListener:(type,fn)=>events.set(type,fn),
    removeEventListener:(type,fn)=>{if(events.get(type)===fn) events.delete(type)},
  }
  const game = workshop('gears', noop, noop, noop, {
    gearContact: noop, stopDrive: noop, runDrive: noop,
  }, noop, noop)
  const pointer = (x,y) => ({pointerId:1,pointerType:'mouse',buttons:1,preventDefault:noop,clientX:10+x*.32,clientY:20+y*.32})
  const press = (from,to=from) => {
    canvas.onpointerdown(from)
    events.get('pointermove')(to)
    events.get('pointerup')(to)
  }
  const rack = [20,16,12,24]
  function verify(slots) {
    drawn.clear()
    game.frame(.016)
    assert.deepEqual(shafts.map(x=>drawn.get(x+',158')??0),[16,...slots,16])
    assert.deepEqual(rack.map((_,i)=>drawn.get((150+i*230)+',426')??0),
      rack.map(n=>slots.includes(n)?0:n))
  }
  const empty=[0,0,0,0]
  for(const [i,n] of rack.entries()) {
    const shelf = pointer(150+i*230,426)
    for (const [j,x] of shafts.slice(1,5).entries()) {
      const expected=empty.slice()
      if((j!==0 || n===12) && (j!==3 || n<=20)) expected[j]=n
      press(shelf,pointer(x-55,38))
      verify(expected)
      if(expected[j]) press(pointer(x+55,264),pointer(7,315))
      verify(empty)
      press(shelf)
      press(pointer(x+50,274))
      verify(expected)
      if(expected[j]) press(pointer(x-45,78),pointer(x-40,83))
      verify(empty)
    }
  }
  // Recording: wheel 20 passes over pins 1 and 2, then releases on 3.
  canvas.onpointerdown(pointer(150,426))
  for(const x of shafts.slice(1,4)) events.get('pointermove')(pointer(x,158))
  events.get('mouseup')({...pointer(shafts[3],158),type:'mouseup'})
  verify([0,0,20,0])
  press(pointer(150,426)) // shelf arrow
  verify(empty)
  press(pointer(380,426),pointer(shafts[2],158))
  press(pointer(150,426),pointer(shafts[3],158))
  verify([0,16,20,0]) // gap
  press(pointer(840,426),pointer(shafts[2],158))
  verify([0,16,20,0]) // collision leaves both wheels in place
  press(pointer(shafts[3],158),pointer(shafts[4],158))
  press(pointer(shafts[2],158),pointer(shafts[3],158))
  press(pointer(610,426),pointer(shafts[1],158))
  press(pointer(840,426),pointer(shafts[2],158))
  verify([12,24,16,20])
  game.close()
  assert.equal(events.size,0)
  Object.assign(globalThis,{document,Image,window,Path2D})
  console.log('Drawn gears, all 16 fits, gaps, collisions, release and removal passed')
}

import { millRoom } from './mill-room.js'
import {
  millAction,
  shafts,
  walkingIntoMill,
  flourBend,
  sluice,
  hatch,
  train,
  flow,
  weightSum,
} from './mill-story.js'
{
  assert.equal(millAction(sluice, 0), 'water')
  assert.equal(millAction(hatch, 0), 'millHint')
  assert.equal(millAction(hatch, 1), 'enterMill')
  assert.equal(flow([1, -1, 1, -1]), 4)
  assert.equal(flow([1, -1, 1, 1]), 3)
  assert.equal(flow([1, -1, 1]), 3)
  assert.equal(flow([1, 1, 1]), 1)
  assert.equal(train([12, 24, 16, 20]), 5)
  assert.equal(train([12, 0, 16, 20]), 1)
  assert.equal(train([24, 12, 16, 20]), -1)
  const sums = Array.from({ length: 32 }, (_, i) => weightSum(i))
  for (let i = 4; i <= 17; i++) assert.ok(sums.includes(i))
  const original = globalThis.document
  globalThis.document = {
    createElement: () => ({ getContext: () => ({ fillRect() {} }) }),
  }
  const room = millRoom([])
  globalThis.document = original
  // Check both ends of each suspension cord after the actual 3D rotations.
  const hangers = [0, 0]
  const matrix = new T.Matrix4()
  for (const mesh of room.scene.children) {
    if (!mesh.isInstancedMesh || mesh.material.color.getHex() !== 0xc39560) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const mid = new T.Vector3().setFromMatrixPosition(matrix)
      if (Math.abs(mid.y - 0.81) > 0.04 || Math.abs(mid.z - 2.31) > 0.12 ||
          Math.abs(mid.x + 0.26) > 0.6) continue
      const side = mid.x < -0.26 ? 0 : 1
      const x = side ? 0.17 : -0.69
      const top = new T.Vector3(0, 0.5, 0).applyMatrix4(matrix)
      const base = new T.Vector3(0, -0.5, 0).applyMatrix4(matrix)
      assert.ok(top.distanceTo(new T.Vector3(x, 0.95, 2.31)) < 0.01)
      assert.ok(Math.abs(base.y - 0.66) < 0.0235)
      const radius = Math.hypot(base.x - x, base.z - 2.31)
      assert.ok(radius > 0.15 && radius < 0.182)
      hangers[side]++
    }
  }
  assert.deepEqual(hangers, [3, 3])
  const camera = new T.PerspectiveCamera()
  const earned = []
  let crunches = 0, fed = 0
  let taps=0
  const cues=[]
  const events = {
    cat:catModel,
    tap(){taps++},
    story(errand,cue){if(cue)cues.push(cue)},
    land() {},
    fed() { assert.equal(crunches, 1); fed++ },
    earn: (id) => earned.push(id),
    crunch() {
      assert.equal(earned.at(-1), 'dormouse')
      assert.ok(room.busy)
      crunches++
    },
  }
  function move(ticks, x = 0, z = 0, yaw = 0) {
    let state
    for (let i = 0; i < ticks; i++)
      state = room.update(1 / 30, new T.Vector3(x, 0, z), yaw, 0, camera, events, 0)
    return state
  }
  function climb() {
    for (let i = 0; i < 3; i++) {
      assert.equal(room.action(true,room.tier>=4 ? Math.PI : 0), 'hop')
      assert.equal(room.action(), undefined)
      move(21,0,0,room.tier>=4 ? Math.PI : 0)
    }
  }
  room.reset(3, { tier: 4 })
  assert.equal(room.action(true, Math.PI + 0.19), 'hop')
  move(21, 0, 0, Math.PI + 0.19)
  assert.equal(room.tier, 5)
  assert.ok(camera.position.x > 2.7, 'A diagonal jump keeps its lateral offset')
  assert.equal(room.action(true, 0), 'down')
  move(21)
  assert.equal(room.tier, 4)
  room.reset(2, { tier: 7 })
  assert.equal(room.tier, 3)
  room.reset(2)
  move(30, 0, -1)
  const approach = move(220)
  assert.equal(approach.item,'hop')
  assert.equal(approach.point.y,0.46)
  assert.equal(camera.rotation.y,0)
  assert.equal(room.action(),undefined)
  move(21)
  assert.equal(room.tier,0)
  assert.equal(room.action(true,Math.PI/2),undefined)
  move(21)
  assert.equal(room.tier,0)
  climb()
  assert.equal(room.action(), 'gears')
  move(150, 1)
  assert.equal(room.tier, 3)
  room.solve('gears')
  move(90)
  assert.ok(room.busy)
  move(30)
  assert.ok(!room.busy)
  move(122, 1)
  assert.equal(room.scene.userData.millAir.z, 0)
  climb()
  move(41,-1)
  move(90)
  assert.equal(room.errand,'found')
  assert.equal(room.action(),undefined)
  move(44,1)
  move(110,0,-1)
  move(160,-1)
  for(let i=0;i<150 && room.tier;i++)move(1,0,1,Math.PI)
  assert.equal(room.tier,0)
  move(12,0,1)
  move(107,1)
  assert.equal(room.action(),'grain')
  room.solve('grain')
  assert.ok(move(70).cut)
  assert.equal(room.action(),undefined)
  move(90)
  assert.ok(room.scene.userData.millAir.z > .7)
  assert.equal(room.action(),'pickNut')
  assert.ok(move(20).showCat)
  assert.equal(room.action(),undefined)
  assert.ok(move(45).carrying)
  move(107,-1)
  move(15,0,-1)
  climb()
  const crossing = move(126,1,0,-Math.PI/2)
  assert.equal(crossing.point.y,1.84)
  assert.equal(camera.rotation.y,-Math.PI/2)
  const turnedAway = move(300,0,0,0)
  assert.equal(turnedAway.point.y,1.84)
  assert.equal(turnedAway.item,undefined)
  assert.equal(camera.rotation.y,0)
  assert.equal(move(1,0,0,Math.PI).item,undefined)
  move(29,1)
  assert.equal(move(1,0,0,-Math.PI/2).item,undefined)
  climb()
  move(49,-1)
  assert.equal(room.action(),'nut')
  move(62)
  assert.equal(taps,2)
  assert.deepEqual(cues,['millFound','mill4','millCarry','millWait'])
  move(90)
  assert.deepEqual(earned, ['flour'])
  move(44, 1)
  move(210)
  assert.deepEqual(earned, ['flour', 'dormouse'])
  assert.equal(crunches, 1)
  assert.equal(fed,1)
  assert.ok(room.returning)
  assert.equal(move(1).leaving, false)
  move(110,0,-1)
  assert.equal(room.tier,4)
  assert.equal(move(1, 0, 0, Math.PI / 2).item, undefined)
  move(160,-1)
  assert.equal(room.tier,3)
  assert.ok(move(170,0,1,Math.PI).leaving)
  assert.equal(room.tier,0)
  room.reset(3,{tier:7},{millErrand:'found'})
  assert.ok(room.returning)
  room.reset(4,{tier:7},{millErrand:'carry'})
  assert.ok(move(49,-1).carrying)
  assert.equal(room.action(),'nut')
  room.reset(4,{tier:4})
  assert.equal(room.errand,'pickup')
  assert.ok(room.returning)
  room.reset(5)
  assert.equal(room.scene.userData.millAir.z, 0)
  move(36, 1)
  assert.equal(room.action(), 'scales')
  assert.equal(crunches, 1)
  room.dispose()
  console.log(
    'Mill puzzles, climb, bridge, dormouse, checkpoints and scales passed'
  )
}
{
  const kitten = new T.Vector3(9.7, 0, -4)
  const reach = (x, z) => {
    const v = new T.Vector3(x - kitten.x, 0, z - kitten.z)
    const ticks = Math.ceil(v.length() * 120)
    v.normalize()
    for (let i = 0; i < ticks; i++) advance(kitten, v, 0, 1 / 120)
    assert.ok(Math.hypot(x - kitten.x, z - kitten.z) < 0.03)
  }
  reach(16.8, -2)
  reach(16.8, 0.62)
  assert.equal(millAction(kitten, 0), 'water')
  reach(flourBend.x, flourBend.z)
  reach(11.35, 2.18)
  assert.equal(millAction(kitten, 1), 'enterMill')
  reach(hatch.x, 2.58)
  const forward = new T.Vector3(0,0,1)
  assert.ok(walkingIntoMill(kitten, forward, Math.PI))
  assert.ok(!walkingIntoMill(kitten, forward, 0))
  assert.ok(!walkingIntoMill(kitten, new T.Vector3(1,0,0), Math.PI/2))
  assert.ok(!walkingIntoMill(kitten, new T.Vector3(), Math.PI))
  assert.ok(!walkingIntoMill(kitten.clone().setX(hatch.x + .6), forward, Math.PI))
  assert.ok(!walkingIntoMill(kitten.clone().setY(.3), forward, Math.PI))
  reach(10, -4)
  for (const [millStep,millErrand,cue] of [[3,'found','millFound'],[4,'carry','millCarry'],[4,'placed','millWait']]) {
    assert.equal(stories({album:{millStep,millErrand}}).find(t=>t[5]==='mill')[3],cue)
  }
  const album = { millStep: 3 }
  assert.deepEqual(stories({ album }).find(t=>t[5]==='mill').slice(1, 4), [3, 5, 'mill3'])
  const storage = new Map()
  const load = () =>
    profiles(
      () => ({
        getItem: (k) => storage.get(k) ?? null,
        setItem: (k, v) => storage.set(k, v),
      }),
      () => assert.fail()
    )
  const book = load()
  book.name('Mlynářka')
  book.current.album = album
  book.save({
    index: 0,
    points: 0,
    pose: [11.35, 0, 2.18, Math.PI, 0],
    mill: { tier: 4 },
  })
  assert.equal(load().players[1].save.mill.tier, 4)
  assert.equal(load().players[1].album.millStep, 3)
  assert.match(progress(load().players[1]), /Starý mlýn/)
}
console.log('Mill approach from village, return and profile reload passed')

import { initialGates, sluiceFlow, sluiceHint, sluiceHit } from './sluices.js'
{
  const open = [2,0,2,0,2]
  assert.equal(sluiceFlow(initialGates).power, 0)
  assert.equal(sluiceFlow(open).power, 1)
  assert.equal(sluiceFlow([2,2,2,2,2]).power, 0.25)
  assert.equal(sluiceFlow([2,0,1,0,2]).power, 0.5)
  assert.equal(sluiceFlow([2,0,0,2,2]).outlets[1], 0)
  for (let n=0;n<3**5;n++) {
    const gates = Array.from({length:5}, (_,i)=>Math.floor(n/3**i)%3)
    const {power}=sluiceFlow(gates)
    assert.equal(power===1,gates.every((v,i)=>v===open[i]))
    for (let j=0;j<10 && sluiceHint(gates)!==-1;j++) {
      const i=sluiceHint(gates)
      gates[i]=(gates[i]+1)%3
    }
    assert.deepEqual(gates,open)
  }
  for(const [i,[x,y]] of [[146,55],[176,366],[441,182],[588,366],[734,182]].entries())
    assert.equal(sluiceHit(x,y),i)
  assert.equal(sluiceHit(880,182),-1)
  console.log('All 243 sluice states, hints and touch targets passed')
}

for (let n=0;n<goals.length;n++){
  const album={shoeStep:n}
  assert.equal(shoeStep(album),n)
  assert.equal(stories({album}).find(t=>t[5]==='shoe')[1],n)
  assert.ok(trailAction(goals[n],n))
  assert.equal(trailAction(new T.Vector3(),n),null)
}
for (const n of [undefined, -1, 1.1, 8])assert.equal(shoeStep({shoeStep:n}),0)
for (let i=0;i<70;i++){
  const choices=optionsFor(i%7)
  assert.equal(new Set(choices).size,3)
  assert.ok(choices.includes(i%7))
  assert.ok(choices.filter(k=>[1,2,6].includes(k)).length<=1)
}
console.log('Horse greeting, forest path both ways, trail checkpoints and track quiz passed')

for (const {approach, fly, frog} of stations) {
  assert.ok(accessible(approach.x, approach.z))
  assert.ok(inSwatReach(approach, fly))
  const heading = flyHeading(approach, fly)
  const dx = frog.x - fly.x, dz = frog.z - fly.z
  const forward = dx * heading.x + dz * heading.z
  assert.ok(forward > 0 && forward < 1.57 * 1.14)
  assert.ok(Math.abs(dx * heading.z - dz * heading.x) < .36)
  const wrong = flyHeading({x:fly.x + heading.x, z:fly.z + heading.z}, fly)
  assert.ok(dx * wrong.x + dz * wrong.z < 0)
}
assert.equal(stories({album:{frogCount:5}}).find(t=>t[5]==='frog')[1],5)
console.log('Five reachable pond swats, directional flight and journal progress passed')

{
  const { buildPond } = await import('./pond.js')
  const documentBefore = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect() {}, beginPath() {}, ellipse() {}, fill() {},
  }) }) }
  try {
    const scene = new T.Scene()
    const pondLife = buildPond(scene, () => {}, {
      track() {}, show: () => true, pose: () => true,
    }, [new T.Texture(), null, null, null, null, new T.Texture()])
    let time = 0, wins = 0, strikes = 0
    let calls = 0
    const playCall = () => { calls++; return .36 }
    pondLife.listen(time, playCall)
    pondLife.listen(.18, playCall)
    assert.equal(calls,1)
    const tick = () => {
      for (let i=0;i<400 && pondLife.busy;i++) {
        pondLife.update(time += 1/60, () => wins++, () => {
          strikes++
          return wins === 0
        })
      }
      assert.equal(pondLife.busy,false)
    }
    const first = stations[0]
    const direction = flyHeading(first.approach, first.fly)
    const facing = Math.atan2(-direction.x,-direction.z)
    const line = scene.getObjectByName('fly-route')
    pondLife.aim(first.approach, facing, true)
    assert.ok(line.parent.visible)
    assert.equal(line.material.uniforms.tint.value.getHex(),0x24e4f7)
    assert.equal(scene.getObjectByName('fly-route-stop').visible,false)
    assert.equal(scene.getObjectByName('fly-chevron-left').visible,true)
    const route = flyRoute(first.approach, first.fly, first, false)
    const points = line.geometry.attributes.position
    assert.ok(Math.abs((points.getX(points.count-1) + points.getX(points.count-2))/2 - first.fly.x - direction.x*route.distance) < 1e-5)
    assert.ok(Math.abs((points.getZ(points.count-1) + points.getZ(points.count-2))/2 - first.fly.z - direction.z*route.distance) < 1e-5)
    pondLife.aim(first.approach, facing+Math.PI, true)
    assert.ok(!line.parent.visible)
    pondLife.swat({x:first.fly.x + .6*direction.x,z:first.fly.z + .6*direction.z}, time, 0)
    pondLife.listen(1,playCall)
    assert.equal(calls,1)
    tick()
    assert.equal(wins,0)
    function swingFrom(origin,destination,progress){
      const aim = flyHeading(origin,destination)
      const player = {x:origin.x-aim.x*.47,z:origin.z-aim.z*.47}
      assert.ok(accessible(player.x,player.z) && inSwatReach(player, origin))
      pondLife.swat(player,time,progress)
      tick()
    }
    function routeTo(origin, destination, station, moved) {
      const direction = flyHeading(origin,destination)
      const player = {x:origin.x-direction.x*.47,z:origin.z-direction.z*.47}
      return flyRoute(player, origin, station, moved)
    }
    function feed(station, i, expect) {
      if (station.rest) {
        const aim = flyHeading(station.fly,station.frog)
        const player = {x:station.fly.x-aim.x*.55,z:station.fly.z-aim.z*.55}
        pondLife.aim(player,Math.atan2(-aim.x,-aim.z),true)
        assert.ok(line.parent.visible)
        assert.equal(line.material.uniforms.tint.value.getHex(),0xff5443)
        assert.ok(scene.getObjectByName('fly-route-stop').visible)
        assert.ok(!scene.getObjectByName('fly-chevron-left').visible)
        assert.equal(routeTo(station.fly,station.frog,station,false).outcome,'reeds')
        assert.equal(routeTo(station.fly,station.rest,station,false).outcome,'land')
        assert.equal(routeTo(station.rest,station.frog,station,true).outcome,'catch')
        swingFrom(station.fly,station.frog,i)
        assert.equal(wins,expect-1)
        swingFrom(station.fly,station.rest,i)
        assert.equal(wins,expect-1)
        assert.ok(Math.hypot(pondLife.goal().x-station.rest.x,pondLife.goal().z-station.rest.z)<.001)
        swingFrom(station.rest,station.frog,i)
      } else {
        swingFrom(station.fly,station.frog,i)
      }
      assert.equal(wins,expect)
    }
    for (const [i, station] of stations.entries()) feed(station,i,i+1)
    pondLife.reset(5)
    feed(stations[4],5,6)
    assert.equal(wins,6)
    assert.equal(strikes,6)
  } finally {
    globalThis.document = documentBefore
  }
  console.log('Pond plays from first swipe through five catches, misses and replay')
}

{
  const film = moments()
  const camera = new T.PerspectiveCamera(67, 1.8, .035, 80)
  camera.position.set(57.7,.96,5.1)
  camera.rotation.set(-.21, 2.67, .004, 'YXZ')
  const original = camera.position.clone()
  const orientation = camera.quaternion.clone()
  const perch = new T.Vector3(58.89,.418,5.83)
  const insect = new T.Vector3(58.61,.62,5.74)
  assert.ok(film.frog(0,camera,perch,insect))
  assert.equal(film.rate,1)
  assert.ok(!film.held('KeyW',new Set(['KeyW'])))
  assert.ok(film.frame(.32,camera,null,null))
  assert.ok(camera.position.distanceTo(perch) < .8)
  const eye = camera.position.clone().sub(perch).setY(0).normalize()
  const aim = insect.clone().sub(perch).setY(0).normalize()
  assert.ok(Math.abs(eye.dot(aim)) < .55)
  assert.equal(film.frame(1.25,camera,null,null),false)
  assert.ok(camera.position.equals(original) && camera.quaternion.equals(orientation))
  console.log('First fly film frames the frog from the side and restores the exact player camera')
}
