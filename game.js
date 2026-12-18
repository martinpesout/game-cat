import { discoveries, waypoint, turnTo, pawMarkers } from './senses.js'
import { gameGuide } from './guide.js?journal-audio'
import { album } from './album.js?journal-audio'
import { badges, collect, count, stories } from './memories.js'
import { moments, farewellDuration } from './moments.js'
import { idleRoutine } from './idle.js'
import {
  bed,
  resting,
  insideCarton,
  cartonIndex,
  cartons,
  gateZ,
  bridgeZ,
} from './country.js?album'
import { inPuddle, puddleIndex } from './play.js?album'
import { foley } from './foley.js?bees'
import { profileMenu, total, rescued, finished } from './profiles.js?meadow'
import { mouseMind, mouseFarewell, houseMouse } from './adventure.js?roam'
import { gardenLoft, atLadder, climbPose, loftAt } from './loft.js?hay'
import {
  soundtrack,
  kittenVoice,
  gardenSounds,
  floorboards,
  mouseVoice,
} from './music.js?journal-audio'
import {
  portrait,
  idleDelay,
  dozeDelay,
  dozeDuration,
  eyelids,
} from './orbit.js?moments'
import { kitten } from './kitten.js?moments'
import { attachPaws, CONTACT_TIME } from './paws.js'
import * as T from 'three'
import { renderer } from './render.js?history'
import { garden } from './garden.js?senses'
import { advance } from './physics.js?lane'
import { boxes, route, cottageRoute } from './world.js?story'
let effects,
  squeezing = false
const $ = (s) => document.querySelector(s)
const music = soundtrack($('#music'), $('#loftMusic'))
const companion = gameGuide(music)
const menu = $('main'),
  hud = $('#hud'),
  lids = $('#lids'),
  controls = $('#controls'),
  play = $('#play'),
  pause = $('#pause'),
  hint = $('#hint'),
  sleepTimer = $('#sleepTimer'),
  sleepSeconds = $('#sleepSeconds'),
  sleepRing = $('#sleepRing'),
  markers = pawMarkers($('#markers'))
const cinema = moments()
const beams = boxes.filter((b) => b.mat === 'wood' && b.h === 0.35)
function moment(kind, target) {
  if (kind === 'mouse' && index === route.length - 1) return
  if (!view && !climb && !upstairs && !reducedMotion.matches) {
    cinema.start(kind, time, position, yaw, target, keys)
    if (cinema.active) drag = null
  }
}
const keys = new Set(),
  velocity = new T.Vector3(),
  position = new T.Vector3(),
  mind = mouseMind(),
  visitor = houseMouse(),
  aim = mind.target
let points, sneak, crouch, swipe, nextSwipe, via, wasPeeking
let climb = null,
  upstairs = null
