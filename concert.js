import { lines, recording } from './guide.js?concert'
import { challenge, species, rounds } from './species.js'

export function playConcert(flock, level, muted, record, spot, leave) {
  const dialog = document.querySelector('#concert')
  const $ = (s) => dialog.querySelector(s)
  const options = $('.birdChoices')
  const phrases = $('.phrases')
  let gap, playingBar, textHint
  function stage(value) {
    phase = value
    dialog.dataset.stage = value
    options.hidden = value === 'listen' || value === 'learn'
    phrases.hidden = value !== 'listen'
  }
  const again = $('.again'),
    next = $('.continue'),
    modes = $('.modes')
  const title = $('strong'),
    sub = $('small'),
    note = $('.feedback')
  let question,
    phase,
    queue,
    solo,
    clip,
    speech,
    serial = 0,
    mode,
    closed = false
  const bonus = () => level >= rounds.length
  function silence() {
    serial++
    clearTimeout(gap)
    playingBar = null
    clip?.pause()
    clip = null
    if (speech) window.speechSynthesis?.cancel()
    speech = null
    flock.sing(-1)
  }
  function say(id, then) {
    if (muted) return then?.()
    const token = serial
    const voice = (clip = new Audio(recording(id)))
    function finish() {
      if (token !== serial) return
      speech = null
      then?.()
    }
    voice.onended = finish
    voice.onerror = () => {
      if (token !== serial || clip !== voice) return
      clip = null
      const cs = window.speechSynthesis
        ?.getVoices()
        .find((v) => /^cs\b/i.test(v.lang))
      if (!cs) return finish()
      speech = new SpeechSynthesisUtterance(lines[id])
      speech.voice = cs
      speech.lang = 'cs-CZ'
      speech.onend = speech.onerror = finish
      window.speechSynthesis.speak(speech)
    }
    voice.play().catch(voice.onerror)
  }
  function sound(ids, show, done) {
    const token = serial
    function play(i) {
      if (token !== serial) return
      if (i === ids.length) {
        flock.sing(-1)
        done?.()
        return
      }
      const id = ids[i]
      if (show && !muted) flock.sing(id)
      if (muted) {
        note.textContent = 'Zvuk je vypnutý. Sleduj jména ptáčků.'
        title.textContent = ids.map((n) => species[n].name).join(' → ')
        done?.(true)
        return
      }
      const audio = (clip = new Audio(species[id].src))
      audio.volume = 0.68
      if (!show) {
        audio.onplaying = () => {
          if (token !== serial || clip !== audio) return
          playingBar = phrases.children[i]
          note.textContent = ids.length === 1 ? 'Kdo se ozval?' :
            i === 0 ? 'První ptáček' : 'Druhý ptáček'
        }
      }
      audio.onended = () => {
        if (token !== serial || clip !== audio) return
        if (!show) {
          playingBar = null
          phrases.children[i].style.setProperty('--played', '100%')
          if (i + 1 < ids.length) {
            note.textContent = 'A teď druhý…'
            gap = setTimeout(() => play(i + 1), 600)
            return
          }
        }
        play(i + 1)
      }
      audio.onerror = () => {
        if (token !== serial || audio !== clip) return
        clip = null
        title.textContent = ids.map((n) => species[n].name).join(' → ')
        note.textContent = 'Zvuk se nepodařilo přehrát. Zkus to podle jména.'
        flock.sing(-1)
        done?.(true)
      }
      audio.play().catch(audio.onerror)
    }
    play(0)
  }
  function preview() {
    silence()
    stage('learn')
    const b = species[solo]
    spot(solo)
    flock.display([solo], solo)
    options.replaceChildren()
    modes.hidden = true
    sub.textContent = 'Seznam se s ptáčky'
    title.textContent = b.name
    note.textContent = b.info
    next.hidden = false
    next.textContent = queue.length ? 'Další ptáček ›' : 'Zkusit hádanku ›'
    again.textContent = solo === 5 ? 'Bubnování' : 'Poslechnout'
    say('meet_' + b.id, () => sound([solo], true))
  }
  function start(selected) {
    silence()
    question = challenge(level, selected)
    mode = question.mode
    queue = bonus() ? [] : [[2, 3], [0, 5], [1, 4], [], []][level].slice()
    advance()
  }
  function advance() {
    if (queue.length) {
      solo = queue.shift()
      preview()
    } else ask()
  }
  function ask() {
    silence()
    question.reset()
    next.hidden = modes.hidden = true
    sub.textContent = bonus()
      ? 'Ptačí koncert · Další výzva'
      : 'Ptačí koncert · ' + (level + 1) + ' / ' + rounds.length
    flock.display(question.birds)
    options.replaceChildren(
      ...question.birds.map((id, j) => {
        spot(id)
        const btn = document.createElement('button')
        btn.innerHTML =
          '<b>' + (j + 1) + '</b><span>' + species[id].name + '</span>'
        btn.onclick = () => choose(id)
        return btn
      })
    )
    prompt()
  }
  function prompt(retry = false, replay = false) {
    silence()
    question.reset()
    again.textContent = '↻ Zopakovat'
    const name = mode === 'name'
    options.classList.toggle('conceal', name && !muted)
    if (!name) {
      stage('listen')
      title.textContent = '♫ Poslouchej…'
      note.textContent = retry ? lines.birdRetry : mode === 'pair' ? lines.birdPair : lines.birdSong
      phrases.children[1].hidden = mode !== 'pair'
      for (const bar of phrases.children) bar.style.setProperty('--played', '0%')
    }
    for (const b of options.children) {
      b.disabled = true
      b.classList.remove('right')
    }
    function ready(byText = false) {
      textHint = byText
      stage('ask')
      if (!byText) {
        title.textContent = name ? lines['find_' + species[question.answer[0]].id] : 'Teď hádej!'
        note.textContent = name && retry ? lines.birdRetry :
          mode === 'pair' ? 'Vyber ptáčka, který se ozval jako první.' :
          'Ťukni na ptáčka nebo stiskni číslo.'
      }
      for (const b of options.children) b.disabled = false
    }
    if (name) {
      ready()
      say('find_' + species[question.answer[0]].id)
    } else {
      const listen = () => sound(question.answer, false, ready)
      if (replay) listen()
      else
        say(
          retry ? 'birdRetry' : mode === 'pair' ? 'birdPair' : 'birdSong',
          listen
        )
    }
  }
  function choose(id) {
    if (phase !== 'ask') return
    const result = question.pick(id)
    if (!result) return
    silence()
    if (result === 'retry') {
      prompt(true)
      return
    }
    options.children[question.birds.indexOf(id)].classList.add('right')
    if (result === 'next') {
      if (!textHint) title.textContent = 'A teď druhý!'
      note.textContent = textHint ? 'Vyber druhého ptáčka.' : 'Který ptáček se ozval potom?'
      say('birdNext')
      return
    }
    stage('won')
    options.classList.remove('conceal')
    const last = level === rounds.length - 1
    if (!bonus()) record(level++)
    for (const b of options.children) b.disabled = true
    title.textContent = last ? 'Ptačí koncert je celý tvůj!' : 'Správně! ✦'
    note.textContent = last
      ? 'Všech pět hádanek je splněno.'
      : question.answer.map((i) => species[i].name).join(' a ')
    say(last ? 'concertHome' : 'birdWon', () => sound(question.answer, true))
    again.textContent = '↻ Poslechnout'
    modes.hidden = !bonus()
    next.hidden = bonus()
    next.textContent = 'Další kolo ›'
  }
  function repeat() {
    if (phase === 'won' || phase === 'learn') {
      silence()
      sound(phase === 'learn' ? [solo] : question.answer, true)
    } else prompt(false, true)
  }
  function close() {
    if (closed) return
    closed = true
    silence()
    dialog.close()
    flock.display(null)
    leave()
  }
  again.onclick = repeat
  next.onclick = () => (phase === 'won' ? start() : advance())
  for (const b of modes.children) b.onclick = () => start(b.dataset.mode)
  $('.leave').onclick = close
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dialog.showModal()
  start()
  return {
    close,
    keydown(e) {
      e.stopPropagation()
      if (e.code === 'Escape') {
        e.preventDefault()
        close()
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) repeat()
        return
      }
      if (!e.repeat && /^(Digit|Numpad)[1-4]$/.test(e.code))
        choose(question.birds[Number(e.code.at(-1)) - 1])
    },
    frame(camera, dt, reduced) {
      if (playingBar && clip?.duration > 0) {
        const percent = Math.min(100, 100 * clip.currentTime / clip.duration)
        playingBar.style.setProperty('--played', percent.toFixed(1) + '%')
      }
      options.style.width = flock.frame(camera, dt, reduced) + 'vh'
    },
  }
}
