import { frogStory } from './pond-layout.js?frog-dialogue'
import { trailLines } from './trail.js?woodland1'
import { millTasks } from './mill-story.js?gift'
import { badges } from './memories.js?frog-dialogue'

import { species } from './species.js'
const birdLines = Object.fromEntries(species.flatMap(b => [
  ['meet_'+b.id, b.name+'. '+b.info],
  ['find_'+b.id, 'Kde je '+b.name.toLowerCase()+'?']
]))
const millLines = Object.fromEntries(millTasks.map((v,i) => ['mill' + i, v]))
export const lines = {
  ...millLines,
  ...trailLines,
  ...frogStory,
  millCarry: 'Teď ho dones po bednách a přes lávku až nahoru k plchovi.',
  millFound: 'To je plch! Ztratil poslední oříšek. Vrať se po lávce dolů a podívej se do obilí u kamenů.',
  millNut: 'Polož oříšek před plcha. Potom kousek couvni.',
  millWait: 'Teď kousek couvni a počkej. Plch se trochu bojí.',
  millWater: 'Vidíš, kudy voda utíká? Ťukej na stavidla. Otevři cestu ke kolu a zavři oba boční odtoky.',
  millGears: 'Pomůžeme Míně spustit lávku. Vyber ozubené kolo a potom ťukni na čep. Zoubky sousedních kol do sebe musí zapadnout.',
  millGrain: 'Mezi zrníčky se něco leskne! Otoč korýtka tak, aby obilí steklo do násypky a odkrylo oříšek.',
  millScales: 'Zkus vyvážit pytlík mouky. Ťukni na závaží a Mína ho položí na druhou misku. Dalším ťuknutím ho sundáš. Obě misky mají být stejně vysoko.',

  ...birdLines,
  birdSong: 'Kdo se ozval?',
  birdPair: 'Kdo se ozval jako první a kdo potom?',
  birdRetry: 'Zkus to ještě jednou od začátku.',
  birdNext: 'Správně! A kdo byl druhý?',
  birdWon: 'Správně!',
  concertHome:'Poznáš všechny zpěváčky! U krmítka tě čekají další hádanky.',
  nestLeaves: 'U jabloně jsou tři hromádky. Přijdi ke každé a hrábni tlapkou. Z listí bude teplý pelíšek.',
  nestHome: 'Ježek je v teple. Až půjdeš kolem jabloně, našlapuj potichu.',
  treeStart: 'Slyšíš to šustění? Vyskoč na kmen a podívej se, kdo tam bydlí!',
  treeClimb: 'Šipkou nahoru šplháš výš. Šipkou dolů zase slezeš.',
  treeJump: 'Vidíš zlatou tlapku? Teď můžeš skočit na větev.',
  treeNut: 'Tady je oříšek! Pošťouchni ho tlapkou a veverka si pro něj přijde.',
  nutHome:
    'Veverka už má všechny tři oříšky. Zkus se za ní ještě někdy vyšplhat!',
  intro:
    'Vítej u nás na Moravě! Dneska se na svět podíváš očima koťátka. Jmenuje se Mína. Zkus s ní chytit myšku, nebo doveď ztracené kuřátko domů. A klidně se cestou pořádně vyřádi v listí! Za svoje lumpárny získáš obrázky do knížky.',
  callChick: 'Tady je to malé pískle! Zkus na něj jemně zamňoukat.',
  waitChick: 'Jejda, kuřátko se leklo. Chvilku na něj počkej.',
  rescued: 'Podívej, už je u kurníku! Děkuju, že jsi mu pomohla.',
  firstCatch: 'Máš ji! A hele, už zase utíká. Kampak se asi schová?',
  beam: 'Vidíš ten trám? Přijdi k němu blíž a skoč!',
  cottage: 'Myška vběhla do chaloupky. Dveře jsou otevřené, pojď za ní.',
  goodbye: 'Vidíš ta ouška v dírce? Myška už je doma. To byla ale honička!',
  gate: 'Branka je zavřená. Ale vedle ní jsou dvě volné plaňky. Tudy se Mína protáhne.',
  ladder: 'Kam asi vede ten žebřík? Přijď až k němu a místo skoku můžeš vyšplhat nahoru.',
  stamp:
    'Do knížky přibyl první odznáček! Schválně se někdy podívej, co se vybarvilo.',
  finished:
    'Všechna dobrodružství jsou za námi. A teď? Celá vesnice je tvoje! Co takhle prozkoumat cestu za potokem?',
  welcome:
    'Vítej na zahradě! Tohle je Mína. Pojď se s ní projít. Na cestě čeká myška a vlevo pod jabloní pípá kuřátko. Začni, kde chceš. V knížce vyber zelenou tlapku pod obrázkem. Zlatá stopa ti pak ukáže cestu.',
  keys: 'Šipkou nahoru jdeš dopředu. Myší se rozhlížej. Mezerníkem Mína skočí. U jablíčka ho zmáčkni a Mína do něj šťouchne. Kliknutím hrábneš tlapkou. Písmenem kvé zamňoukáš. Iks zapne plížení. Knížku otevřeš klávesou jot.',
  touch:
    'Drž šipku a Mína půjde dopředu. Tažením prstu se rozhlédni. Tlačítkem vpravo dole Mína skočí. Když má něco na dosah, objeví se tam tlapka. Zkus na ni ťuknout!',
  mouse: 'Vidíš myšku? Pojď blíž, až na ni Mína dosáhne tlapkou.',
  follow: 'Myška se rozběhla! Sleduj stopu s tlapkou a běž za ní.',
  leaves: 'Copak to v listí šustí? Rozběhni se a skoč do hromádky. Nebo se u ní zastav a rozhrábni ji tlapkou.',
  sneak:
    'Teď pěkně potichu. Zkus se k myšce připlížit. Když se lekne, chvilku počkej.',
  mouseHome:
    'Myška mi ze své dírky ještě zamávala vousky. Zase si spolu zahrajeme!',
  chick: 'Slyšíš pípání u jabloně? Dojdi pomalu ke kuřátku a zamňoukej.',
  escort:
    'Kuřátko už ti věří. Jdi pomalu vedle něj až ke kurníku. Když se lekne, zastav.',
  chickHome: 'Kuřátko je doma! Celou cestu mi pípalo do ouška.',
  badges:
    'Tak si vyber obrázek. Povím ti, co s Mínou vyzkoušet. Až se ti to povede, obrázek se vybarví.',
  ...Object.fromEntries(badges.map(([id, , hint]) => [id, hint])),
}