let paws,
  mina,
  intro = 0,
  catchTime = null,
  engine,
  world,
  running = false,
  farewellAt = -Infinity,
  celebrationUntil = 0,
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
  ambience,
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
let focus = null
function exploring() {
  return (
    focus?.story == null &&
    !index &&
    world.rescue.active &&
    !world.rescue.called &&
    position.distanceTo(world.rescue.p) > 1.9 &&
    position.distanceTo(world.mouse.position) > 2.6
  )
}
function guidingChick() {
  const q = world.rescue
  if (!q.active) return false
  if (index === route.length || focus?.story === 1) return true
  if (focus?.story === 0) return false
  const d = q.p.distanceTo(position)
  return (
    d < (q.called ? 2.55 : 1.9) &&
    (q.called || d < world.mouse.position.distanceTo(position))
  )
}
function endSenses() {
  focus = null
  hud.classList.remove('listening')
}
function sense(choice) {
  if (!running || journal.dialog.open || cinema.active || climb) return
  choice ??= focus?.story
  intro = 0
  leavePortrait()
  endSenses()
  const q = world.rescue
  let p,
    id,
    label,
    story,
    extras = []
  const free =
    choice === undefined && (completed() || exploring() || position.x > 9.5)
  const nearby =
    free && !upstairs ? discoveries(book.current, world.toys, position) : []
  if (upstairs) {
    p = upstairs.landing
    label = 'Žebřík dolů'
  } else if (
    nearby.length &&
    (completed() || position.x > 9.5 || nearby[0].distance < 3)
  ) {
    const item = nearby[0]
    id = item.id
    p = item.p
    label = badges.find((b) => b[0] === id)[1]
    extras = nearby
      .filter(
        (other) =>
          other.distance < 6 &&
          other.p.distanceTo(p) > 1 &&
          waypoint(position, other.p) === other.p
      )
      .slice(0, 2)
  } else if (completed()) {
    p = new T.Vector3(bed.x, bed.height, bed.z)
    label = 'Pelíšek'
  } else {
    const chick =
      choice === undefined
        ? guidingChick() ||
          (q.active &&
            (q.called ||
              (exploring() &&
                position.distanceTo(q.p) <
                  position.distanceTo(world.mouse.position))))
        : choice === 1
    story = chick ? 1 : 0
    if (chick) {
      const home = q.called && q.p.distanceTo(position) < 2.55
      p = home ? q.home : q.p
      label = home ? 'Kurník' : 'Kuřátko'
      id = q.called ? 'escort' : 'chick'
    } else {
      p = mind.hidden ? mind.anchor : world.mouse.position
      label = mind.hidden ? 'Šustí tu listí' : 'Myška'
      id = mind.hidden ? 'leaves' : mind.mode === 'shy' ? 'sneak' : 'follow'
    }
  }
  const next = upstairs ? p : waypoint(position, p)
  if (next !== p) {
    label =
      next.z === gateZ ? 'Volné plaňky' : next.z === bridgeZ ? 'Lávka' : 'Dveře'
    id = next.z === gateZ ? 'gate' : null
    extras = []
  }
  focus = {
    p: next,
    label,
    extras,
    story,
    start: time,
    hint: badges.find((b) => b[0] === id)?.[2],
    turn: reducedMotion.matches ? null : turnTo(position, yaw, pitch, next),
  }
  hud.classList.add('listening')
  if (!muted) {
    ambience.listen()
    if (p === next && story === 1) peep(1)
    if (p === next && story === 0) squeak.play()
    companion.suggest(id)
  }
}
function drawPaws(camera) {
  if (!climb && focus) {
    markers.place(camera, focus.p, 0.39, focus.label, true)
    for (const extra of focus.extras) markers.place(camera, extra.p, 0.33)
  } else if (!climb && !upstairs && position.z > 3 && position.x < 9) {
    const q = world.rescue
    if (
      !index &&
      catchTime === null &&
      position.distanceTo(world.mouse.position) < 7
    )
      markers.place(camera, world.mouse.position, 0.37)
    if (q.active && !q.called && position.distanceTo(q.p) < 7)
      markers.place(camera, q.p, 0.46)
  }
  markers.finish()
}
function task() {
  if (upstairs || climb) return
  const q = world.rescue
  const title =
    position.x > 9.5
      ? 'Za zahradou'
      : completed()
      ? 'Volné toulání'
      : exploring()
      ? 'Prozkoumej zahradu'
      : guidingChick()
      ? q.called
        ? 'Doprovoď kuřátko'
        : 'Najdi kuřátko'
      : mind.hidden
      ? 'Prohledej listí'
      : mind.mode === 'pass'
      ? 'Za myškou'
      : 'Chyť myšku'
  if ($('#task').textContent !== title) $('#task').textContent = title
}
function goal() {
  const stop = index === route.length ? route.at(-1) : route[index]
  mind.reset(stop, world.toys.piles)
  wasPeeking = false
  task()
}
function score() {
  const q = world.rescue
  const [mouse, chick] = stories({ index, rescued: !q.active, chick: q })
  const earned = badges.filter(
    (b) => count(book.current, b) === (b[3] ?? 1)
  ).length
  $('.mouseCount').textContent = mouse[1] + '/' + mouse[2]
  $('.chickCount').textContent = chick[1] + '/' + chick[2]
  $('.badgeCount').textContent = earned + '/' + badges.length
}
function reward(mouse = false) {
  points++
  score()
  if (!reducedMotion.matches)
    $(mouse ? '.mouseCount' : '.chickCount').animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.24)' },
        { transform: 'scale(1)' },
      ],
      { duration: 540 }
    )
  if (muted || !audio) return
  if (mouse) squeak.play()
  const notes =
    points === total ? [523, 659, 784, 1047, 1319, 1568] : [784, 1047, 1319]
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
const welcome = $('main p').innerHTML
const { book, refresh } = profileMenu(showPlayer)
let loadedPlayer,
  safePose,
  saveAt = 0
function completed() {
  return index === route.length && !world.rescue.active
}
function showPlayer() {
  const active = world && loadedPlayer === book.current
  const saved = book.current.save
  const done = active ? completed() : finished(saved)
  $('#replay').hidden = !done
  $('main p').innerHTML = done
    ? 'Oba příběhy jsou hotové!<br>S Mínou se můžeš dál toulat.'
    : active || saved
    ? 'Mína na tebe čeká.<br>Pokračuj tam, kde jste skončily.'
    : welcome
  $('#play span').textContent = active || saved ? 'Pokračovat' : 'Začít hrát'
}
showPlayer()

function rememberPose() {
  if (!floor || climb || intro > 0) return
  safePose[0] = position.x
  safePose[1] = position.y
  safePose[2] = position.z
  safePose[3] = yaw
  safePose[4] = pitch
}
const journal = album(() => muted, music)
let noticeTimer
function discover(id, location) {
  const player = book.current
  const badge = collect(player, id, location)
  if (!badge) return
  score()
  if (focus && focus.story == null) endSenses()
  const n = count(player, badge),
    goal = badge[3] ?? 1
  if (
    n === goal &&
    !badges.some(
      (other) => other !== badge && count(player, other) === (other[3] ?? 1)
    )
  )
    companion.announce('stamp')
  const notice = $('#newBadge')
  notice.textContent = badge[1] + (n === goal ? ' ✓' : ' · ' + n + ' / ' + goal)
  notice.hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice.hidden = true
  }, 3400)
  saveProgress()
}
// Only losing a lock acquired during active play should open the pause menu.
let playingWithLock = false
function captureMouse() {
  if (!matchMedia('(pointer:coarse)').matches && !document.pointerLockElement)
    document.body.requestPointerLock?.()?.catch(() => {})
}

