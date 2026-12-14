import { gardenLoft, atLadder, climbPose } from './loft.js?hay'
import {
  soundtrack,
  kittenVoice,
  gardenSounds,
  floorboards,
  mouseVoice,
} from './music.js?boards'
import { portrait, idleDelay } from './orbit.js?hay'
import { kitten } from './kitten.js?rump'
import { attachPaws, CONTACT_TIME } from './paws.js'
import * as T from 'three'
import { renderer } from './render.js'
import { garden } from './garden.js?orchard'
import { advance } from './physics.js?hay'
import { route as fullRoute, cottageRoute } from './world.js'
const $ = (s) => document.querySelector(s)
const music = soundtrack($('#music'), $('#loftMusic'))
const menu = $('main'),
  hud = $('#hud'),
  controls = $('#controls'),
  play = $('#play'),
  pause = $('#pause'),
  hint = $('#hint'),
  target = $('#target')
const keys = new Set(),
  velocity = new T.Vector3(),
  position = new T.Vector3(),
  aim = new T.Vector3()
let climb = null,
  upstairs = null
let route = fullRoute,
  paws,
  mina,
  intro = 0,
  catchTime = null,
  engine,
  world,
  running = false,
  finished = false,
  index = 0,
  yaw = 0,
  pitch = 0,
  vy = 0,
  floor = true,
  time = 0,
  step = 0,
  last = 0,
  muted = false,
  audio,
  voice,
  squeak,
  boards,
  birds,
  drag,
  land = 0