export function nestCue(hog, player) {
  if (hog.done)
    return hog.sleeping && player.distanceTo(hog.root.position) < 2.5
      ? 'nestHome'
      : null
  if (player.z < -0.48 || player.distanceTo(hog.goal(player)) > 4.8) return null
  return hog.found ? 'nestLeaves' : 'nest'
}

export const recording = (id) =>
  'assets/guide/' +
  id +
  '.mp3?v=JOb88R-v4' +
  ({ frogHelp: '-leaves', mill3: '-gift', mill4: '-gift', millNut: '-gift', millGrain: '-gift', dormouse: '-gift', keys: '-action', touch: '-action', ladder: '-action', leaves: '-action', nuts: '-cs3', yarn: '-cs3', finished: '-walnut', melody: '-cs4', badges: '-cs2' }[id] || '')

export function narrator(status, muted, music) {
  let clip, utterance
  function stop() {
    if (clip || utterance) music.duck(false)
    clip?.pause()
    clip = null
    const cancel = !!utterance
    utterance = null
    if (cancel) window.speechSynthesis?.cancel()
    status.textContent = ''
  }
  function speak(id, sample) {
    stop()
    if (muted()) {
      status.textContent = 'Zapni zvuk v hlavní nabídce.'
      return
    }
    function fallback() {
      clip = null
      const synth = window.speechSynthesis
      const voices = synth?.getVoices() ?? []
      const cs = voices.filter((v) => /^cs\b/i.test(v.lang))
      if (!synth || (voices.length && !cs.length)) {
        music.duck(false)
        status.textContent = 'Český hlas není na tomto zařízení dostupný.'
        return
      }
      const line = (utterance = new SpeechSynthesisUtterance(lines[id]))
      line.lang = 'cs-CZ'
      if (cs.length)
        line.voice =
          cs.find((v) => /Jakub|Pavel|Antonín|\bMale\b/i.test(v.name)) ?? cs[0]
      line.rate = 0.91
      line.onend = line.onerror = (event) => {
        if (utterance !== line) return
        utterance = null
        music.duck(false)
        if (event.type === 'error')
          status.textContent = 'Hlas se nepodařilo přehrát.'
      }
      synth.speak(line)
    }
    if (!sample && !Object.hasOwn(lines, id)) return
    const audio = (clip = new Audio(sample ?? recording(id)))
    music.duck(true)
    audio.onended = () => {
      if (clip === audio) stop()
    }
    audio.onerror = () => {
      if (clip !== audio) return
      if (!sample) return fallback()
      stop()
      status.textContent='Nahrávku se nepodařilo přehrát.'
    }
    audio.play().catch(audio.onerror)
  }
  return { speak, stop }
}

