import { tracks, portrait, printIcon } from './trail.js?woodland1'
import { species } from './species.js'
import { badges, stories, count } from './memories.js?frog-dialogue'
import { narrator, lines } from './guide.js?frog-dialogue'

export function album(muted, music) {
  const dialog = document.querySelector('#album')
  const $ = (s) => dialog.querySelector(s)
  const guide = narrator($('#voiceStatus'), muted, music)
  const narrow = matchMedia('(max-width:680px)')
  let player, chapter, selected
  const offsets = { tales: 0, prizes: 0, atlas: 0, guide: 0 }
  function pageSize() {
    return chapter === 'prizes' ? 9 : narrow.matches ? 1 : 2
  }
  function layout() {
    const size = pageSize()
    const items = Array.from(
      $(chapter === 'prizes' ? '#stamps' : '#' + chapter).children
    )
    const page = Math.floor(offsets[chapter] / size)
    const pages = Math.ceil(items.length / size)
    items.forEach((item, i) => {
      item.hidden = Math.floor(i / size) !== page
    })
    $('.pages').classList.toggle('single', pages === 1)
    $('#prevPage').disabled = page === 0
    $('#nextPage').disabled = page + 1 >= pages
    $('#pageNumber').textContent = page + 1 + ' / ' + pages
    $('#' + chapter).scrollTop = 0
  }
  function turn(delta) {
    if ($(delta < 0 ? '#prevPage' : '#nextPage').disabled) return
    guide.stop()
    const size = pageSize()
    offsets[chapter] = (Math.floor(offsets[chapter] / size) + delta) * size
    if (chapter === 'prizes') select(offsets.prizes, false)
    layout()
  }
  $('#prevPage').onclick = () => turn(-1)
  $('#nextPage').onclick = () => turn(1)
  narrow.onchange = () => {
    if (dialog.open) layout()
  }
  function read(button, id) {
    button.onclick = () => guide.speak(id)
    button.setAttribute('aria-label', 'Poslechnout si: ' + lines[id])
  }
  function paint(element, n, goal) {
    element.style.setProperty('--color', (100 * n) / goal + '%')
    element.classList.toggle('earned', n === goal)
  }
  function icon(element, i) {
    element.classList.toggle('frogArt', badges[i][0] === 'frog')
    element.classList.toggle('shoeArt', badges[i][0] === 'shoe')
    element.classList.toggle('hideArt', badges[i][0] === 'hideaway')
    element.classList.toggle('millArt', ['flour','transmission','acrobat','dormouse','balance'].includes(badges[i][0]))
    element.classList.toggle('concertArt', badges[i][0] === 'concert')
    element.classList.toggle('nestArt', badges[i][0] === 'nest')
    element.classList.toggle('walnutArt', badges[i][0] === 'nuts')
    element.classList.toggle('melodyArt', badges[i][0] === 'melody')
    element.classList.toggle('summitArt', badges[i][0] === 'summit')
    element.style.backgroundPosition =
      (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%'
  }
  function select(i, listen) {
    selected = i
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
    chapter = name
    if (chapter === 'prizes') offsets.prizes = selected
    guide.stop()
    for (const b of dialog.querySelectorAll('[data-page]')) {
      const active = b.dataset.page === name
      b.setAttribute('aria-pressed', active)
      $('#' + b.dataset.page).hidden = !active
    }
    layout()
  }
  for (const b of dialog.querySelectorAll('[data-page]'))
    b.onclick = () => {
      page(b.dataset.page)
      if (b.dataset.page === 'guide') guide.speak('welcome')
    }
  function close(escape = false) {
    if (!dialog.open) return
    dialog.close()
    finish(escape)
  }
  let finish
  $('#closeAlbum').onclick = () => close()
  dialog.oncancel = (e) => {
    e.preventDefault()
    close(true)
  }
  dialog.onkeydown = (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      e.stopPropagation()
      turn(e.code === 'ArrowRight' ? 1 : -1)
    }
    if (e.code === 'KeyJ') {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) close()
    }
  }
  return {
    dialog,
    close,
    open(p, save, onReturn) {
      if (player !== p) offsets.tales = offsets.atlas = offsets.guide = 0
      player = p
      let trail
      $('#owner').textContent = p.guest ? 'Host · bez ukládání' : p.name
      $('#closeAlbum').textContent = 'Zpět do hry ×'
      $('#tales').replaceChildren(
        ...stories({ ...save, album: p.album }).map(
          ([name, n, total, id, unit, story]) => {
            const leaf = $('template').content.firstElementChild.cloneNode(true)
            leaf.dataset.art = story
            leaf.querySelector('h3').textContent = name
            leaf.querySelector('p').textContent = lines[id]
            leaf.querySelector('small').textContent =
              n === total ? '✓ Splněno' : unit + ' · ' + n + ' / ' + total
            paint(leaf.querySelector('.picture'), n, total)
            read(leaf.querySelector('.listen'), id)
            const track = leaf.querySelector('.track')
            track.hidden = n === total
            track.querySelector('span').textContent = 'Ukázat cestu'
            track.onclick = () => {
              trail = story
              close()
            }
            return leaf
          }
        )
      )
      const tales = $('#tales')
      if (tales.children.length % 2) {
        const link = document.createElement('article')
        link.innerHTML =
          '<div class="picture atlasCover earned"></div><h3>Atlas zvířátek</h3><p>Poslechni si hlasy ptáčků a nauč se poznávat stopy.</p><button>Otevřít atlas →</button>'
        link.querySelector('button').onclick = () => page('atlas')
        tales.append(link)
      }
      const animals = [
        ...species,
        {
          id: 'mouse',
          name: 'Myška',
          info: 'Fousky mi pomáhají zkoumat úzké chodbičky. Můj domeček najdeš ve zdi chaloupky.',
          src: 'assets/squeak.mp3',
        },
        {
          id: 'chick',
          name: 'Kuřátko',
          info: 'Zobáčkem sbírám drobečky. Když se ztratím, volám maminku pípáním.',
          src: 'assets/chick.mp3',
        },
        {
          id: 'walnut',
          name: 'Veverka',
          info: 'Při skákání mezi větvemi udržuji rovnováhu huňatým ocasem.',
          src: 'assets/squirrel.mp3',
        },
        {
          id: 'nest',
          name: 'Ježek',
          info: 'Za šera hledám potravu čichem. Na zimu si stavím pelíšek ze suchého listí.',
        },
        {
          id: 'mill',
          name: 'Plch velký',
          info: 'Večer se vydávám za oříšky. Když šplhám po trámech, pomáhá mi huňatý ocas.',
        },
      ]
      animals.push({
        id: 'frog',
        name: 'Skokan',
        info: 'Odrazím se dlouhýma zadníma nohama. Když kolem proletí muška, lapím ji lepkavým jazykem.',
      })
      $('#atlas').replaceChildren(
        ...animals.map((a, i) => {
          const leaf = document.createElement('article')
          leaf.dataset.art = a.id
          const seen = i >= species.length || !!(p.album?.birds & (1 << i))
          leaf.innerHTML =
            '<div class="picture"></div><small></small><h3></h3><p></p>'
          const art = leaf.querySelector('.picture')
          if (a.latin) {
            art.classList.add('speciesArt')
            art.style.backgroundPosition = a.position
          }
          paint(art, Number(seen), 1)
          leaf.querySelector('small').textContent = a.latin
            ? seen
              ? '✓ ' + a.latin
              : 'Objev u krmítka'
            : a.id === 'mill' ? 'Ze mlýna' : a.id === 'frog' ? 'Od jezírka' : 'Ze zahrady'
          leaf.querySelector('h3').textContent = a.name
          leaf.querySelector('p').textContent = a.info
          if (a.src) {
            const play = document.createElement('button')
            play.textContent =
              a.id === 'woodpecker' ? '♫ Bubnování' : '♫ Poslechnout'
            play.onclick = () => guide.speak(null, a.src)
            leaf.append(play)
          }
          if (a.latin) {
            const credit = document.createElement('a')
            credit.href = 'assets/concert/credits.txt'
            credit.target = '_blank'
            credit.rel = 'noopener'
            credit.textContent = 'Autoři nahrávek'
            leaf.append(credit)
          }
          return leaf
        })
      )
      let earned = 0
      tracks.forEach(([name,detail],i)=>{
        const leaf=document.createElement('article')
        leaf.innerHTML='<div class="footPair">'+portrait(i)+printIcon(i)+'</div><small>Atlas stop</small><h3>'+name+'</h3><p>'+detail+'</p>'
        $('#atlas').append(leaf)
      })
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
      page('tales')
      finish = (escape) => {
        guide.stop()
        onReturn(trail, escape)
      }
      dialog.showModal()
    },
  }
}
