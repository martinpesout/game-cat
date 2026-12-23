import { tracks, printIcon, portrait, optionsFor } from './trail.js?woodland1'

export function playTracks(step, voice, win, advance, leave) {
  const panel = document.createElement('dialog')
  panel.id = 'tracks'
  panel.setAttribute('aria-labelledby', 'trackTitle')
  document.body.append(panel)
  const quiz = step === 7,
    inspect = step === 1
  let answer = -1,
    solved = false,
    options,
    buttons,
    next
  function close() {
    if (!panel.isConnected) return
    voice.stop()
    panel.close()
    panel.remove()
    leave()
  }
  function round() {
    solved = false
    if (quiz)
      answer =
        answer < 0
          ? Math.floor(Math.random() * 7)
          : (answer + 1 + Math.floor(Math.random() * 6)) % 7
    else answer = 0
    options = quiz ? optionsFor(answer) : step === 2 ? [3, 0, 4] : [0, 5, 6]
    const title = inspect
      ? 'Otisk kopyta'
      : quiz
      ? 'Čí je to stopa?'
      : 'Která stopa patří koníkovi?'
    const cue = inspect ? 'shoePrint' : quiz ? 'shoeQuiz' : 'shoeFork'
    panel.innerHTML =
      '<header><button aria-label="Poslechnout">♫</button><h2 id="trackTitle">' +
      title +
      '</h2><button aria-label="Zavřít">×</button></header>' +
      '<div class="sample">' +
      (quiz ? printIcon(answer) : portrait(0) + (inspect ? printIcon(0) : '')) +
      '</div>' +
      '<section>' +
      (inspect
        ? ''
        : options
            .map(
              (i, k) =>
                '<button aria-label="' +
                tracks[i][0] +
                '">' +
                (quiz ? portrait(i) : printIcon(i)) +
                '<b>' +
                (k + 1) +
                '</b></button>'
            )
            .join('')) +
      '</section>' +
      '<footer aria-live="polite"></footer><button class="trackNext">✓ &nbsp; →</button>'
    const [play, exit] = panel.querySelectorAll('header button')
    play.onclick = () => voice.speak(cue)
    exit.onclick = close
    const info = panel.querySelector('footer')
    buttons = [...panel.querySelectorAll('section button')]
    next = panel.querySelector('.trackNext')
    next.hidden = !inspect
    next.setAttribute('aria-label', quiz ? 'Další stopa' : 'Pokračovat')
    next.onclick = () => {
      if (inspect) advance()
      if (quiz) round()
      else close()
    }
    if (inspect) info.textContent = tracks[0][1]
    buttons.forEach(
      (b, k) =>
        (b.onclick = () => {
          if (solved) return
          if (options[k] !== answer) {
            b.classList.add('retry')
            info.textContent = 'Zkus to ještě jednou.'
            voice.speak('shoeRetry')
            return
          }
          solved = true
          voice.stop()
          win()
          if (!quiz) advance()
          b.classList.add('correct')
          info.textContent =
            '✓ ' + tracks[answer][0] + ' · ' + tracks[answer][1]
          next.hidden = false
          next.focus()
        })
    )
    voice.speak(cue)
  }
  panel.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  panel.showModal()
  round()
  return {
    close,
    frame() {},
    keydown(e) {
      if (e.key === 'Tab') return
      e.preventDefault()
      if (e.repeat) return
      if (e.key === 'Escape') close()
      else if (e.code === 'Space' || e.key === 'Enter') {
        if (!next.hidden) next.click()
        else if (document.activeElement?.matches('#tracks button'))
          document.activeElement.click()
      } else buttons[Number(e.key) - 1]?.click()
    },
  }
}