// Keep at most one announcement. Situational hints must still apply when spoken.
export function gameGuide(music, makeClip = (src) => new Audio(src)) {
  const heard = new Set()
  let clip, pending, candidate, age, quiet, enabled, pendingAge
  function release() {
    clip = null
    music.duck(false)
    quiet = 5
  }
  function play() {
    const current = clip
    music.duck(true)
    current.play().catch(() => {
      if (current === clip && enabled) release()
    })
  }
  function speak(id) {
    heard.add(id)
    candidate = null
    clip = makeClip(recording(id))
    const current = clip
    clip.onended = clip.onerror = () => {
      if (current === clip) release()
    }
    play()
  }
  const priority = [
    'stamp',
    'firstCatch',
    'rescued',
    'goodbye',
    'nutHome',
    'finished',
  ]
  return {
    reset(newGame) {
      clip?.pause()
      release()
      heard.clear()
      pending = newGame ? 'intro' : null
      quiet = newGame ? 0.9 : 4
      candidate = null
      enabled = false
    },
    leaveScene() {
      clip?.pause()
      release()
      candidate = pending = null
      enabled = false
    },
    enable(value) {
      if (enabled === value) return
      enabled = value
      if (!enabled) {
        clip?.pause()
        music.duck(false)
      } else if (clip) play()
    },
    suggest(id) {
      if (
        enabled &&
        !clip &&
        !pending &&
        quiet <= 0 &&
        !heard.has(id) &&
        lines[id]
      )
        speak(id)
    },
    announce(id) {
      if (!enabled || heard.has(id) || pending === 'intro') return
      if (priority.indexOf(id) <= priority.indexOf(pending)) return
      pending = id
      pendingAge = 0
      quiet = Math.min(quiet, 1.5)
    },
    update(dt, hint, blocked) {
      if (!enabled) return
      if (pending === 'firstCatch' && (pendingAge += dt) > 5) pending = null
      if (clip) return
      quiet -= dt
      if (pending === 'intro' && quiet <= 0) {
        pending = null
        speak('intro')
        return
      }
      if (blocked || !hint || candidate !== hint) {
        candidate = blocked ? null : hint
        age = 0
      } else age += dt
      if (blocked || quiet > 0) return
      if (pending) {
        speak(pending)
        pending = null
      } else if (
        hint &&
        age >= (hint === 'waitChick' ? 0.25 : 1.6) &&
        !heard.has(hint)
      ) {
        speak(hint)
      }
    },
  }
}
