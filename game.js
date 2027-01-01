import { frogCount, frogStory } from './pond-layout.js?frog-dialogue'
import { pondEntry, pondTurn } from './pond.js?frog-leaves'
import { goals, cues, labels, shoeStep, trailAction, trailPoint, trailLines } from './trail.js?woodland1'
import { playTracks } from './tracking-game.js?woodland1'
import { hidingPose } from './hideaways.js?hideaways'
import { millCue, millAction, millStep, hatch, sluice, flourBend, walkingIntoMill } from './mill-story.js?gift'
import { playConcert } from './concert.js?cues'
import { completeConcert } from './species.js'
import { feeder, byFeeder } from './country.js?willows'
import { actions, groundAction } from './action.js?pond2'
import { byBells, playBells } from './bells.js?encore'
import { coop, byCoop, inCoop } from './coop.js'
import {
  tree,
  climber,
  treeInput,
  limbs,
  nuts,
  nutLanes,
  nearTree,
  top,
  angle,
  wrap,
} from './walnut.js'
import { discoveries, waypoint, turnTo, pawMarkers } from './senses.js?hideaways'
import { gameGuide, nestCue, narrator } from './guide.js?frog-dialogue'
import { album } from './album.js?frog-dialogue'
import { badges, collect, count, stories } from './memories.js?frog-dialogue'
import { moments, farewellDuration } from './moments.js?fly-aim2'
import { idleRoutine } from './idle.js'
import {
  bed,
  resting,
  inHideaway,
  hideawayIndex,
  nearbyHideaway,
  gateZ,
  bridgeZ,
} from './country.js?willows'
import { inPuddle, puddleIndex } from './play.js?hideaways'
import { foley } from './foley.js?neon-croak'
import { profileMenu, total, rescued, finished } from './profiles.js?frog-dialogue'
import { mouseMind, mouseFarewell, houseMouse } from './adventure.js?calls'
import { gardenLoft, atLadder, climbPose, loftAt } from './loft.js?hay'
import {
  soundtrack,
  kittenVoice,
  gardenSounds,
  floorboards,
  mouseVoice,
} from './music.js?woodland1'
import {
  portrait,
  idleDelay,
  dozeDelay,
  dozeDuration,
  eyelids,
} from './orbit.js?moments'
import { kitten } from './kitten.js?hideaways'
import { attachPaws, CONTACT_TIME } from './paws.js'
import * as T from 'three'
import { renderer } from './render.js?frog-leaves'
import { garden } from './garden.js?willows'
import { advance } from './physics.js?willows'
import { boxes, route, cottageRoute } from './world.js?story'
let effects,
  squeezing = false