function tone(f, length = 0.23, volume = 0.05) {
  if (muted || !audio) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime
  o.frequency.setValueAtTime(f, now)
  o.frequency.exponentialRampToValueAtTime(f * 1.35, now + length)
  g.gain.setValueAtTime(volume, now)
  g.gain.exponentialRampToValueAtTime(0.0001, now + length)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(now + length)
}
function goal() {
  const [x, z] = route[index]
  $('#task').textContent = z < -14 ? 'Najdi klubíčko' : 'Chyť myšku'
  aim.set(x, 0.02, z)
  $('#points').textContent = index + ' / ' + route.length + ' bodů'
}
function caught() {
  index++
  $('#points').textContent = index + ' / ' + route.length + ' bodů'
  $('#reward').animate(
    [
      { opacity: 0, transform: 'translateY(12px) scale(.8)' },
      { opacity: 1, transform: 'translateY(0) scale(1.2)', offset: 0.18 },
      { opacity: 1, transform: 'translateY(-5px)', offset: 0.68 },
      { opacity: 0, transform: 'translateY(-22px)' },
    ],
    { duration: 1060 }
  )
  if (muted || !audio) return
  if (index < route.length) squeak.play()
  const notes =
    index === route.length
      ? [523, 659, 784, 1047, 1319, 1568]
      : [784, 1047, 1319]
  notes.forEach((f, i) => {
    const start = audio.currentTime + i * 0.088
    const osc = audio.createOscillator(),
      gain = audio.createGain()
    osc.frequency.value = f
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.097, start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.47)
    osc.connect(gain).connect(audio.destination)
    osc.start(start)
    osc.stop(start + 0.48)
  })
}
function reset() {
  climb = null
  upstairs = null
  music.blend(0)
  velocity.setScalar(0)
  const short = route === cottageRoute
  if (short) position.set(-4.95, 0, -11.54)
  else position.set(-1.85, 0, 13.55)
  index = time = step = vy = 0
  floor = true
  yaw = short ? 0 : -0.48
  pitch = -0.095
  goal()
  world.mouse.position.copy(aim)
  catchTime = null
  world.resetBrood()
  intro =
    short || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 4.2
  mina.root.position.copy(position)
  mina.root.rotation.y = yaw + Math.PI
  finished = false
}
function stop(won = false) {
  if (!running) return
  running = false
  callStart = -1
  voice?.stop()
  squeak.stop()
  boards.stop()
  leavePortrait()
  birds.pause()
  music.pause()
  keys.clear()
  drag = null
  finished = won
  document.exitPointerLock?.()
  menu.hidden = false
  $('#home').hidden = !won
  controls.hidden = hud.hidden = pause.hidden = true
  $('p').innerHTML = won
    ? 'Našly jste babiččino klubíčko! Máš ' +
      index +
      ' bodů.<br>Teď se můžete ohřát u kamen.'
    : 'Mína si na chvíli odpočine.<br>Myška na tebe počká.'
  $('#play span').textContent = won ? 'Hrát znovu' : 'Pokračovat'
}
$('#home').onclick = () => start(true)
play.onclick = () => start(false)
async function start(short) {
  if (play.disabled) return
  const fresh = !world || finished
  if (fresh) route = short ? cottageRoute : fullRoute
  $('#home').disabled = true
  play.disabled = true
  try {
    audio ??= new AudioContext()
    audio.resume()
    voice ??= kittenVoice(audio)
    squeak ??= mouseVoice(audio)
    boards ??= floorboards(audio)
    birds ??= gardenSounds(audio)
    if (finished) music.restart()
    if (!muted) {
      music.play()
      birds.play(fresh ? 0 : upstairs ? -19 : position.z)
    }
    if (!matchMedia('(pointer:coarse)').matches)
      document.body.requestPointerLock?.()?.catch(() => {})
    if (!world) {
      $('#play span').textContent = 'Chystám zahradu…'
      engine ??= renderer()
      world = await garden(engine.scene)
      engine.scene.add(engine.camera)
      paws = attachPaws(engine.camera)
      mina = kitten()
      engine.scene.add(mina.root)
      reset()
    } else if (finished) reset()
    menu.hidden = true
    hud.hidden = pause.hidden = false
    running = true
    last = performance.now()
    if (fresh) meow()
    else tone(520)
    requestAnimationFrame(frame)
  } catch (e) {
    music.pause()
    birds?.pause()
    console.error(e)
    document.exitPointerLock?.()
    $('#play span').textContent = 'Zkusit znovu'
    $('p').textContent =
      'Zahradu se nepodařilo načíst. Zkus prohlížeč s WebGL 2.'
  } finally {
    $('#home').disabled = false
    play.disabled = false
  }
}
$('#sound').onclick = (e) => {
  muted = !muted
  if (muted) {
    voice?.stop()
    squeak?.stop()
    boards?.stop()
    music.pause()
    birds?.pause()
  } else if (running) {
    music.play()
    birds.play(upstairs ? -19 : position.z)
  }
  e.currentTarget.classList.toggle('mute', muted)
  e.currentTarget.ariaLabel = muted ? 'Zapnout zvuk' : 'Vypnout zvuk'
  audio ??= new AudioContext()
  tone(660)
}
$('#full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.()
pause.onclick = () => stop()
document.onpointerlockchange = () => {
  if (!document.pointerLockElement) stop()
}
onblur = () => stop()
let callStart = -1,
  callDuration = 0.53
function meow() {
  if (!running || view?.washAt != null) return
  if (muted) callStart = audio.currentTime
  else
    voice.play((start, duration) => {
      callStart = start
      callDuration = duration
    })
}
function jawOpening() {
  const phase = (audio.currentTime - callStart) / callDuration
  return (
    T.MathUtils.smoothstep(phase, 0, 0.24) -
    T.MathUtils.smoothstep(phase, 0.55, 0.95)
  )
}
function groom() {
  if (!running || view?.washAt != null) return
  if (!view?.seated) showPortrait(true)
  if (!view?.seated) return
  view.washAt = Math.max(
    0.8,
    view.elapsed + Math.max(0, callStart + callDuration - audio.currentTime)
  )
  view.orbitTime = 0.92
  view.greet = false
}
$('#meow').onclick = () => {
  idle = 0
  meow()
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let idle = 0,
  view = null
function transition() {
  if (!reducedMotion.matches)
    $('canvas').animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 260 })
}
function leavePortrait() {
  idle = 0
  if (!view) return
  view = null
  controls.classList.remove('viewing')
  $('#cameraKey').textContent = 'Posadit Mínu'
  transition()
}
function showPortrait(seated) {
  if (!running || !floor || catchTime !== null) return
  if (view && view.seated === seated) return leavePortrait()
  intro = idle = 0
  velocity.setScalar(0)
  keys.clear()
  drag = null
  controls.classList.add('viewing')
  $('#cameraKey').textContent = seated ? 'Zpět do hry' : 'Posadit Mínu'
  view = {
    seated,
    elapsed: 0,
    orbitTime: 0,
    greet: seated,
    pose: portrait(
      engine.camera,
      mina,
      position,
      yaw,
      seated,
      reducedMotion.matches
    ),
  }
  transition()
}
$('#groom').onclick = groom
$('#portrait').onclick = () => showPortrait(true)
function jump() {
  leavePortrait()
  const room = atLadder(position)
  if (floor && !climb && catchTime === null && room) {
    if (upstairs) boards.stop()
    climb = { room, elapsed: 0, start: position.clone(), yaw, pitch }
    velocity.setScalar(0)
    keys.clear()
    floor = false
    return
  }
  if (floor) {
    vy = 4.05
    floor = false
    tone(310)
  }
}
onkeydown = (e) => {
  if (!running) {
    if (e.code === 'Enter' && document.activeElement === document.body)
      play.click()
    return
  }
  if (climb && !['Escape', 'KeyP'].includes(e.code)) return
  if (e.code === 'KeyH') {
    if (!e.repeat) {
      const compact = controls.classList.toggle('compact')
      $('#helpKey').textContent = compact ? 'Klávesy' : 'Skrýt klávesy'
      idle = 0
    }
    return
  }
  if (e.code === 'KeyE') {
    if (!e.repeat) groom()
    return
  }
  if (e.code === 'KeyC') {
    if (!e.repeat) showPortrait(true)
    return
  }
  idle = 0
  if (e.code === 'KeyQ') {
    if (!e.repeat) meow()
    return
  }
  if (intro > 0 && e.code !== 'Escape' && e.code !== 'KeyP') {
    intro = 0
    if (e.code === 'Space') return
  }
  if (view && e.repeat) return
  leavePortrait()
  keys.add(e.code)
  if (e.code === 'Escape' || e.code === 'KeyP') stop()
  if (e.code === 'KeyM') {
    const d = (upstairs ? upstairs.landing : world.mouse.position)
      .clone()
      .sub(position)
    yaw = Math.atan2(-d.x, -d.z)
    pitch = -0.11
  }
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) jump()
  }
}
onkeyup = (e) => keys.delete(e.code)
function look(x, y) {
  yaw -= x
  pitch = T.MathUtils.clamp(pitch - y, -1.23, 1.19)
}
onpointerdown = (e) => {
  if (!running || e.target.closest('button')) return
  leavePortrait()
  intro = 0
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
}
onpointermove = (e) => {
  if (!running) return
  if (intro > 0 || climb) return
  if (document.pointerLockElement) {
    if (e.movementX || e.movementY) leavePortrait()
    look(e.movementX * 0.0022, e.movementY * 0.0022)
  } else if (drag?.id === e.pointerId) {
    look((e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.006)
    drag.x = e.clientX
    drag.y = e.clientY
  }
}
onpointerup = onpointercancel = (e) => {
  if (drag?.id === e.pointerId) drag = null
}
$('#go').onpointerdown = (e) => {
  leavePortrait()
  e.target.setPointerCapture(e.pointerId)
  keys.add('KeyW')
}
$('#go').onlostpointercapture = () => keys.delete('KeyW')
$('#jump').onpointerdown = jump
const key = (k) => Number(keys.has(k))
function climbStep(dt) {
  const { smoothstep, lerp } = T.MathUtils
  climb.elapsed += dt
  const u = Math.min(1, climb.elapsed / (reducedMotion.matches ? 0.32 : 3.25))
  const t = upstairs ? 1 - u : u
  const { base, landing, outside } = climb.room
  climbPose(
    position,
    t,
    upstairs ? base : climb.start,
    upstairs ? climb.start : landing,
    climb.room
  )
  music.blend(smoothstep(t, 0, 0.36))
  const face = (angle, target) =>
    angle + Math.atan2(Math.sin(target - angle), Math.cos(target - angle))
  const rungYaw = face(climb.yaw, outside ? Math.PI / 2 : Math.PI)
  const turn = smoothstep(u, 0, 0.2)
  const exit = smoothstep(u, 0.76, 1)
  yaw = lerp(
    lerp(climb.yaw, rungYaw, turn),
    face(
      rungYaw,
      outside ? (upstairs ? -1.3 : 1.51) : upstairs ? -1.27 : -1.06
    ),
    exit
  )
  pitch = lerp(
    lerp(climb.pitch, upstairs ? -1.1 : outside ? 0.93 : 1.16, turn),
    upstairs ? -0.08 : 0.075,
    exit
  )
  if (u === 1) {
    upstairs = upstairs ? null : climb.room
    climb = null
    floor = true
    $('#task').textContent = upstairs
      ? upstairs.outside
        ? 'Sousedova půda'
        : 'Prozkoumej půdu'
      : aim.z < -14
      ? 'Najdi klubíčko'
      : 'Chyť myšku'
    $('#findKey').textContent = upstairs ? 'Najít žebřík' : 'Najít myšku'
  }
}
function move(dt) {
  look((key('ArrowRight') - key('ArrowLeft')) * dt * 1.85, 0)
  const f = key('KeyW') + key('ArrowUp') - key('KeyS') - key('ArrowDown'),
    s = key('KeyD') - key('KeyA')
  const wish = new T.Vector3(s, 0, -f)
    .normalize()
    .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
  velocity.lerp(
    wish.multiplyScalar(
      keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.12 : 1.17
    ),
    1 - Math.exp(-dt * 13)
  )
  const result = advance(position, velocity, vy, dt)
  vy = result.vy
  floor = result.floor
  if (result.landed) {
    land = 0.045
    tone(96, 0.13)
  }
  land *= Math.exp(-dt * 12)
}
function opening(dt) {
  const t = 4.2 - intro
  const { camera } = engine
  const arc = T.MathUtils.smoothstep(t, 0, 3.55)
  const blend = T.MathUtils.smoothstep(t, 2.4, 4.2)
  const angle = yaw + Math.PI - 0.45 - (Math.PI - 0.45) * arc
  const radius =
    (0.94 + 0.14 * arc) *
    Math.min(1.23, Math.max(1, 0.92 / camera.aspect)) *
    (1 - blend)
  camera.position.set(
    position.x + Math.sin(angle) * radius,
    0.39 + 0.39 * Math.sin(arc * Math.PI * 0.7) * (1 - blend),
    position.z + Math.cos(angle) * radius
  )
  const target = position.clone()
  target.y = 0.29 + 0.1 * blend
  target.x -= Math.sin(yaw) * blend * 3
  target.z -= Math.cos(yaw) * blend * 3
  target.y -= 0.285 * blend
  camera.lookAt(target)
  mina.root.visible = blend < 0.64
  mina.animate(t, 0, 0, false, jawOpening())
  world.update(t, dt, 0, 0, position, 0)
  engine.render(true)
  intro = Math.max(0, intro - dt)
}
function moveMouse(dt) {
  const { mouse } = world
  const remaining = Math.hypot(
    aim.x - mouse.position.x,
    aim.z - mouse.position.z
  )
  const facing = remaining > 0.025 ? aim : position
  const heading = Math.atan2(
    facing.x - mouse.position.x,
    facing.z - mouse.position.z
  )
  const turn = heading - mouse.rotation.y
  mouse.rotation.y +=
    Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 19))
  const distance =
    catchTime !== null
      ? 0
      : Math.min(remaining, dt * Math.min(3.1, 0.48 + remaining * 5))
  if (remaining > 0) {
    mouse.position.x += ((aim.x - mouse.position.x) * distance) / remaining
    mouse.position.z += ((aim.z - mouse.position.z) * distance) / remaining
  }
  const beam = Math.min(
    ...[7, -1, -9].map((z) => Math.abs(mouse.position.z - z))
  )
  const leap = Math.max(0, 1 - (beam / 0.69) ** 2)
  mouse.position.y = 0.009 + 0.42 * leap
  return { distance, leap }
}
function frame(now) {
  if (!running) return
  const dt = Math.max(0, Math.min(0.09, (now - last) / 1000))
  last = now
  if (
    !view &&
    !intro &&
    floor &&
    !keys.size &&
    !drag &&
    !reducedMotion.matches
  ) {
    idle += dt
    if (idle >= idleDelay) showPortrait(false)
  }
  controls.hidden = intro > 0
  hud.hidden = intro > 0 || !!view
  paws.rig.visible = !hud.hidden
  if (view) {
    view.elapsed += dt
    if (view.greet && view.elapsed >= 0.84) {
      view.greet = false
      meow()
    }
    const wash = view.washAt == null ? -1 : view.elapsed - view.washAt
    if (wash >= 3.16) view.washAt = null
    if (view.washAt == null) view.orbitTime += dt
    view.pose(view.elapsed, jawOpening(), wash, view.orbitTime)
    time += dt
    const { distance, leap } = moveMouse(dt)
    world.update(time, dt, distance, leap, position, 0)
    engine.render(true)
    requestAnimationFrame(frame)
    return
  }
  if (intro > 0) {
    opening(dt)
    requestAnimationFrame(frame)
    return
  }
  mina.root.visible = false
  time += dt
  const ox = position.x,
    oz = position.z
  if (climb) climbStep(dt)
  else {
    const onBoards = upstairs && floor && position.y === upstairs.deck
    for (let i = 0; i < 5; i++) move(dt / 5)
    if (!muted && onBoards && floor && position.y === upstairs.deck)
      boards.walk(Math.hypot(ox - position.x, oz - position.z))
  }
  birds.move(upstairs ? -19 : position.z)
  const { camera } = engine,
    { mouse } = world
  const speed = climb
    ? 1
    : Math.hypot(ox - position.x, oz - position.z) / Math.max(0.001, dt)
  step += speed * dt * 7
  camera.position.copy(position)
  camera.position.y +=
    0.39 + (floor ? Math.sin(step) * speed * 0.011 : 0) - land
  camera.rotation.set(
    pitch + vy * 0.009,
    yaw,
    0.009 * Math.cos(step * 0.5) * speed,
    'YXZ'
  )
  camera.updateMatrixWorld()
  paws.update(dt, speed, !floor && !climb, pitch)
  const dist = Math.hypot(aim.x - position.x, aim.z - position.z)
  if (
    catchTime === null &&
    !upstairs &&
    !climb &&
    dist < 0.78 &&
    mouse.position.distanceTo(aim) < 0.15
  ) {
    paws.catchMouse(mouse.position)
    catchTime = time
  }
  if (catchTime !== null && time - catchTime >= CONTACT_TIME) {
    if (index < route.length) {
      caught()
      if (index < route.length) {
        goal()
        catchTime = null
      }
    }
    if (index === route.length && time - catchTime > 0.73) {
      stop(true)
      return
    }
  }
  const { distance, leap } = moveMouse(dt)
  world.update(time, dt, distance, leap, position, speed)
  engine.render(distance > 0 || catchTime !== null)
  const destination = upstairs ? upstairs.landing : mouse.position
  const pt = destination.clone()
  pt.y += 0.56
  const behind = pt.clone().applyMatrix4(camera.matrixWorldInverse).z > 0
  pt.project(camera)
  const edge = behind || Math.abs(pt.x) > 0.88 || Math.abs(pt.y) > 0.78
  let x = behind
    ? pt.x > 0
      ? 6
      : 94
    : T.MathUtils.clamp(50 + pt.x * 50, 6, 94)
  target.style.left = x + '%'
  target.style.top =
    (behind ? 52 : T.MathUtils.clamp(50 - pt.y * 50, 15, 82)) + '%'
  $('#target span').textContent = edge
    ? x < 12
      ? '← Tudy'
      : x > 88
      ? 'Tudy →'
      : pt.y > 0
      ? '↑'
      : '↓'
    : Math.ceil(destination.distanceTo(position)) + ' m'
  const barrier = [7, -1, -9].find(
    (z) => Math.abs(position.z - z) < 0.73 && position.y < 0.1
  )
  hint.hidden =
    !barrier && time > 10 && (!edge || matchMedia('(pointer:coarse)').matches)
  hint.textContent = barrier
    ? 'Přeskoč trám!  ·  ' +
      (matchMedia('(pointer:coarse)').matches ? 'Skok' : 'Mezerník')
    : matchMedia('(pointer:coarse)').matches
    ? 'Tažením se rozhlížej. Podrž ↑ a běž za myškou.'
    : edge
    ? 'Stiskni M a otoč se za myškou.'
    : 'Rozhlížej se myší a klávesou W běž za myškou.'
  if (!barrier && aim.z < -14) {
    const chapter = index - (route.length - cottageRoute.length)
    const clues = [
      'Babička ztratila klubíčko. Myška zná cestu!',
      'Vklouzni za myškou do světnice.',
      'Podívej se pod okno mezi muškáty.',
      'Myška cupitá po běhounu ke stolu.',
      'Zkus se protáhnout pod stolem.',
      'Co se to šustlo u kredence?',
      'Už vidíš červenou nit?',
      'Tamhle u kamen! Doběhni za myškou.',
    ]
    hint.hidden = false
    hint.textContent =
      position.z > -15 && chapter > 0
        ? 'Projdi brankou k otevřeným dveřím.'
        : clues[chapter] ?? ''
  }
  const nearby = floor && catchTime === null && atLadder(position)
  target.hidden = !!climb || nearby
  $('#jumpKey').textContent = nearby
    ? upstairs
      ? 'Sestoupit'
      : 'Vylézt'
    : 'Skok'
  $('#jump').textContent = nearby ? (upstairs ? 'Dolů' : 'Nahoru') : 'Skok'
  const byEntrance =
    position.z < -17 &&
    position.x < -4.3 &&
    position.z > -19.4 &&
    index === route.length - cottageRoute.length + 2
  const byGardenLadder = !upstairs && position.distanceTo(gardenLoft.foot) < 4.3
  if (climb || nearby || upstairs || byEntrance || byGardenLadder) {
    hint.hidden = false
    const action = matchMedia('(pointer:coarse)').matches
      ? upstairs
        ? 'Dolů'
        : 'Nahoru'
      : 'Mezerník'
    if (climb)
      hint.textContent = upstairs
        ? upstairs.outside
          ? 'Zpátky na zahradu…'
          : 'Zpátky do světnice…'
        : 'Co se skrývá na půdě?'
    else if (nearby)
      hint.textContent =
        (upstairs ? 'Slez po žebříku' : 'Vylez na půdu') + ' · ' + action
    else if (upstairs)
      hint.textContent =
        'Prozkoumej balíky slámy. Tlapka tě dovede zpátky k žebříku.'
    else if (byGardenLadder)
      hint.textContent =
        'U plotu je žebřík na sousedovu půdu. Zkus k němu přijít!'
    else
      hint.textContent =
        'Vlevo u kamen je žebřík na půdu. Myška počká pod oknem.'
  }
  requestAnimationFrame(frame)
}
