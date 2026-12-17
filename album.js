import { badges, stories, count } from './memories.js'
import { narrator, lines } from './guide.js'

export function album(muted) {
  const dialog = document.querySelector('#album')
  const $ = (s) => dialog.querySelector(s)
  const guide = narrator($('#voiceStatus'), muted)
  let player
  function read(button, id) {
    button.onclick = () => guide.speak(id)
    button.setAttribute('aria-label', 'Poslechnout si: ' + lines[id])
  }
  function paint(element, n, goal) {
    element.style.setProperty('--color', (100 * n) / goal + '%')
    element.classList.toggle('earned', n === goal)
  }
  function icon(element, i) {
    element.style.backgroundPosition =
      (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%'
  }
  function select(i, listen) {
    const b = badges[i],
      [id, title, hint, goal = 1] = b
    const n = count(player, b)
    icon($('#badgeArt'), i)
    paint($('#badgeArt'), n, goal)
    $('#badgeName').textContent = title
    $('#badgeHint').textContent = hint
    $('#badgeProgress').textContent =
      n === goal ? '✓ Získáno' : n + ' / ' + goal
    read($('#badgeVoice'), id)
    Array.from($('#stamps').children).forEach((el, j) =>
      el.setAttribute('aria-pressed', j === i)
    )
    if (listen) guide.speak(id)
  }
  function page(name) {
    guide.stop()
    for (const b of dialog.querySelectorAll('[data-page]')) {
      const active = b.dataset.page === name
      b.setAttribute('aria-pressed', active)
      $('#' + b.dataset.page).hidden = !active
    }
  }
  for (const b of dialog.querySelectorAll('[data-page]'))
    b.onclick = () => {
      page(b.dataset.page)
      if (b.dataset.page === 'guide') guide.speak('welcome')
    }
  function close() {
    if (!dialog.open) return
    dialog.close()
    finish()
  }
  let finish
  $('#closeAlbum').onclick = close
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dialog.onkeydown = (e) => {
    if (e.code === 'KeyJ' || e.code === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) close()
    }
  }
  return {
    dialog,
    open(p, save, chapter, resume, trail, onReturn) {
      player = p
      let picked = false
      $('#owner').textContent = p.guest ? 'Host · bez ukládání' : p.name
      $('#closeAlbum').textContent = resume ? 'Zpět do hry ×' : 'Zavřít ×'
      $('#tales').replaceChildren(
        ...stories(save).map(([name, n, total, id], i) => {
          const leaf = $('template').content.firstElementChild.cloneNode(true)
          leaf.querySelector('h3').textContent = name
          leaf.querySelector('p').textContent = lines[id]
          leaf.querySelector('small').textContent =
            n === total
              ? '✓ Splněno'
              : (i ? 'Kroky' : 'Chycení') + ' · ' + n + ' / ' + total
          paint(leaf.querySelector('.picture'), n, total)
          read(leaf.querySelector('.listen'), id)
          const track = leaf.querySelector('.track')
          track.hidden = n === total
          track.querySelector('span').textContent =
            trail === i ? 'Skrýt stopu' : 'Ukázat cestu'
          track.onclick = () => {
            picked = true
            trail = trail === i ? null : i
            close()
          }
          return leaf
        })
      )
      let earned = 0
      $('#stamps').replaceChildren(
        ...badges.map((b, i) => {
          const btn = document.createElement('button')
          const n = count(p, b),
            goal = b[3] ?? 1
          if (n === goal) earned++
          btn.title = b[1] + ' · ' + n + ' / ' + goal
          btn.setAttribute('aria-label', btn.title)
          btn.onclick = () => select(i, true)
          const pic = document.createElement('span')
          icon(pic, i)
          paint(pic, n, goal)
          btn.append(pic)
          return btn
        })
      )
      $('#badgeCount').textContent = earned + ' / ' + badges.length
      select(
        Math.max(
          0,
          badges.findIndex((b) => count(p, b) < (b[3] ?? 1))
        ),
        false
      )
      const input = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'
      for (const id of ['welcome', input, 'badges']) {
        const block = $('#' + (id === input ? 'inputHelp' : id))
        block.querySelector('p').textContent = lines[id]
        read(block.querySelector('button'), id)
      }
      page(chapter)
      // Restore mouse capture within the click/key gesture, before the async close event.
      finish = () => {
        guide.stop()
        if (resume || picked) onReturn(trail)
      }
      dialog.showModal()
      if (chapter === 'guide') guide.speak('welcome')
    },
  }
}
