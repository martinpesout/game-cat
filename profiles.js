import { route } from './world.js?story'

export const total = route.filter((stop) => stop[2] !== 'pass').length + 1
// Before free exploration a rescue was mandatory after the first catch.
export function rescued(save) {
  return save?.rescued ?? (!!save && save.index > 0 && !save.chick)
}
export function finished(save) {
  return save?.index === route.length && rescued(save)
}
const key = 'game-cat.players.v1'
function validSave(save) {
  if (save == null) return true
  return (
    (save.rescued === undefined || typeof save.rescued === 'boolean') &&
    Number.isInteger(save.index) &&
    save.index >= 0 &&
    save.index <= route.length &&
    Number.isInteger(save.points) &&
    save.points >= 0 &&
    save.points <= total &&
    Array.isArray(save.pose) &&
    save.pose.length === 5 &&
    save.pose.every(Number.isFinite) &&
    (!save.chick ||
      (Number.isFinite(save.chick.x) && Number.isFinite(save.chick.z)))
  )
}

export function profiles(storage, warn) {
  const players = [{ name: 'Host', guest: true }]
  let current = 0
  let writable = true,
    raw
  try {
    raw = storage().getItem(key)
    if (raw !== null) {
      const loaded = JSON.parse(raw)
      if (
        !Array.isArray(loaded) ||
        !loaded.every(
          (p) => typeof p?.name === 'string' && !p.guest && validSave(p.save)
        )
      )
        throw Error('Invalid save')
      // Preserve badges earned before all six garden piles counted.
      for (const { album } of loaded) {
        if (album?.pile === 7 && !album.pileVersion) {
          album.pile = 63
          album.pileVersion = 2
        }
      }
      players.push(...loaded)
    }
  } catch {
    writable = false
    warn()
  }
  function persist() {
    if (!writable) return
    try {
      const next = JSON.stringify(players.slice(1))
      if (next === raw) return
      if (storage().getItem(key) !== raw) {
        writable = false
        warn(
          'V jiné kartě je novější hra. Tady se postup neukládá. Obnov stránku.'
        )
        return
      }
      storage().setItem(key, next)
      raw = next
    } catch {
      warn()
    }
  }
  return {
    players,
    get current() {
      return players[current]
    },
    select(i) {
      if (!players[i]) return
      current = i
    },
    name(value, rename = false) {
      const name = value.trim()
      if (
        (rename && !current) ||
        !name ||
        name.length > 20 ||
        players.some(
          (p, i) =>
            (!rename || i !== current) &&
            p.name.toLocaleLowerCase('cs') === name.toLocaleLowerCase('cs')
        )
      )
        return false
      if (rename) this.current.name = name
      else current = players.push({ name }) - 1
      persist()
      return true
    },
    save(snapshot) {
      if (this.current.guest) return
      this.current.save = snapshot
      if (finished(snapshot)) this.current.won = true
      persist()
    },
  }
}

export function progress(player) {
  if (player.guest) return 'Bez ukládání'
  const s = player.save
  if (!s) return 'Nová hra'
  const nuts = [1, 2, 4].filter((bit) => player.album?.nuts & bit).length
  const place =
    finished(s) && nuts === 3
      ? 'Dohráno'
      : s.pose[0] > 9.5
      ? 'Za zahradou'
      : s.pose[1] >= 3
      ? 'Půda'
      : s.chick && (s.chick.called || s.index === route.length)
      ? s.chick.called
        ? 'Cesta ke kurníku'
        : 'Hledání kuřátka'
      : s.pose[2] < -15
      ? 'Chaloupka'
      : 'Zahrada'
  const mouse = route
    .slice(0, s.index)
    .filter((stop) => stop[2] !== 'pass').length
  const chick = rescued(s) ? 2 : s.chick?.called ? 1 : 0
  return (
    place +
    ' · 🐭 ' +
    mouse +
    '/' +
    (total - 1) +
    ' · 🐥 ' +
    chick +
    '/2 · 🐿️ ' +
    nuts +
    '/3'
  )
}

export function profileMenu(onChange) {
  const $ = (selector) => document.querySelector(selector)
  const dialog = $('#profiles'),
    field = $('#playerName'),
    form = $('#playerForm')
  const book = profiles(
    () => window.localStorage,
    (message) => {
      if (message) $('#saveWarning').textContent = message
      $('#saveWarning').hidden = false
    }
  )
  const button = $('#playerButton')
  let rename = false
  function edit(value) {
    rename = value
    field.value = rename ? book.current.name : ''
    field.setCustomValidity('')
    $('#saveName').textContent = rename ? 'Uložit' : 'Přidat'
    $('#rename').textContent = rename
      ? 'Přidat nový profil'
      : 'Přejmenovat můj profil'
  }
  function refresh() {
    $('#playerLabel').textContent =
      book.current.name + ' · ' + progress(book.current)
  }
  function choose(i) {
    if (i !== undefined) book.select(i)
    dialog.close()
    refresh()
    onChange()
  }
  button.onclick = () => {
    $('#rename').hidden = !!book.current.guest
    edit(false)
    $('#playerList').replaceChildren(
      ...book.players.map((player, i) => {
        const row = document.createElement('button')
        const name = document.createElement('strong'),
          info = document.createElement('span')
        name.textContent = player.name
        info.textContent = progress(player)
        if (player.won) info.textContent += '  ★'
        row.append(name, info)
        row.setAttribute('aria-pressed', String(player === book.current))
        row.onclick = () => choose(i)
        return row
      })
    )
    dialog.showModal()
  }
  $('#rename').onclick = () => {
    edit(!rename)
    field.focus()
    field.select()
  }
  $('#closeProfiles').onclick = () => dialog.close()
  field.oninput = () => field.setCustomValidity('')
  form.onsubmit = (e) => {
    e.preventDefault()
    if (book.name(field.value, rename)) choose()
    else {
      field.setCustomValidity(
        field.value.trim() ? 'Tohle jméno už někdo má.' : 'Vyplň přezdívku.'
      )
      field.reportValidity()
    }
  }
  refresh()
  return { book, refresh }
}