const $ = (s) => document.querySelector(s)
const music = soundtrack($('#music'), $('#loftMusic'), $('#millMusic'))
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
const feederPoint = new T.Vector3(feeder.x,feeder.y,feeder.z)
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
  if (focus?.story != null && focus.story !== 'chick') return false
  if (index === route.length || focus?.story === 'chick') return true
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
  if(inside){
    if (!inside.busy) faceRoom()
    return
  }
  if (!running || journal.dialog.open || cinema.active || climb) return
  if (climbTree.active) {
    treeSense = time + 6
    const branch = limbs[climbTree.lane]
    if (branch && !reducedMotion.matches) {
      yaw = branch.a + Math.PI
      pitch = -0.25
    }
    return
  }
  choice ??= focus?.story
  intro = 0
  leavePortrait()
  endSenses()
  const q = world.rescue
  let p,
    id,
    label,
    story,
    barrier,
    extras = []
  const free =
    choice === undefined && (completed() || exploring() || position.x > 9.5)
  const nearby =
    free && !upstairs ? discoveries(book.current, world.toys, position) : []
  if (upstairs) {
    p = upstairs.landing
    label = 'Žebřík dolů'
  } else if (choice === 'frog' || (choice == null && position.x > 56 && position.z > 2.7)) {
    story = 'frog'
    p = position.x < 54.2 ? pondEntry : position.x < 56.4 ? pondTurn : world.frogs.goal()
    label = p === pondEntry || p === pondTurn ? 'Cesta k jezírku' : world.frogs.marker()
    id = 'frog'
  } else if (choice==='shoe' || (choice==null && position.x>27 && stage()<7 && !climbTree.active && !nearTree(position))) {
    story='shoe'
    const n=stage()
    p=goals[n]
    label=labels[n]
    if ((position.x-54)*(p.x-54)<0 && position.x>22) {
      p=trailPoint(54+Math.sign(p.x-54)*.35)
      label='Cesta za úly'
    }
  } else if (choice==='mill' || (choice==null && position.distanceTo(millGoal())<4)) {
    story='mill'
    p=millGoal()
    label=millStage()?'Vchod do mlýna':'Stavidla'
  } else if (choice === 'concert' || (choice == null && feederPoint.distanceTo(position) < 2.75)) {
    story = 'concert'
    label = 'Krmítko'
    p = feederPoint
  } else if (
    choice === 'nest' ||
    (choice == null && !world.hog.done &&
      (position.distanceTo(world.hog.goal(position)) < 3 ||
        (completed() && book.current.album?.nuts === 7)))
  ) {
    story = 'nest'
    id = world.hog.found ? 'nestLeaves' : 'nest'
    p = world.hog.goal(position)
    label = world.hog.found ? 'Listí pro ježka' : 'Ježek'
    if (!muted) rustle()
  } else if (
    choice === 'walnut' ||
    (choice == null &&
      book.current.album?.nuts !== 7 &&
      (position.distanceTo(tree) < 3.2 || completed()))
  ) {
    p = tree
    label = 'Ořešák'
    id = 'nuts'
    story = 'walnut'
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
        : choice === 'chick'
    story = chick ? 'chick' : 'mouse'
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
  if ((story === 'nest' || story === 'concert' || story === 'shoe' || story === 'mill' || story === 'frog') && position.x < 9 && position.z > -16) {
      // The hedges cannot be crossed away from the logs.
      barrier = beams.find(b => (position.z - b.z) * ((story === 'mill' || story === 'shoe' || story === 'frog' ? gateZ : p.z) - b.z) < 0 &&
        !beams.some(other => (position.z - other.z) * (b.z - other.z) < 0))
      if (barrier) {
        p = new T.Vector3(barrier.x, barrier.h, barrier.z)
        label = 'Přeskoč kládu'
      }
    }
  const byMill = p === entrance && position.x > 14.6 && position.x < 18.1 &&
    position.z > -1 && position.z < 2.9
  const next = byMill ? flourPoint : upstairs ? p : waypoint(position, p)
  if (next !== p) {
    label =
      byMill ? 'Moučné stopy' : next.z === gateZ ? 'Volné plaňky' : next.z === bridgeZ ? 'Lávka' : 'Dveře'
    id = next.z === gateZ ? 'gate' : null
    extras = []
  }
  focus = {
    p: next,
    label,
    extras,
    story,
    barrier,
    targetZ: story === 'mill' || story === 'shoe' || story === 'frog' ? gateZ : story === 'concert' ? feeder.z : world.hog.goal(position).z,
    start: time,
    hint: story === 'mill' && !barrier && (p === next || byMill) ? (millStage() ? 'Jdi po moučných stopách ke skulině v modré zdi.' : 'Najdi stavidla na břehu u mlýna.') : badges.find((b) => b[0] === id)?.[2],
    turn: reducedMotion.matches ? null : turnTo(position, yaw, pitch, next),
  }
  hud.classList.add('listening')
  if (!muted) {
    ambience.listen()
    if (p === next && story === 'chick') effects.peep(1)
    if (p === next && story === 'mouse') squeak.play()
    if(id && id!=='frog')companion.suggest(id)
  }
}
function drawPaws(camera) {
  if (!climb && focus) {
    markers.place(camera, focus.p, 0.39, focus.label, true)
    for (const extra of focus.extras) markers.place(camera, extra.p, 0.33)
  } else if (!climb && !upstairs && !world.frogs.busy && position.distanceTo(world.frogs.goal()) < 4.3) {
    markers.place(camera, world.frogs.goal(), .21, world.frogs.marker())
  } else if (!climb && !upstairs && position.distanceTo(goals[stage()])<4.6) {
    markers.place(camera,goals[stage()],.32,labels[stage()])
  } else if (!climb && !upstairs && millStage()<5 && position.distanceTo(millGoal())<5) {
    markers.place(camera,millGoal(),.43,millStage()?'Vchod do mlýna':'Stavidla')
  } else if (!climb && !upstairs && !book.current.album?.concert && position.distanceTo(feederPoint)<4.4) {
    markers.place(camera,feederPoint,.35,'Krmítko')
  } else if (!climb && !upstairs && !world.hog.done &&
    position.distanceTo(world.hog.goal(position)) < 4.8) {
    markers.place(camera, world.hog.goal(position), .31, world.hog.found ? 'Listí' : 'Ježek')
  } else if (
    !climb &&
    !upstairs &&
    !book.current.album?.nuts &&
    position.distanceTo(tree) < 4
  ) {
    markers.place(camera, tree, 0.84, 'Ořešák')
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
  const title = (focus?.story === 'frog' || (position.x > 56 && position.z > 2.7))
    ? 'Žabí svačina · ' + frogCount(book.current.album) + ' / 5'
    : (focus?.story==='shoe'||(position.x>28 && stage()>0 && stage()<7)) ? 'Ztracená podkova' : focus?.story==='mill' ? 'Starý mlýn' : helping()
    ? 'Ježkův domeček'
    : position.x > 9.5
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
  const tales = stories({
    index,
    rescued: !q.active,
    chick: q,
    album: book.current.album,
  })
  const earned = badges.filter(
    (b) => count(book.current, b) === (b[3] ?? 1)
  ).length
  $('.storyCount').textContent = tales.filter(([,n,total]) => n === total).length + '/' + tales.length
  $('.badgeCount').textContent = earned + '/' + badges.length
}
function reward(mouse = false) {
  points++
  score()
  if (!reducedMotion.matches)
    $('.storyCount').animate(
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
function allDone() {
  return completed() && frogCount(book.current.album)===5 && stage()===7 && millStage()===5 && book.current.album?.nuts === 7 && world.hog.done && book.current.album?.concert === completeConcert
}
function remainingStory() {
  if (book.current.album?.nuts !== 7) return 'Na ořešáku tě čeká veverka.'
  if (book.current.album?.nest !== 15) return 'Pomoz ježkovi připravit pelíšek pod jabloní.'
  if (book.current.album?.concert !== completeConcert) return 'U krmítka tě čeká Ptačí koncert.'
  if (millStage()<5)return 'Odhal tajemství starého mlýna.'
  if(stage()<7)return trailLines[cues[stage()]]
  if(frogCount(book.current.album)<5)return frogStory.frog
}
function showPlayer() {
  const active = world && loadedPlayer === book.current
  const saved = book.current.save
  const done = active ? completed() : finished(saved)
  $('#replay').hidden = !done
  $('main p').innerHTML = done
    ? remainingStory() ?? 'Všechna dobrodružství jsou hotová!<br>S Mínou se můžeš dál toulat.'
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
  // The horse already thanks Mína in shoeHome, even for a first badge.
  if (
    id !== 'shoe' && id !== 'frog' &&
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

let miniGame = null
let inside = null,
  roomCache = null,
  workbench = null,
  evict,
  preparing = null
let retryMillAt = 0
let roomTurn = null,
  threshold = 0
function millStage() {
  return millStep(book.current.album)
}
const entrance = new T.Vector3().copy(hatch),
  flourPoint = new T.Vector3().copy(flourBend),
  floodgate = new T.Vector3().copy(sluice)
const millGoal = () => (millStage() ? entrance : floodgate)
function prepareMill() {
  clearTimeout(evict)
  evict = null
  if (!preparing && performance.now() >= retryMillAt) {
    effects.prepareMill()
    preparing = Promise.all([
      import('./mill-room.js?pan-hangers'),
      import('./mill-games.js?mill-balance'),
    ])
      .then(([room, tools]) => {
        workbench = tools.workshop
        roomCache = room.millRoom(world.textures)
      })
      .catch((err) => {
        preparing = null
        retryMillAt = performance.now() + 8000
        console.warn('Mlýn se nepodařilo načíst', err)
      })
  }
  return preparing
}
function retireMill() {
  if (!roomCache || evict || inside) return
  evict = setTimeout(() => {
    evict = null
    if (inside) return
    roomCache?.dispose()
    roomCache = null
    preparing = null
  }, 30000)
}
function progressMill(n) {
  const album = (book.current.album ??= {})
  album.millStep = Math.max(n, millStage())
  world.mill.power(!!album.millStep)
  score()
  saveProgress()
}
function faceRoom() {
  const direction = inside.reveal()
  roomTurn = Math.atan2(-direction.x, -direction.z)
  pitch = inside.returning ? -0.38 : inside.tier === 7 || inside.errand==='pickup' ? -0.33 : -0.14
}
const millVoice = narrator(document.createElement('span'), () => muted, music)
function enterRoom(saved) {
  endSenses()
  inside = roomCache
  inside.reset(Math.max(2, millStage()), saved, book.current.album)
  inside.scene.add(engine.camera)
  if (!muted) boards.squeeze()
  controls.hidden = true
  hud.hidden = false
  $('#treePad').hidden = false
  music.inMill(true)
  effects.leaveGarden()
  ambience.pause()
  companion.leaveScene()
  velocity.setScalar(0)
  keys.clear()
  drag = null
  idle = 0
  setSneak(false)
  paws.rig.visible = true
  hud.classList.add('inMill')
  $('#task').textContent = 'Starý mlýn'
  threshold = 0.68
  yaw = inside.tier >= 4 ? Math.PI : 0
  pitch = -0.12
  roomTurn = null
  progressMill(2)
  if (!muted) {
    if (inside.errand) millVoice.speak(inside.errand==='carry' && inside.tier===7 ? 'millNut' : millCue(book.current.album))
    else if (!saved || millStage() === 2) millVoice.speak('mill' + millStage())
  }
  engine.invalidateHistory()
}
function exitRoom() {
  if (!inside || inside.busy || miniGame || journal.dialog.open) return
  millVoice.stop()
  engine.scene.add(engine.camera)
  inside = null
  hud.classList.remove('inMill')
  shadeEyes(0)
  controls.hidden = false
  $('#treePad').hidden = true
  yaw = 0
  pitch = -0.1
  velocity.setScalar(0)
  keys.clear()
  music.inMill(false)
  if (!muted) {
    boards.squeeze()
    ambience.play(position.z, position, yaw, time)
    companion.enable(true)
    if (allDone()) companion.announce('finished')
  }
  saveProgress()
  task()
  engine.invalidateHistory()
  transition()
}
function puzzle(kind) {
  keys.clear()
  drag = null
  playingWithLock = false
  document.exitPointerLock?.()
  companion.leaveScene()
  const explain = () => millVoice.speak('mill' + kind[0].toUpperCase() + kind.slice(1))
  music.journal(true)
  miniGame = workbench(
    kind,
    (k) => {
      millVoice.stop()
      if (!muted && !effects.puzzleWin()) tone(740)
      if (k === 'water') progressMill(1)
      if (k === 'gears') {
        progressMill(3)
        discover('transmission')
      }
      if (k === 'grain') {
        book.current.album.millErrand='pickup'
        progressMill(4)
      }
      if (k === 'scales') discover('balance')
    },
    () => {
      millVoice.stop()
      miniGame = null
      music.journal(false)
      if (inside) {
        if (kind === 'gears' && millStage() >= 3) {
          inside.solve(kind)
          if (!muted && !effects.lowerBridge()) boards.squeeze()
        }
        if (kind === 'grain' && millStage() >= 4) {
          inside.solve(kind)
          if(!muted)effects.pourGrain(3,true)
        }
      } else {
        effects.update(position, false)
        companion.enable(!muted)
        if (millStage()) {
          sense('mill')
          if (!muted) millVoice.speak('mill1')
        }
      }
      last = performance.now()
      if (document.hasFocus() && running) captureMouse()
      transition()
    },
    tone,
    effects,
    explain,
    () => millVoice.stop()
  )
  if (!muted) explain()
}
function actInMill() {
  const forward = (key('KeyW') || key('ArrowUp')) && !key('KeyS') && !key('ArrowDown')
  roomTurn = null
  return interactMill(inside.action(forward, yaw))
}
function interactMill(action) {
  leavePortrait()
  if (action === 'millHint') return sense('mill')
  if (action === 'exit') return exitRoom()
  if (action === 'nut' || action === 'pickNut') {
    millVoice.stop()
    velocity.setScalar(0)
    return
  }
  if (!roomCache && ['enterMill', 'water'].includes(action)) {
    prepareMill()
    return
  }
  if (action === 'enterMill') {
    rememberPose()
    enterRoom()
  } else if (['water', 'gears', 'grain', 'scales'].includes(action)) {
    puzzle(action)
  }
}
function roomFrame(dt) {
  const cam = engine.camera
  threshold = Math.max(0, threshold - dt)
  shadeEyes(threshold / 0.68)
  if (roomTurn !== null) {
    const d = roomTurn - yaw
    yaw +=
      Math.atan2(Math.sin(d), Math.cos(d)) *
      (reducedMotion.matches ? 1 : 1 - Math.exp(-7 * dt))
    if (Math.cos(d) > 0.999) roomTurn = null
  }
  const turn = key('ArrowRight') - key('ArrowLeft')
  if (turn) roomTurn = null
  yaw -= turn * dt * 1.9
  const wish = new T.Vector3(
    key('KeyD') - key('KeyA'),
    0,
    key('KeyS') + key('ArrowDown') - key('KeyW') - key('ArrowUp')
  )
  wish.normalize().applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
  velocity.lerp(
    wish.multiplyScalar(sneak ? 0.48 : key('ShiftLeft') ? 2 : 1.24),
    1 - Math.exp(-dt * 15)
  )
  const priorTier = inside.tier
  const state = inside.update(
    dt,
    velocity,
    yaw,
    pitch,
    cam,
    {
      cat: mina,
      tap: effects.nutTap,
      story(errand,cue) {
        book.current.album.millErrand=errand
        saveProgress()
        if(cue && !muted)millVoice.speak(cue)
      },
      crunch: effects.crunch,
      fed() {
        if (!muted) millVoice.speak('mill5')
      },
      earn(id) {
        if (id === 'dormouse') {
          delete book.current.album.millErrand
          progressMill(5)
        }
        discover(id)
        tone(610)
      },
      land(tier) {
        if (tier === 7) {
          discover('acrobat')
          if (!muted && inside.errand==='carry') millVoice.speak('millNut')
        }
        saveProgress()
      },
    },
    time
  )
  if (state.leaving) return exitRoom()
  if (state.bridgeReady && !muted) millVoice.speak('mill3')
  if (priorTier !== inside.tier && (priorTier === 3 || priorTier === 4)) saveProgress()
  paws.rig.visible = !state.cut
  paws.update(dt, state.speed, state.air, pitch)
  if (state.cut) roomTurn = null
  if (state.cut) velocity.setScalar(0)
  if (!state.air && !muted) boards.walk(state.speed * dt)
  if (state.point && !state.cut) {
    markers.place(cam, state.point, 0.17, '', true)
    if (state.extra) markers.place(cam, state.extra, 0.17)
  }
  markers.finish()
  const action = state.item === 'nut' ? 'nutMill' : (state.item ?? 'jump')
  showAction(action)
  hint.hidden = !state.message
  const directed = state.item === 'hop' || state.item === 'down'
  hint.textContent =
    (state.item
      ? (matchMedia('(pointer:coarse)').matches
          ? (directed ? 'Vpřed + ' : '') + actions[action].touch
          : directed ? '↑ + mezerník' : 'Mezerník') + ' · '
      : '') + state.message
  if (state.showCat) {
    inside.scene.add(mina.root)
    mina.root.visible=true
  }
  engine.render(true, time, inside.scene)
  if (state.showCat) {
    mina.root.visible=false
    engine.scene.add(mina.root)
  }
}

let details, loadingDetails=false, dugAt=-Infinity, lastCue
function stage() {
  return shoeStep(book.current.album)
}
function advanceTrail(){
  const n=stage()
  if(n>=7)return
  endSenses()
  const album=book.current.album??={}
  album.shoeStep=n+1
  if(n===6){
    world.greet()
    discover('shoe')
    if(!muted)effects.puzzleWin()
  }
  score()
  saveProgress()
  if(n!==1 && !miniGame) sayTrail(cues[n+1])
}
function sayTrail(id){
  lastCue=id
  if(!muted)millVoice.speak(id)
}
function updateTrail(){
  const n=stage()
  if(!details && !loadingDetails && position.x>19){
    loadingDetails=true
    import('./woodland.js?pond2').then(m=>{
      details=m.woodlandDetails(engine.scene,world.textures)
    }).catch(error=>{console.warn(error);setTimeout(()=>{loadingDetails=false},5000)})
  }
  details?.(position,n,focus?.story==='shoe',time,Math.max(0,time-dugAt))
  if(position.x<24||cinema.active||!floor)return
  const d=position.distanceTo(goals[n])
  const cue=n===2||n===3?'shoeFork':cues[n]
  if(d<3 && n<7 && lastCue!==cue)sayTrail(cue)
}
function interactTrail(n){
  if(n===1||n===2||n===3||n===7)return startActivity('shoe')
  if(n===5)return meow()
  if(n===4){
    paws.catchMouse(goals[n])
    dugAt=time+CONTACT_TIME
    nextSwipe=time+.84
    rustle()
  }
  advanceTrail()
}
function startActivity(id) {
  leavePortrait()
  endSenses()
  velocity.setScalar(0)
  keys.clear()
  drag = null
  playingWithLock = false
  document.exitPointerLock?.()
  companion.enable(false)
  effects.enable(false)
  music.pause()
  ambience.pause()
  controls.hidden = hud.hidden = pause.hidden = true
  paws.rig.visible = mina.root.visible = false
  engine.invalidateHistory()
  transition()
  const alreadyDone = allDone()
  const progress = count(book.current, badges.find(b => b[0] === id))
  function leave() {
    miniGame = null
    world.bells.update(2, true)
    engine.invalidateHistory()
    controls.hidden = hud.hidden = pause.hidden = false
    last = performance.now()
    if (!muted) {
      effects.enable(true)
      companion.enable(true)
      music.play()
      ambience.play(position.z, position, yaw, time)
    }
    if (document.hasFocus()) captureMouse()
    transition()
    if (!alreadyDone && allDone()) companion.announce('finished')
  }
  if(id==='shoe'){
    millVoice.stop()
    const n=stage()
    miniGame=playTracks(n,millVoice,()=>tone(760),advanceTrail,()=>{
      leave()
      if(stage()!==n && n!==1 && document.hasFocus())sayTrail('shoeRight')
    })
    return
  }
  const record = round => discover(id,round)
  function spot(i) {
    const album = book.current.album ??= {}
    if (album.birds & (1<<i)) return
    album.birds = (album.birds || 0) | (1<<i)
    saveProgress()
  }
  miniGame = id === 'concert'
    ? playConcert(world.songbirds,progress,muted,record,spot,leave)
    : playBells(audio,world.bells,progress,muted,record,leave)
}

// Escape may also release pointer lock asynchronously after the dialog closes.
// Treat that release as part of returning from the journal, not a second pause.
let journalEscapeUntil = 0
addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' && event.code !== 'Escape') return
  if (!journal.dialog.open) return
  event.preventDefault()
  event.stopImmediatePropagation()
  if (!event.repeat) journal.close(true)
}, true)
function openAlbum() {
  if (!running || journal.dialog.open || cinema.active || climb || inside?.busy) return
  millVoice.stop()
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
  journal.open(book.current, save, (choice, escape) => {
    last = performance.now()
    journalEscapeUntil = escape ? performance.now() + 750 : 0
    if (!escape) captureMouse()
    music.journal(false)
    if (!muted) {
      effects.enable(true)
      companion.enable(!inside)
      if(!inside)ambience.play(upstairs ? -19 : position.z, position, yaw, time)
    }
    if (inside && choice && choice!=='mill') exitRoom()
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
    mill:inside?{tier:inside.tier}:null,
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
  heardFrog.clear()
  frogVoiceUntil = 0
  world.frogs.reset(frogCount(book.current.album))
  lastCue=null
  dugAt=-Infinity
  if(inside){engine.scene.add(engine.camera);inside=null}
  hud.classList.remove('inMill')
  shadeEyes(0)
  world.mill.power(millStage()>0)
  endSenses()
  companion.reset(!saved)
  $('#newBadge').hidden = true
  cinema.reset()
  climbTree = climber()
  nutSwipe = null
  treeControls(false)
  mina.root.rotation.set(0, 0, 0)
  world.friend.reset(book.current.album?.nuts)
  world.hog.reset(book.current.album?.nest)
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
  millVoice.stop()
  miniGame?.close()
  companion.enable(false)
  effects?.enable(false)
  if (!running) return
  saveProgress()
  refresh()
  running = false
  journalEscapeUntil = 0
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
      music.restart(!!saved?.mill)
      music.blend(saved && saved.pose[1] >= 3 ? 1 : 0)
    }
    if (!muted) {
      music.play()
      ambience.play(
        fresh ? 0 : upstairs ? -19 : position.z,
        fresh ? null : position,
        yaw, fresh ? 0 : time
      )
    }
    captureMouse()
    if (!world) {
      $('#play span').textContent = 'Chystám zahradu…'
      engine ??= renderer()
      world = await garden(engine.scene, effects)
      engine.scene.add(engine.camera)
      paws = attachPaws(engine.camera)
      mina = kitten()
      engine.scene.add(mina.root)
    }
    engine.invalidateHistory()
    if (fresh) {
      reset(saved)
      if (saved?.mill) {
        await prepareMill()
        if (roomCache) enterRoom(saved.mill)
        else music.inMill(false)
      }
    }
    loadedPlayer = book.current
    menu.hidden = true
    hud.hidden = pause.hidden = false
    running = true
    companion.enable(!muted&&!inside)
    if(inside)ambience.pause()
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
  companion.enable(running && !muted && !inside)
  effects?.enable(running && !muted)
  if (muted) {
    millVoice.stop()
    voice?.stop()
    squeak?.stop()
    boards?.stop()
    music.pause()
    ambience?.pause()
  } else if (running) {
    music.play()
    if (!inside) ambience.play(upstairs ? -19 : position.z, position, yaw, time)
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
  if (miniGame || journal.dialog.open) {
    if (document.pointerLockElement) document.exitPointerLock?.()
    return
  }
  const lost = playingWithLock && !document.pointerLockElement
  playingWithLock = !!document.pointerLockElement
  if (lost && running && performance.now() >= journalEscapeUntil) stop()
}
onblur = () => {
  if (journal.dialog.open) return
  if (performance.now() >= journalEscapeUntil) return stop()
  // Leaving fullscreen can momentarily move focus to the browser.
  setTimeout(() => {
    if (!document.hasFocus() && !journal.dialog.open && running) stop()
  }, 750)
}
let callStart = -1,
  callDuration = 0.53
function meow() {
  if (!running || view?.washAt != null) return
  if(!inside && stage()===5 && trailAction(position,5))advanceTrail()
  const called = world.rescue.called
  if(!inside)world.rescue.call(position)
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
  if(inside)return
  if (climbTree.active) return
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
  if (view.hide != null) {
    world.props.hides[view.hide](0)
    engine.invalidateHistory()
  }
  view = null
  controls.classList.remove('viewing')
  $('#cameraKey').textContent = 'Posadit Mínu'
  transition()
}
function hide(i) {
  intro = idle = 0
  keys.clear()
  drag = null
  endSenses()
  velocity.setScalar(0)
  showAction('emerge')
  const respond = world.props.hides[i]
  view = {
    hide: i, elapsed: 0, orbitTime: 0,
    pose: hidingPose(i, engine.camera, mina, position, reducedMotion.matches, respond, () => {
      if (!muted && (i === 0 || i === 2)) boards.squeeze()
      else rustle()
      discover('hideaway', i)
    })
  }
  transition()
  engine.invalidateHistory()
}
function showPortrait(seated, automatic = false) {
  if (view?.hide != null) return leavePortrait()
  if (!running || !floor || catchTime !== null || byCoop(position)) return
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
  if(inside)return
  if (climbTree.active) {
    treeView = !treeView
    treeLook = treeView ? -0.92 : 0
    engine.invalidateHistory()
    return
  }
  if (view?.routine) leavePortrait()
  else showPortrait(true)
}
$('#portrait').onclick = togglePortrait
let climbTree = climber(),
  treeView = false,
  treeSense = 0,
  nutSwipe = null,
  treeLook = 0,
  lastGrip = 0,
  trunkPose = 0
function treeControls(on) {
  $('#treePad').hidden = !on
  controls.classList.toggle('climbing', on)
  showAction(on ? 'branch' : 'jump')
  $('#cameraKey').textContent = on ? 'Pohled' : 'Posadit Mínu'
}
function mount() {
  endSenses()
  climbTree.start(position)
  treeControls(true)
  lastGrip = treeSense = treeLook = trunkPose = 0
  treeView = false
  floor = false
  vy = 0
  velocity.setScalar(0)
  pitch = -0.16
  rustle()
  engine.invalidateHistory()
}
function reachableNut() {
  const i = nutLanes.indexOf(climbTree.lane)
  return i >= 0 && !(book.current.album?.nuts & (1 << i)) &&
    position.distanceTo(nuts[i]) <= 0.78 ? i : -1
}
function strikeNut() {
  if (climbTree.flight || world.friend.busy || nutSwipe) return
  const i = reachableNut()
  if (i < 0) {
    treeSense = time + 4
    return
  }
  paws.catchMouse(nuts[i])
  nutSwipe = { i, at: time + CONTACT_TIME }
  nextSwipe = time + 0.5
}
function treeFrame(dt) {
  const c = climbTree,
    camera = engine.camera
  const { forward, side } = treeInput(key)
  const before = position.clone()
  const flight = c.flight
  if (!nutSwipe) c.move(position, dt, forward, side)
  const speed = before.distanceTo(position) / Math.max(0.001, dt)
  if (!c.flight && c.lane >= 0)
    look(side * dt * 1.85, 0)
  if (flight && !c.flight) {
    rustle()
    engine.invalidateHistory()
    if (c.lane >= 0) {
      yaw = limbs[c.lane].a + Math.PI
      pitch = -0.19
    }
    treeLook = 0
  }
  if (!c.active) {
    treeControls(false)
    floor = true
    mina.root.rotation.set(0, 0, 0)
    mina.root.visible = false
    yaw = c.az + Math.PI
    pitch = -0.12
    return
  }
  const branch = limbs[c.lane]
  const option = c.options(position)[0]
  const bit = nutLanes.indexOf(c.lane)
  if (!branch && c.height >= top - 0.01 && !book.current.album?.summit)
    discover('summit')
  if (nutSwipe && time >= nutSwipe.at) {
    if (world.friend.fetch(nutSwipe.i)) {
      rustle()
      discover('nuts', nutSwipe.i)
      if (book.current.album?.nuts === 7)
        companion.announce(allDone() ? 'finished' : 'nutHome')
      tone(740)
    }
    nutSwipe = null
  }
  const mask = book.current.album?.nuts ?? 0
  const missing = bit >= 0 && !(mask & (1 << bit))
  const action = currentAction()
  const reach = action === 'nut'
  showAction(action)
  const t = c.flight ? c.flight.age / c.flight.seconds : 1
  const grip = Math.floor(Math.abs(c.phase) / Math.PI)
  if (grip !== lastGrip && !c.flight) {
    if (!muted) effects.pawstep(0.82, false, false)
    lastGrip = grip
  }
  const air = c.flight ? Math.sin(t * Math.PI) : 0
  const sideView = !branch || treeView || !!c.flight
  const targetGrip = branch || !c.height ? 0 : 1
  trunkPose = c.flight
    ? T.MathUtils.lerp(trunkPose, targetGrip, Math.min(1, dt * 6))
    : targetGrip
  mina.root.visible = sideView
  paws.rig.visible = !sideView
  if (sideView) {
    const a = angle(position)
    let facing = branch ? branch.a : a + Math.PI
    if (c.flight)
      facing +=
        wrap(c.flight.heading - facing) *
        (1 - T.MathUtils.smoothstep(t, 0.52, 1))
    mina.root.position.copy(position)
    mina.root.rotation.set(-Math.PI * 0.5 * trunkPose, facing, 0, 'YXZ')
    mina.animate(time, 0, 0, true, jawOpening(), -1, 0, {
      stride: Math.sin(c.phase),
      air: air * 0.67,
      descent: t,
      swat: nutSwipe?.at > time ? 1 : 0,
    })
    const cameraAngle = c.flight
      ? angle(c.flight.from) + treeLook + 0.88
      : a + treeLook + (branch ? 1.15 : 0.88)
    camera.position
      .copy(position)
      .add(
        new T.Vector3(
          1.48 * Math.sin(cameraAngle),
          0.43 - pitch,
          1.48 * Math.cos(cameraAngle)
        )
      )
    camera.lookAt(position.x, position.y + 0.14, position.z)
  } else {
    camera.position.copy(position)
    camera.position.y += 0.36 + Math.sin(c.phase * 2) * speed * 0.006
    camera.rotation.set(pitch, yaw, 0.009 * speed * Math.cos(c.phase), 'YXZ')
    camera.updateMatrixWorld()
    paws.update(dt, speed, false, pitch)
  }
  effects.update(position, false)
  ambience.move(position.z, position, yaw, time)
  const { distance, leap } = moveMouse(dt)
  world.update(time, dt, distance, leap, position, 0)
  engine.render(true, time)
  const touch = matchMedia('(pointer:coarse)').matches
  const jumpKey = touch ? 'Skok' : 'Mezerník'
  const back = touch ? '↓' : 'S / ↓'
  const help = treeSense > time
  const available = nutLanes.filter((i, j) => !(mask & (1 << j)))
  const next = available.sort(
    (i, j) => Math.abs(limbs[i].h - c.height) - Math.abs(limbs[j].h - c.height)
  )[0]
  let text = ''
  if (!branch) {
    if (
      option &&
      !(
        help &&
        next != null &&
        next !== option.i &&
        !available.includes(option.i)
      )
    ) {
      const n = nutLanes.indexOf(option.i)
      const label = n < 0 ? 'Vyhlídka' : mask & (1 << n) ? 'Větev' : 'K oříšku'
      markers.place(camera, option.p, 0.13, label, true)
      text = jumpKey + ' · ' + label + '   ' + back + ' · Dolů'
    } else if (next != null) {
      const b = limbs[next],
        delta = b.h - c.height
      const blockedFork =
        (next === 0 || next === 3) &&
        Math.abs(wrap(b.a - c.az)) > 1.4 &&
        Math.abs(delta) < 0.46
      const direction = blockedFork
        ? (touch ? '← →' : 'A D / ← →') + ' · Obejdi kmen z druhé strany'
        : Math.abs(delta) > 0.45
        ? delta > 0
          ? (touch ? '↑' : 'W / ↑') + ' · Výš'
          : back + ' · Níž'
        : wrap(b.a - c.az) < 0
        ? (touch ? '←' : 'A / ←') + ' · Doleva'
        : (touch ? '→' : 'D / →') + ' · Doprava'
      text = blockedFork
        ? direction
        : direction + '   ' + (touch ? '← →' : 'A D / ← →') + ' · Kolem kmene'
      if (help) markers.place(camera, b.point(0.91), 0.22, 'Větev', true)
    } else text = 'Všechny oříšky jsou doma!   ' + back + ' · Dolů'
  } else {
    if (!world.friend.busy && missing && help)
      markers.place(camera, nuts[bit], 0.16, '', true)
    if (option && help) markers.place(camera, option.p, 0.22, 'Přeskočit', true)
    text = world.friend.busy
      ? world.friend.carrying
        ? 'Veverka si nese oříšek…'
        : 'Veverka už běží…'
      : reach
      ? (touch ? 'Tlapka' : 'Mezerník') + ' · Pošťouchni oříšek'
      : missing
      ? (touch ? '↑' : 'W / ↑') + ' · Blíž k oříšku'
      : (option ? jumpKey + ' · Přeskoč na vedlejší větev   ' : '') +
        back +
        ' · Zpět ke kmeni'
    if (!missing && !world.friend.busy && mask === 7)
      text = 'Veverka má všechny oříšky!   ' + back + ' · Ke kmeni'
  }
  const cue = branch
    ? reach
      ? 'treeNut'
      : null
    : option && !help
    ? 'treeJump'
    : c.height < 1.1
    ? 'treeClimb'
    : null
  companion.update(dt, cue, !!c.flight || world.friend.busy)
  markers.finish()
  hint.hidden = !!c.flight
  hint.textContent = text
  $('#task').textContent = 'Veverčiny zásoby'
  if (time >= saveAt) saveProgress()
}

let displayedAction
function showAction(name) {
  if (displayedAction === name) return
  displayedAction = name
  const { label, touch } = actions[name]
  $('#jumpKey').textContent = label
  $('#jump span').textContent = touch
  $('#jump').classList.toggle('pawAction', !!actions[name].paw)
  $('#jump').setAttribute('aria-label', label)
}
function mouseInReach() {
  const active = index < route.length
    ? !via && mind.ready && mind.mode !== 'pass'
    : visitor.catchable
  return active && world.mouse.position.distanceTo(position) < 0.87
}
function nearestItem() {
  return world.hog.nearest(position, yaw) ?? world.props.nearest(position, yaw) ?? world.toys.nearest(position, yaw)
}
const heardFrog = new Set()
let frogVoiceUntil = 0
function updatePond() {
  const count = frogCount(book.current.album)
  const frogs = world.frogs
  if (position.x < 49 && !frogs.busy) return
  if (!(book.current.album?.frog & 1) &&
      (count > 0 || position.distanceTo(frogs.perch()) <= 3.2))
    discover('frog')
  const cue = count === 0 ? 'frogHelp' : count === 4 ? 'frogLast' : 'frogLeaves'
  if (count < 5 && !muted && !frogs.busy && !cinema.active &&
      time >= frogVoiceUntil && !heardFrog.has(cue) &&
      position.distanceTo(frogs.goal()) < 2.6) {
    heardFrog.add(cue)
    millVoice.speak(cue)
    frogVoiceUntil = time + (count === 0 ? 9 : 6)
  }
  if (!muted && !cinema.active && time >= frogVoiceUntil)
    frogs.listen(time, perch => effects.frogCall(perch, position, yaw))
  frogs.update(time, () => {
    if (!muted) effects.effect('flyCatch')
    if (count === 5) return
    const album = book.current.album ??= {}
    album.frogCount = count + 1
    endSenses()
    score()
    task()
    saveProgress()
    if (album.frogCount === 5) {
      if (!muted) {
        millVoice.speak('frogHome')
        frogVoiceUntil = time + 6
      }
    }
  }, (perch, insect) => {
    if (count !== 0 || reducedMotion.matches || !cinema.frog(time, engine.camera, perch, insect))
      return false
    endSenses()
    drag = null
    velocity.setScalar(0)
    return true
  })
}
function currentAction() {
  if (climbTree.active)
    return reachableNut() >= 0 && !world.friend.busy ? 'nut' : 'branch'
  if (!floor || climb || catchTime !== null) return 'jump'
  if (world.frogs.ready(position)) return 'swatFly'
  const choice = trailAction(position,stage()) ?? millAction(position,millStage()) ?? groundAction({
    ladder: atLadder(position) && (upstairs ? 'down' : 'up'),
    inHideaway: inHideaway(position),
    beam: position.y < 0.1 && beams.some(b =>
      Math.abs(position.x - b.x) < b.w / 2 + 0.1 &&
      Math.abs(position.z - b.z) < 0.98 &&
      (position.z - b.z) * Math.cos(yaw) > 0.1
    ),
    tree: nearTree(position),
    bells: byBells(position),
    concert: byFeeder(position),
    mouse: mouseInReach(),
    item: nearestItem(),
    position, velocity,
  })
  if (choice === 'jump' && !inHideaway(position) && nearbyHideaway(position, yaw) >= 0)
    return 'hide'
  return choice
}
function act() {
  if (!running || cinema.active || miniGame || climb || journal.dialog.open) return
  if (view?.hide != null) return leavePortrait()
  leavePortrait()
  if(inside)return actInMill()
  const action = currentAction()
  if (actions[action].paw) return swat()
  setSneak(false)
  if (climbTree.active) {
    if (!nutSwipe) {
      if (!climbTree.jump(position)) treeSense = time + 4
      else engine.invalidateHistory()
    }
    return
  }
  if (action === 'hide') return hide(nearbyHideaway(position, yaw))
  if (action === 'tree') {
    if (!swipe) mount()
    return
  }
  if (action === 'up' || action === 'down') {
    const room = atLadder(position)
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
  if (miniGame) return miniGame.keydown(e)
  if ($('#profiles').open || journal.dialog.open) return
  if (e.code === 'Escape') {
    if (e.repeat) return
    journalEscapeUntil = 0
  }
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
  if (view?.hide != null && e.code === 'Space') {
    e.preventDefault()
    return leavePortrait()
  }
  leavePortrait()
  if (climbTree.active && e.code === 'KeyX') return
  if (e.code === 'KeyX') {
    if (!e.repeat) setSneak(!sneak)
    return
  }
  if (climbTree.active && e.code.startsWith('Arrow')) e.preventDefault()
  keys.add(e.code)
  if (e.code === 'Escape' || e.code === 'KeyP') return stop()
  if (e.code === 'KeyM' && !e.repeat) sense()
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) act()
  }
}
onkeyup = (e) => {
  keys.delete(e.code)
  if (e.code === 'Escape' && journalEscapeUntil) {
    journalEscapeUntil = performance.now() + 750
    requestAnimationFrame(() => {
      if (running && !miniGame && !journal.dialog.open && document.hasFocus()) captureMouse()
    })
  }
}
function look(x, y) {
  if(inside?.busy)return
  if(inside && (x||y))roomTurn=null
  if (cinema.active) return
  if (climbTree.active && (climbTree.lane < 0 || treeView)) {
    treeLook = T.MathUtils.clamp(treeLook - x, -1.45, 0.62)
    pitch = T.MathUtils.clamp(pitch - y, -0.65, 0.33)
    return
  }
  if (focus && (x || y)) focus.turn = null
  yaw -= x
  pitch = T.MathUtils.clamp(pitch - y, -1.23, 1.19)
}
onpointerdown = (e) => {
  if (
    miniGame ||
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
  if (!running || miniGame || journal.dialog.open) return
  if (intro > 0 || climb || cinema.active || view?.hide != null) return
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
for (const button of document.querySelectorAll('#treePad button')) {
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId)
    keys.add(button.dataset.code)
  }
  button.onlostpointercapture = () => keys.delete(button.dataset.code)
}
$('#go').onpointerdown = (e) => {
  leavePortrait()
  e.target.setPointerCapture(e.pointerId)
  keys.add('KeyW')
}
$('#go').onlostpointercapture = () => keys.delete('KeyW')
$('#jump').onpointerdown = act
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
  if(inside)return actInMill()
  if (floor && !swipe && !climbTree.active && world.frogs.ready(position)) {
    paws.catchMouse(world.frogs.swat(position, time + CONTACT_TIME, frogCount(book.current.album)))
    nextSwipe = time + .48
    return
  }
  if(floor && !swipe && trailAction(position,stage()))return interactTrail(stage())
  const millEvent=floor && millAction(position,millStage())
  if(millEvent)return interactMill(millEvent)
  if (climbTree.active) return strikeNut()
  if (floor && !swipe && byFeeder(position)) return startActivity('concert')
  if (floor && !swipe && byBells(position)) return startActivity('melody')
  if (index < route.length && mouseInReach()) {
    moment('mouse', world.mouse.position)
    paws.catchMouse(world.mouse.position)
    catchTime = time
    nextSwipe = time + 0.48
    return
  }
  if (index === route.length && catchVisitor(0.87)) return
  const item = nearestItem()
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
    if (world.frogs.land(position,time,frogCount(book.current.album))) rustle()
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
function helping() {
  return focus?.story === 'nest' || (!world.hog.done && world.hog.goal(position).distanceTo(position)<2.9)
}
function playStory(dt, speed) {
  const hog = world.hog
  if (floor && !climb && hog.find(position)) {
    if (focus?.story === 'nest') endSenses()
    discover('nest', 0)
    rustle()
  }
  const { rescue, mouse, toys } = world
  if (rescue.update(time, dt, position, speed, effects.peep)) {
    if (focus?.story === 'chick') endSenses()
    reward()
    companion.announce(
      allDone() ? 'finished' : 'rescued'
    )
    celebrationUntil = time + 3
  }
  if (swipe && time >= swipe.at) {
    const { item, yaw: angle } = swipe
    swipe = null
    if (item && !item.opened && item.p.distanceTo(position) <= 1.3) {
      if (item.name === 'nest') {
        if (hog.sweep(item)) {
          if (focus?.story === 'nest') endSenses()
          discover('nest', item.i + 1)
          rustle()
          tone(hog.done ? 784 : 523)
          if (hog.done && allDone()) companion.announce('finished')
        }
      } else if (item.hit) {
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
    if (focus?.story === 'mouse' || !index) endSenses()
    if (index === 0) companion.announce('firstCatch')
    index++
    reward(true)
    catchTime = null
    if (index === route.length) {
      companion.announce(
        allDone() ? 'finished' : 'goodbye'
      )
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
  if(focus?.story==='mill')return millStage()?'Jdi po moučných stopách ke skulině v modré zdi.':'Stavidla jsou u mlýna na této straně potoka.'
  if(focus?.story==='frog' && !focus.barrier) return position.x<56 ? frogStory.frog : frogStory.frogHelp
  if(focus?.story==='shoe' && !focus.barrier)return trailLines[cues[stage()]]
  if (focus?.story === 'concert' && !focus.barrier) return 'Zůstaň na zahradě. Krmítko je kousek za brankou u živého plotu.'
  if (focus?.story === 'nest') return localHint()
  if (focus?.story === 'walnut') return 'Ořešák roste za lávkou, naproti zvoničce.'
  if (!focus && exploring() && time < 9 && position.z > 12)
    return 'Vlevo pípá kuřátko. Na cestě si hraje myška.'
  if (time - farewellAt < 3.3)
    return 'Chytila jsi myšku! Ještě na tebe vykoukne z dírky.'
  if (time < celebrationUntil)
    return completed()
      ? remainingStory() ?? 'Všechna dobrodružství splněna!'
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
      : 'Otoč se k hromádce listí.'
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
  const { x, y, z } = position
  if (focus?.barrier) return 'Přeskoč kládu a vydej se za tlapkou.'
  if (helping()) return world.hog.found
    ? 'Nahrň k jabloni tři hromádky listí. Tlapka ti ukáže další.'
    : 'U živého plotu něco šustí. Přijdi blíž k ježkovi.'
  if (world.hog.sleeping && position.distanceTo(world.hog.root.position) < 2.5)
    return 'Pššt… ježek už spí.'
  if (resting(position))
    return 'Lehni si do pelíšku · ' + (touch ? 'Mína' : 'C')
  if (inHideaway(position))
    return 'Schovaná! Ven vyskočíš · ' + (touch ? 'Skok' : 'Mezerník')
  if (nearbyHideaway(position, yaw) >= 0) return 'Tady se můžeš schovat!'
  if (x > 6 && x < 11.5 && Math.abs(z - gateZ) < 2)
    return 'Vedle zavřené branky se protáhneš mezi plaňkami.'
  if (x > 9.5) {
    if (Math.hypot(x - 26, z + 6) < 3.3)
      return 'Uvnitř zvoničky najdeš provaz. Z boku visí zvonečky.'
    if (x > 54 && z > 2.7) return 'Jezírko'
    if (x > 29 && x < 40) return 'Potichu… u ohrady se pase kůň.'
    if (x > 21.8) return 'Z cesty odboč ke zvoničce, nebo pokračuj za koníkem.'
    if (x > 16) return 'Od lávky uvidíš mlýnské kolo.'
    return 'Za lávkou najdeš zvoničku a koníka.'
  }
}
function spokenHint(nearby, barrier) {
  const { x, z } = position
  if (nearTree(position) && !book.current.album?.nuts) return 'treeStart'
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
  const cue = nestCue(world.hog, position)
  if (cue) return cue
  if (index === route.length || guidingChick()) return
  if (aim.z < -16 && z > -16 && z < -12) return 'cottage'
  if (position.distanceTo(world.mouse.position) > 3.2) return
  if (mind.hidden) return 'leaves'
  if (mind.mode === 'shy' && !sneak) return 'sneak'
}

function frame(now) {
  if (!running) return
  music.update(now, time)
  if (miniGame) {
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.1)
    last = now
    if($('#workshop').open){
      miniGame.frame(dt)
      requestAnimationFrame(frame)
      return
    }
    miniGame.frame(engine.camera, dt, reducedMotion.matches)
    world.update(time, 0, 0, 0, position, 0)
    engine.render(true, time)
    requestAnimationFrame(frame)
    return
  }
  if (journal.dialog.open) {
    requestAnimationFrame(frame)
    return
  }
  if (reducedMotion.matches && !cinema.drinking) cinema.cancel()
  const dt = Math.max(0, Math.min(0.09, (now - last) / 1000)) * cinema.rate
  last = now
  if(inside){
    roomFrame(dt)
    requestAnimationFrame(frame)
    return
  }
  if(position.x>9.2 && position.x<20 && position.z> -5 && position.z<5){
    if(!preparing||evict)prepareMill()
  }else retireMill()
  const inBed = resting(position)
  if (
    !view &&
    !cinema.active &&
    !intro &&
    !climb &&
    floor &&
    velocity.lengthSq() < 0.001 &&
    !(position.x > 56 && position.z > 2.7 && position.distanceTo(world.frogs.goal()) < 4) &&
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
      !inHideaway(position) &&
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
    if (view.hide != null) {
      hud.hidden = false
      markers.finish()
      hint.hidden = false
      hint.textContent = matchMedia('(pointer:coarse)').matches
        ? 'Ťukni na Ven pro návrat.' : 'Ven ze skrýše · Mezerník nebo pohyb'
    }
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
    ambience.move(upstairs ? -19 : position.z, position, yaw, time)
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
  if (climbTree.active) {
    treeFrame(dt)
    requestAnimationFrame(frame)
    return
  }
  if (focus?.barrier && floor && !cinema.active) {
    const z = focus.barrier.z
    if ((position.z - z) * (focus.targetZ - z) > 0) sense(focus.story)
  }
  if (focus) {
    if (focus.p === flourPoint && position.x <= 14.6) {
      focus.p = entrance
      focus.label = 'Vchod do mlýna'
      focus.turn = null
    }
    if (focus.story === 'frog' && !focus.barrier) {
      const next = focus.p === pondEntry && position.x >= 54.2 ? pondTurn :
        focus.p === pondTurn && position.x >= 56.4 ? world.frogs.goal() : null
      if (next) {
        focus.p = next
        focus.turn = null
        focus.start = time
        focus.label = next === pondTurn ? 'Cesta k jezírku' : world.frogs.marker()
      }
    }
    const age = time - focus.start
    if (
      age >= (focus.barrier || focus.p === entrance || focus.p === flourPoint ? 20 : 6) ||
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
  else if (!cinema.watchingFrog) {
    const onBoards = upstairs && floor && position.y === upstairs.deck
    for (let i = 0; i < 5; i++) move(dt / 5)
    if (!muted && onBoards && floor && position.y === upstairs.deck)
      boards.walk(Math.hypot(ox - position.x, oz - position.z))
  }
  if (roomCache && floor && !climb && !cinema.active && millStage() &&
      walkingIntoMill(position, velocity, yaw)) {
    interactMill('enterMill')
    requestAnimationFrame(frame)
    return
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
  const spot = floor && !climb ? hideawayIndex(position) : -1
  if (spot >= 0 && !(book.current.album?.hideaway & (1 << spot))) discover('hideaway', spot)
  if (splash) effects.effect(splash)
  effects.update(position, drowsy)
  ambience.move(upstairs ? -19 : position.z, position, yaw, time)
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
    (byCoop(position)
      ? 0.08 *
        T.MathUtils.smoothstep(position.z, coop.z - 0.79, coop.z - 0.36) *
        (1 - T.MathUtils.smoothstep(Math.abs(position.x - coop.x), 0.26, 0.55))
      : 0) -
    (spot >= 0 ? 0.145 : crouch) +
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
  updateTrail()
  updatePond()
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
    if (cinema.watchingFrog) controls.hidden = true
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
  const actionName = currentAction()
  showAction(actionName)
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

  if (
    floor &&
    byCoop(position) &&
    !inCoop(position) &&
    position.z < coop.z - coop.d / 2 &&
    !world.rescue.active
  ) {
    hint.hidden = false
    hint.textContent = 'Nakoukni za kuřátkem do kurníku.'
  }
  if (world.hog.done && !world.hog.sleeping && world.hog.root.position.distanceTo(position) < 3) {
    hint.hidden = false
    hint.textContent = 'Pelíšek je hotový! Podívej se na ježka.'
  } else if (floor && !climb && !cut && (actions[actionName].paw ||
      actionName === 'hide' || actionName === 'tree' || actionName === 'leap')) {
    const { label, touch } = actions[actionName]
    hint.hidden = false
    hint.textContent = (matchMedia('(pointer:coarse)').matches ? touch : 'Mezerník') +
      ' · ' + label
  }
  if (!cut && position.distanceTo(world.frogs.goal()) < 2.45 && !world.frogs.busy &&
      world.frogs.marker() === 'Skoč do listí') {
    hint.hidden = false
    hint.textContent = matchMedia('(pointer:coarse)').matches
      ? 'Vlez do listí a ťukni na Skok.'
      : 'Vlez do listí a stiskni mezerník.'
  }
  if (!cut && !focus && position.z < 3 && position.x>28 && stage()>0 && stage()<7 && actionName==='jump'){
    hint.hidden=false
    hint.textContent=labels[stage()]+(matchMedia('(pointer:coarse)').matches?'':' · M – kočičí smysly')
  }
  if (actionName === 'enterMill' && floor && !cut)
    hint.textContent = 'Projdi skulinou nebo ' + (matchMedia('(pointer:coarse)').matches ? 'ťukni na tlapku.' : 'stiskni mezerník.')
  if(!roomCache && (actionName==='enterMill'||actionName==='water')){
    hint.hidden=false
    hint.textContent=preparing?'Chystám mlýn…':'Mlýn se nenačetl. Za chvíli to zkusím znovu.'
  }
  requestAnimationFrame(frame)
}