function openAlbum() {
  if (!running || journal.dialog.open || cinema.active || climb) return
  const save = { index, rescued: !world.rescue.active, chick: world.rescue }
  saveProgress()
  keys.clear()
  drag = null
  companion.enable(false)
  effects.enable(false)
  music.journal(true)
  ambience.pause()
  playingWithLock = false
  document.exitPointerLock?.()
  journal.open(book.current, save, (choice) => {
    last = performance.now()
    captureMouse()
    music.journal(false)
    if (!muted) {
      effects.enable(true)
      companion.enable(true)
      ambience.play(upstairs ? -19 : position.z, position, yaw)
    }
    if (choice !== undefined) sense(choice)
  })
}
$('#quest').onclick = openAlbum
$('#touchSenses').onclick = () => sense()

function saveProgress() {
  if (!running || book.current.guest || loadedPlayer !== book.current) return
  const q = world.rescue
  book.save({
    index,
    points,
    pose: safePose.slice(),
    rescued: !q.active,
    chick: q.active ? { called: q.called, x: q.p.x, z: q.p.z } : null,
  })
  saveAt = time + 2
}
addEventListener('pagehide', saveProgress)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveProgress()
})
function updateLoftTask() {
  if (!upstairs) return task()
  $('#task').textContent = upstairs.outside
    ? 'Sousedova půda'
    : 'Prozkoumej půdu'
  endSenses()
}
function reset(saved) {
  endSenses()
  companion.reset(!saved)
  $('#newBadge').hidden = true
  cinema.reset()
  climb = null
  upstairs = null
  velocity.setScalar(0)
  position.set(-1.85, 0, 13.55)
  index = time = step = vy = points = crouch = nextSwipe = 0
  setSneak(false)
  farewellAt = -Infinity
  visitor.reset()
  swipe = via = null
  world.rescue.reset()
  world.toys.reset()
  world.props.reset()
  squeezing = false
  world.mouse.visible = true
  floor = true
  yaw = 0.06
  pitch = -0.095
  idle = land = 0
  if (saved) {
    index = saved.index
    points = saved.points
    position.fromArray(saved.pose)
    yaw = saved.pose[3]
    pitch = saved.pose[4]
    upstairs = loftAt(position) ?? null
  }
  if (rescued(saved)) world.rescue.complete()
  else world.rescue.start(saved?.chick)
  safePose = [position.x, position.y, position.z, yaw, pitch]
  music.blend(upstairs ? 1 : 0)
  score()
  goal()
  if (upstairs) updateLoftTask()
  world.mouse.position.copy(aim)
  catchTime = null
  world.resetBrood()
  intro =
    saved || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 4.2
  mina.root.position.copy(position)
  mina.root.rotation.y = yaw + Math.PI
  celebrationUntil = 0
}
function stop() {
  companion.enable(false)
  effects?.enable(false)
  if (!running) return
  saveProgress()
  refresh()
  running = false
  callStart = -1
  voice?.stop()
  squeak.stop()
  boards.stop()
  leavePortrait()
  ambience.pause()
  music.pause()
  keys.clear()
  drag = null
  document.exitPointerLock?.()
  menu.hidden = false
  controls.hidden = hud.hidden = pause.hidden = true
  showPlayer()
}
play.onclick = () => start(false)
$('#replay').onclick = () => start(true)
async function start(replay) {
  if (play.disabled) return
  const saved = replay ? null : book.current.save
  const fresh = !world || replay || loadedPlayer !== book.current
  $('#replay').disabled = true
  $('#playerButton').disabled = true
  play.disabled = true
  try {
    audio ??= new AudioContext()
    audio.resume()
    effects ??= foley(audio)
    effects.enable(!muted)
    voice ??= kittenVoice(audio)
    squeak ??= mouseVoice(audio)
    boards ??= floorboards(audio)
    ambience ??= gardenSounds(audio)
    if (fresh) {
      music.restart()
      music.blend(saved && saved.pose[1] >= 3 ? 1 : 0)
    }
    if (!muted) {
      music.play()
      ambience.play(
        fresh ? 0 : upstairs ? -19 : position.z,
        fresh ? null : position,
        yaw
      )
    }
    captureMouse()
    if (!world) {
      $('#play span').textContent = 'Chystám zahradu…'
      engine ??= renderer()
      world = await garden(engine.scene, effects.hen)
      engine.scene.add(engine.camera)
      paws = attachPaws(engine.camera)
      mina = kitten()
      engine.scene.add(mina.root)
    }
    engine.invalidateHistory()
    if (fresh) reset(saved)
    loadedPlayer = book.current
    menu.hidden = true
    hud.hidden = pause.hidden = false
    running = true
    companion.enable(!muted)
    saveProgress()
    last = performance.now()
    if (fresh && !saved) meow()
    else tone(520)
    requestAnimationFrame(frame)
  } catch (e) {
    effects?.enable(false)
    music.pause()
    ambience?.pause()
    console.error(e)
    document.exitPointerLock?.()
    $('#play span').textContent = 'Zkusit znovu'
    $('p').textContent =
      'Zahradu se nepodařilo načíst. Zkus prohlížeč s WebGL 2.'
  } finally {
    play.disabled = false
    $('#replay').disabled = false
    $('#playerButton').disabled = false
  }
}
$('#sound').onclick = (e) => {
  muted = !muted
  companion.enable(running && !muted)
  effects?.enable(running && !muted)
  if (muted) {
    voice?.stop()
    squeak?.stop()
    boards?.stop()
    music.pause()
    ambience?.pause()
  } else if (running) {
    music.play()
    ambience.play(upstairs ? -19 : position.z, position, yaw)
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
  if (journal.dialog.open) {
    if (document.pointerLockElement) document.exitPointerLock?.()
    return
  }
  const lost = playingWithLock && !document.pointerLockElement
  playingWithLock = !!document.pointerLockElement
  if (lost && running) stop()
}
onblur = () => {
  if (!journal.dialog.open) stop()
}
let callStart = -1,
  callDuration = 0.53
function meow() {
  if (!running || view?.washAt != null) return
  const called = world.rescue.called
  world.rescue.call(position)
  if (world.rescue.called !== called) {
    endSenses()
    score()
    saveProgress()
  }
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
  if (cinema.active) return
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
function shadeEyes(closed) {
  lids.hidden = closed <= 0
  if (!lids.hidden) lids.style.setProperty('--closed', closed)
}
function leavePortrait() {
  idle = 0
  shadeEyes(0)
  if (!view) return
  view = null
  controls.classList.remove('viewing')
  $('#cameraKey').textContent = 'Posadit Mínu'
  transition()
}
function showPortrait(seated, automatic = false) {
  if (!running || !floor || catchTime !== null) return
  if (swipe || cinema.active) return
  if (view && view.seated === seated) return leavePortrait()
  intro = idle = 0
  velocity.setScalar(0)
  keys.clear()
  drag = null
  controls.classList.add('viewing')
  $('#cameraKey').textContent = 'Zpět do hry'
  const sleeping = seated && resting(position)
  if (sleeping) discover('bed')
  view = {
    seated,
    sleeping,
    automatic,
    routine: !seated ? idleRoutine() : null,
    elapsed: 0,
    orbitTime: 0,
    greet: seated && !sleeping,
    pose: portrait(
      engine.camera,
      mina,
      position,
      yaw,
      seated,
      reducedMotion.matches,
      sleeping
    ),
  }
  if (!automatic) transition()
}
$('#groom').onclick = groom
function togglePortrait() {
  if (view?.routine) leavePortrait()
  else showPortrait(true)
}
$('#portrait').onclick = togglePortrait
function jump() {
  if (cinema.active) return
  leavePortrait()
  setSneak(false)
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
    if (
      beams.some(
        (b) =>
          position.y < 0.02 &&
          Math.abs(position.x - b.x) < b.w / 2 &&
          Math.abs(position.z - b.z) + b.d / 2 + 0.13 <
            Math.abs(velocity.z) * 0.74 &&
          (position.z - b.z) * velocity.z < 0 &&
          velocity.z * Math.cos(yaw) < -0.65
      )
    )
      moment('jump')
    vy = 4.05
    floor = false
    tone(310)
  }
}
const movementKeys = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
])
onkeydown = (e) => {
  if ($('#profiles').open || journal.dialog.open) return
  if (e.code === 'Escape' && e.repeat) return
  if (running && (e.code === 'KeyJ' || e.code === 'Tab')) {
    e.preventDefault()
    if (!e.repeat) openAlbum()
    return
  }
  if (!running) {
    if (e.code === 'Enter' && document.activeElement === document.body)
      play.click()
    return
  }
  if (cinema.active && !['Escape', 'KeyP'].includes(e.code)) {
    e.preventDefault()
    if (movementKeys.has(e.code)) keys.add(e.code)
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
    if (!e.repeat) togglePortrait()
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
  if (e.code === 'KeyF' || e.code === 'KeyX') {
    if (!e.repeat) {
      if (e.code === 'KeyF') swat()
      else setSneak(!sneak)
    }
    return
  }
  keys.add(e.code)
  if (e.code === 'Escape' || e.code === 'KeyP') return stop()
  if (e.code === 'KeyM' && !e.repeat) sense()
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) jump()
  }
}
onkeyup = (e) => keys.delete(e.code)
function look(x, y) {
  if (cinema.active) return
  if (focus && (x || y)) focus.turn = null
  yaw -= x
  pitch = T.MathUtils.clamp(pitch - y, -1.23, 1.19)
}
onpointerdown = (e) => {
  if (
    !running ||
    journal.dialog.open ||
    cinema.active ||
    e.target.closest('button')
  )
    return
  if (e.pointerType === 'mouse' && !document.pointerLockElement) captureMouse()
  leavePortrait()
  intro = 0
  if (
    e.pointerType === 'mouse' &&
    e.button === 0 &&
    document.pointerLockElement
  )
    swat()
  drag = {
    startX: e.clientX,
    startY: e.clientY,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
  }
}
onpointermove = (e) => {
  if (!running || journal.dialog.open) return
  if (intro > 0 || climb || cinema.active) return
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
  if (drag?.id !== e.pointerId) return
  if (
    e.type === 'pointerup' &&
    !document.pointerLockElement &&
    e.pointerType === 'mouse' &&
    e.button === 0 &&
    Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5
  )
    swat()
  drag = null
}
$('#go').onpointerdown = (e) => {
  leavePortrait()
  e.target.setPointerCapture(e.pointerId)
  keys.add('KeyW')
}
$('#go').onlostpointercapture = () => keys.delete('KeyW')
$('#jump').onpointerdown = jump
$('#swat').onpointerdown = swat
$('#stealth').onpointerdown = () => {
  if (!climb && !cinema.active) setSneak(!sneak)
}
function setSneak(value) {
  sneak = value
  $('#sneakKey').textContent = value ? 'Jít normálně' : 'Plížit se'
  $('#stealth').textContent = value ? 'Chůze' : 'Plížit'
  $('#stealth').setAttribute('aria-pressed', String(value))
}
function swat() {
  if (
    !running ||
    cinema.active ||
    climb ||
    catchTime !== null ||
    time < nextSwipe
  )
    return
  leavePortrait()
  idle = 0
  if (
    index < route.length &&
    !via &&
    mind.ready &&
    mind.mode !== 'pass' &&
    world.mouse.position.distanceTo(position) < 0.87
  ) {
    moment('mouse', world.mouse.position)
    paws.catchMouse(world.mouse.position)
    catchTime = time
    nextSwipe = time + 0.48
    return
  }
  if (index === route.length && catchVisitor(0.87)) return
  const item =
    world.props.nearest(position, yaw) ?? world.toys.nearest(position, yaw)
  if (item?.name === 'milk' && floor) {
    velocity.setScalar(0)
    drag = null
    cinema.drink(time, () => {
      item.hit()
      discover('milk')
      effects.effect('sip')
    })
    return
  }
  paws.catchMouse(
    item?.p ??
      position
        .clone()
        .add(new T.Vector3(-Math.sin(yaw) * 0.65, 0, -Math.cos(yaw) * 0.65))
  )
  if (item?.yarn) moment('yarn', item.p)
  swipe = { item, yaw, at: time + CONTACT_TIME }
  nextSwipe = time + 0.48
}
function rustle() {
  if (muted) return
  const buffer = audio.createBuffer(
    1,
    Math.floor(audio.sampleRate * 0.48),
    audio.sampleRate
  )
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length
    data[i] =
      (Math.random() - 0.5) *
      0.11 *
      Math.sin(Math.PI * t) ** 0.7 *
      (0.64 + 0.36 * Math.sin(t * 35))
  }
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter()
  src.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = 2900
  src.connect(filter).connect(audio.destination)
  src.start()
}
function peep(distance) {
  if (muted || distance > 10) return
  for (const delay of [0, 0.16]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      start = audio.currentTime + delay
    osc.frequency.setValueAtTime(2200, start)
    osc.frequency.exponentialRampToValueAtTime(
      3100 - delay * 900,
      start + 0.035
    )
    osc.frequency.exponentialRampToValueAtTime(2170, start + 0.113)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(
      0.034 / (1 + distance * 0.48),
      start + 0.016
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12)
    osc.connect(gain).connect(audio.destination)
    osc.start(start)
    osc.stop(start + 0.13)
  }
}
const key = (k) => Number(cinema.held(k, keys))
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
    if (upstairs) discover('loft', Number(upstairs.outside))
    climb = null
    floor = true
    updateLoftTask()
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
      sneak ? 0.52 : key('ShiftLeft') || key('ShiftRight') ? 2.12 : 1.17
    ),
    1 - Math.exp(-dt * 13)
  )
  const result = advance(position, velocity, vy, dt)
  vy = result.vy
  floor = result.floor
  if (result.landed) {
    for (const pile of world.toys.piles)
      if (!pile.opened && pile.p.distanceTo(position) < 0.68) {
        moment('leaves')
        pile.opened = true
        discover('pile', world.toys.piles.indexOf(pile))
        rustle()
      }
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
  engine.render(true, time)
  intro = Math.max(0, intro - dt)
}
function moveMouse(dt) {
  const { mouse } = world
  if (index === route.length) {
    const elapsed = time - farewellAt
    if (!muted && elapsed >= 2.06 && elapsed - dt < 2.06) squeak.play()
    if (elapsed < farewellDuration) return mouseFarewell(mouse, elapsed)
    const outside = visitor.catchable
    const distance = visitor.update(mouse, position, dt)
    if (
      !outside &&
      visitor.catchable &&
      !muted &&
      mouse.position.distanceTo(position) < 5 &&
      mouse.position.distanceTo(position) > 1
    )
      squeak.play()
    return { distance, leap: 0 }
  }
  const goalPoint = via ?? aim
  const remaining = Math.hypot(
    goalPoint.x - mouse.position.x,
    goalPoint.z - mouse.position.z
  )
  if (via && remaining < 0.05) via = null
  const facing = remaining > 0.025 ? goalPoint : position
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
    mouse.position.x +=
      ((goalPoint.x - mouse.position.x) * distance) / remaining
    mouse.position.z +=
      ((goalPoint.z - mouse.position.z) * distance) / remaining
  }
  const beam = Math.min(
    ...[7, -1, -9].map((z) => Math.abs(mouse.position.z - z))
  )
  const leap = Math.max(0, 1 - (beam / 0.69) ** 2)
  mouse.position.y = 0.009 + 0.42 * leap
  mouse.visible = !mind.hidden || mind.peek
  if (mind.hidden && mind.peek) mouse.position.y += 0.19 * mind.lift
  return { distance, leap }
}
function catchVisitor(reach) {
  const { mouse } = world
  if (
    cinema.active ||
    time < nextSwipe ||
    !visitor.catchable ||
    mouse.position.distanceTo(position) > reach ||
    !visitor.catch(mouse)
  )
    return false
  paws.catchMouse(mouse.position)
  nextSwipe = time + 0.48
  if (!muted) squeak.play()
  return true
}
function playStory(dt, speed) {
  const { rescue, mouse, toys } = world
  if (rescue.update(time, dt, position, speed, peep)) {
    if (focus?.story === 1) endSenses()
    reward()
    companion.announce(completed() ? 'finished' : 'rescued')
    celebrationUntil = time + 3
  }
  if (swipe && time >= swipe.at) {
    const { item, yaw: angle } = swipe
    swipe = null
    if (item && !item.opened && item.p.distanceTo(position) <= 1.3) {
      if (item.hit) {
        item.hit()
        if (item.name === 'bell') discover('bell')
        effects.effect(item.name)
      } else {
        toys.strike(item, position, angle)
        if (item.leaves) {
          discover('pile', toys.piles.indexOf(item))
          rustle()
        } else discover(item.yarn ? 'yarn' : 'apple')
      }
    }
  }
  if (index === route.length) {
    catchVisitor(0.74)
    return
  }
  if (upstairs || climb || via || cinema.drinking) return
  if (catchTime === null) {
    mind.react(mouse.position, position, speed, dt)
    if (mind.hidden && mind.peek && !wasPeeking && !muted) squeak.play()
    wasPeeking = mind.peek
    const dist = mouse.position.distanceTo(position)
    if (!mind.ready) return
    if (mind.mode === 'pass') {
      if (dist < 1.04) {
        index++
        goal()
      }
      return
    }
    if (dist < 0.78 && time >= nextSwipe) {
      moment('mouse', mouse.position)
      paws.catchMouse(mouse.position)
      catchTime = time
      nextSwipe = time + 0.48
    }
  } else if (time - catchTime >= CONTACT_TIME) {
    setSneak(false)
    if (focus?.story === 0 || !index) endSenses()
    if (index === 0) companion.announce('firstCatch')
    index++
    reward(true)
    catchTime = null
    if (index === route.length) {
      companion.announce(completed() ? 'finished' : 'goodbye')
      mouse.userData.lastCatch = mouse.position.clone()
      mouse.userData.lastYaw = mouse.rotation.y
      farewellAt = time
      if (!reducedMotion.matches) {
        drag = null
        velocity.setScalar(0)
        cinema.farewell(time, mouse.position)
      }
      celebrationUntil = time + 6.8
    } else if (mind.detour) via = mind.anchor.clone()
    goal()
  }
}
function storyHint() {
  const q = world.rescue
  const touch = matchMedia('(pointer:coarse)').matches
  const paw = touch ? 'Tlapka' : 'F'
  if (!focus && exploring() && time < 9 && position.z > 12)
    return 'Vlevo pípá kuřátko. Na cestě si hraje myška.'
  if (time - farewellAt < 3.3)
    return 'Chytila jsi myšku! Ještě na tebe vykoukne z dírky.'
  if (time < celebrationUntil)
    return completed()
      ? 'Oba příběhy dokončeny! Teď se můžeš s Mínou dál toulat.'
      : q.active
      ? 'Myška je doma! Na zahradě ještě pípá kuřátko.'
      : 'Kuřátko je doma! Myška si chce dál hrát.'
  if (guidingChick()) {
    if (q.scared) return 'Kuřátko se leklo. Chvíli počkej.'
    if (!q.called)
      return q.p.distanceTo(position) < 1.9
        ? 'Zamňoukej na kuřátko · ' + (touch ? 'Mňau' : 'Q')
        : position.z < 0
        ? 'Kuřátko čeká na začátku zahrady, u jabloně.'
        : 'Slyšíš pípání? Najdi ztracené kuřátko.'
    return q.p.distanceTo(position) >= 2.55
      ? 'Kuřátko čeká. Vrať se k němu.'
      : 'Jdi s kuřátkem ke kurníku. Pomalu, ať se nelekne.'
  }
  if (mind.hidden && !completed())
    return position.distanceTo(mind.anchor) > 1.06
      ? 'Kde se hýbe listí? Zastav se a počkej, až myška vykoukne.'
      : 'Hrábni tlapkou · ' + paw + ' nebo skoč do hromádky.'
  const item = world.toys.nearest(position, yaw)
  if (item)
    return (
      (item.leaves
        ? 'Rozhrábni listí'
        : item.yarn
        ? 'Rozkutálej klubíčko'
        : 'Pošťouchni jablko') +
      ' · ' +
      paw
    )
  if (mind.mode === 'shy' && position.distanceTo(world.mouse.position) < 4)
    return sneak
      ? 'Tiše se přibliž k myšce.'
      : mind.startled
      ? 'Myška tě slyšela! Zkus chvíli počkat.'
      : 'Zkus se k myšce připlížit · ' + (touch ? 'Plížit' : 'X')
  if (sneak)
    return touch
      ? 'Pro běžnou chůzi klepni na Chůze.'
      : 'Znovu stiskni X pro běžnou chůzi.'
}
function localHint() {
  const touch = matchMedia('(pointer:coarse)').matches
  const paw = touch ? 'Tlapka' : 'F'
  const { x, y, z } = position
  const prop = world.props.nearest(position, yaw)
  if (prop)
    return (
      {
        cup: 'Cinkni do hrnečku',
        milk: 'Napij se mlíčka',
        bell: 'Zatáhni za provaz',
      }[prop.name] +
      ' · ' +
      paw
    )
  if (resting(position))
    return 'Lehni si do pelíšku · ' + (touch ? 'Mína' : 'C')
  if (insideCarton(position))
    return 'Schovaná! Ven vyskočíš · ' + (touch ? 'Skok' : 'Mezerník')
  if (cartons.some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 1.17))
    return 'Zkus skočit do krabice!'
  if (x > 6 && x < 11.5 && Math.abs(z - gateZ) < 2)
    return 'Vedle zavřené branky se protáhneš mezi plaňkami.'
  if (x > 9.5) {
    if (Math.hypot(x - 26, z + 6) < 3.3)
      return 'Ve zvoničce zatáhni za provaz · ' + paw
    if (x > 29) return 'Potichu… u ohrady se pase kůň.'
    if (x > 21.8) return 'Z cesty odboč ke zvoničce, nebo pokračuj za koníkem.'
    if (x > 16) return 'Od lávky uvidíš mlýnské kolo.'
    return 'Za lávkou najdeš zvoničku a koníka.'
  }
}
function spokenHint(nearby, barrier) {
  const { x, z } = position
  if (nearby) return 'ladder'
  if (x > 6 && x < 9.5 && Math.abs(z - gateZ) < 1.8) return 'gate'
  if (x > 9.5) return
  const q = world.rescue
  if (q.active && q.p.distanceTo(position) < 1.9) {
    if (q.scared) return 'waitChick'
    if (!q.called) return 'callChick'
    return 'escort'
  }
  if (barrier) return 'beam'
  if (index === route.length || guidingChick()) return
  if (aim.z < -16 && z > -16 && z < -12) return 'cottage'
  if (position.distanceTo(world.mouse.position) > 3.2) return
  if (mind.hidden) return 'leaves'
  if (mind.mode === 'shy' && !sneak) return 'sneak'
}

function frame(now) {
  if (!running) return
  music.update(now)
  if (journal.dialog.open) {
    requestAnimationFrame(frame)
    return
  }
  if (reducedMotion.matches && !cinema.drinking) cinema.cancel()
  const dt = Math.max(0, Math.min(0.09, (now - last) / 1000)) * cinema.rate
  last = now
  const inBed = resting(position)
  if (
    !view &&
    !cinema.active &&
    !intro &&
    !climb &&
    floor &&
    velocity.lengthSq() < 0.001 &&
    !swipe &&
    catchTime === null &&
    !keys.size &&
    !drag &&
    !reducedMotion.matches
  ) {
    idle += dt
    if (inBed && idle >= dozeDelay + dozeDuration) showPortrait(true, true)
    else if (
      !inBed &&
      idle >= idleDelay &&
      !insideCarton(position) &&
      !squeezing
    )
      showPortrait(false)
  } else idle = 0
  // Share the blink clock so movement, pause and reduced motion also
  // cancel the countdown without a separate timer.
  const remaining = dozeDelay - idle
  sleepTimer.hidden = !inBed || idle <= 0 || remaining <= 0
  if (!sleepTimer.hidden) {
    const seconds = String(Math.ceil(remaining))
    if (sleepSeconds.textContent !== seconds) sleepSeconds.textContent = seconds
    sleepRing.style.strokeDashoffset = remaining / dozeDelay
  }
  const drowsy = !view && inBed && remaining <= 0
  shadeEyes(drowsy ? eyelids(idle - dozeDelay) : 0)
  controls.hidden = intro > 0
  hud.hidden = intro > 0 || !!view
  paws.rig.visible = !hud.hidden
  if (view) {
    view.elapsed += dt
    if (view.automatic && !reducedMotion.matches)
      shadeEyes(1 - T.MathUtils.smoothstep(view.elapsed, 0.06, 0.61))
    if (view.greet && view.elapsed >= 0.84) {
      view.greet = false
      meow()
    }
    const wash = view.washAt == null ? -1 : view.elapsed - view.washAt
    if (wash >= 3.16) view.washAt = null
    if (view.washAt == null) view.orbitTime += dt
    const gesture = view.routine?.(
      view.elapsed,
      position,
      yaw + Math.PI,
      world.butterflies,
      dt
    )
    effects.update(
      position,
      (view.sleeping && view.washAt == null) || gesture?.sleep >= 0.98
    )
    view.pose(view.elapsed, jawOpening(), wash, view.orbitTime, gesture)
    time += dt
    const { distance, leap } = moveMouse(dt)
    world.update(time, dt, distance, leap, position, 0)
    engine.render(true, time)
    requestAnimationFrame(frame)
    return
  }
  if (intro > 0) {
    companion.update(dt, null, true)
    opening(dt)
    requestAnimationFrame(frame)
    return
  }
  mina.root.visible = false
  time += dt
  if (focus) {
    const age = time - focus.start
    if (
      age >= 6 ||
      climb ||
      (focus.p.distanceTo(position) < 0.32 && focus.story == null)
    )
      endSenses()
    else if (focus.turn) {
      const pose = focus.turn(age)
      yaw = pose.yaw
      pitch = pose.pitch
      if (pose.done) focus.turn = null
    }
  }
  const ox = position.x,
    oz = position.z
  if (climb) climbStep(dt)
  else {
    const onBoards = upstairs && floor && position.y === upstairs.deck
    for (let i = 0; i < 5; i++) move(dt / 5)
    if (!muted && onBoards && floor && position.y === upstairs.deck)
      boards.walk(Math.hypot(ox - position.x, oz - position.z))
  }
  const between =
    Math.abs(position.x - 9) < (squeezing ? 0.59 : 0.37) &&
    Math.abs(position.z - gateZ) < 0.31
  if (between && !squeezing && !muted && Math.abs(position.x - ox) > 0.0001)
    boards.squeeze()
  squeezing = between
  const splash = world.props.water.walk(
    position,
    yaw,
    floor && !climb,
    velocity
  )
  if (
    oz > -16.12 &&
    position.z <= -16.12 &&
    Math.abs(position.x + 4.95) < 0.61 &&
    floor
  )
    moment('door')
  if (splash === 'splash') {
    moment('splash')
    discover('puddle', puddleIndex(position))
  }
  const box = floor && !climb ? cartonIndex(position) : -1
  if (box >= 0 && !(book.current.album?.box & (1 << box))) discover('box', box)
  if (splash) effects.effect(splash)
  effects.update(position, drowsy)
  ambience.move(upstairs ? -19 : position.z, position, yaw)
  const { camera } = engine,
    { mouse } = world
  const speed = climb
    ? 1
    : Math.hypot(ox - position.x, oz - position.z) / Math.max(0.001, dt)
  step += speed * dt * 7
  crouch += ((sneak && !climb ? 0.11 : 0) - crouch) * (1 - Math.exp(-dt * 10))
  camera.position.copy(position)
  camera.position.y +=
    0.39 -
    (box >= 0 ? 0.145 : crouch) +
    (floor ? Math.sin(step) * speed * 0.011 : 0) -
    land
  camera.rotation.set(
    pitch + vy * 0.009 - (drowsy ? 0.07 * eyelids(idle - dozeDelay) : 0),
    yaw,
    0.009 * Math.cos(step * 0.5) * speed,
    'YXZ'
  )
  camera.updateMatrixWorld()
  const contact = paws.update(dt, speed, !floor && !climb, pitch)
  if (contact && !muted && floor && !climb && !upstairs && !inPuddle(position))
    effects.pawstep(speed, sneak, position.z < -16.12)
  $('#cameraKey').textContent = inBed ? 'Lehnout do pelíšku' : 'Posadit Mínu'
  const previousIndex = index,
    previousPoints = points
  playStory(dt, speed)
  rememberPose()
  if (
    !book.current.guest &&
    (time >= saveAt || index !== previousIndex || points !== previousPoints)
  )
    saveProgress()
  const { distance, leap } = moveMouse(dt)
  world.update(time, dt, distance, leap, position, speed)
  const cut = cinema.frame(
    time,
    camera,
    mina,
    position,
    speed,
    step,
    jawOpening(),
    floor,
    vy
  )
  if (cut) {
    hud.hidden = true
    paws.rig.visible = false
  }
  engine.render(cut || distance > 0 || catchTime !== null, time)
  drawPaws(camera)
  const barrier =
    position.x < 8.62 &&
    [7, -1, -9].find((z) => Math.abs(position.z - z) < 0.73 && position.y < 0.1)
  hint.hidden = !barrier && (time > 8 || completed())
  hint.textContent = barrier
    ? 'Přeskoč trám!  ·  ' +
      (matchMedia('(pointer:coarse)').matches ? 'Skok' : 'Mezerník')
    : matchMedia('(pointer:coarse)').matches
    ? 'Tažením se rozhlížej. Podrž ↑ a pojď blíž.'
    : 'Rozhlížej se myší. Stiskni M pro kočičí smysly.'
  if (!guidingChick() && !completed() && !barrier && aim.z < -14) {
    const chapter = index - (route.length - cottageRoute.length)
    const clues = [
      'Myška míří domů do chaloupky!',
      'Vklouzni za myškou do světnice.',
      'Podívej se pod okno mezi muškáty.',
      'Myška cupitá po běhounu ke stolu.',
      'Zkus se protáhnout pod stolem.',
      'Co se to šustlo u kredence?',
      'Myška utíká přes běhoun.',
      'Chyť myšku, než zaleze do dírky u kamen!',
    ]
    hint.hidden = false
    hint.textContent =
      position.z > -15 && chapter > 0
        ? 'Projdi brankou k otevřeným dveřím.'
        : clues[chapter] ?? ''
  }
  const nearby = floor && catchTime === null && atLadder(position)
  const blocked = cut || climb || upstairs || !floor || catchTime !== null
  companion.update(dt, blocked ? null : spokenHint(nearby, barrier), blocked)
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
        'Prozkoumej balíky slámy. Kočičí smysly ukážou cestu dolů.'
    else if (byGardenLadder)
      hint.textContent =
        'U plotu je žebřík na sousedovu půdu. Zkus k němu přijít!'
    else
      hint.textContent =
        'Vlevo u kamen je žebřík na půdu. Myška počká pod oknem.'
  }
  if (!climb && !upstairs) {
    task()
    if (!barrier && (!nearby || time < celebrationUntil)) {
      const text = storyHint()
      if (text) {
        hint.hidden = false
        hint.textContent = text
      }
    }
  }
  const local = !climb && !nearby && time >= celebrationUntil && localHint()
  if (local) {
    hint.hidden = false
    hint.textContent = local
  }
  if (exploring() && !upstairs && !local && !barrier && !nearby && time >= 9)
    hint.hidden = true
  if (focus?.hint && !barrier && !nearby && !upstairs) {
    hint.hidden = false
    hint.textContent = focus.hint
  }

  requestAnimationFrame(frame)
}
