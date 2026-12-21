import {
  headrace,
  initialGates,
  sluiceFlow,
  sluiceHint,
  sluiceHit,
} from './sluices.js'
import {
  shafts,
  train,
  teeth,
  flow,
  weights,
  weightSum,
} from './mill-story.js?four'

const labels = {
  water: [
    'Stavidla na potoce',
    'Pusť ke kolu plný proud a zavři oba odtoky do potoka.',
  ],
  gears: [
    'Mlynářův převod',
    'Vyber kolo a potom čep. Ťuknutím na nasazené kolo ho sundáš.',
  ],
  grain: ['Cesta obilí', 'Otoč korýtka. Zrní musí dopadnout do násypky.'],
  scales: [
    'Mlynářovy váhy',
    'Ťukni na závaží dole. Dalším ťuknutím ho sundáš z misky.',
  ],
}
const victory = {
  water: 'Voda roztáčí kolo! Hledej skulinu ve zdi mlýna.',
  gears: 'Převod se točí! Podívej, lávka se spouští.',
  grain: 'Zrní propadá sítem. Podívej se po oříšku!',
  scales: 'Obě misky váží stejně!',
}
const tau = 2 * Math.PI
export function workshop(kind, win, back, tone, effects, explain, stopVoice) {
  const panel = document.querySelector('#workshop')
  const $ = (s) => panel.querySelector(s)
  const canvas = $('canvas'),
    c = canvas.getContext('2d')
  const msg = $('p'),
    again = $('.more'),
    help = $('.help')
  const listen = $('.listen')
  const proceed = $('.back')
  listen.onclick = explain
  listen.hidden = false
  let note = -1
  const rack = [20, 16, 12, 24],
    slots = [0, 0, 0, 0]
  const water = kind === 'water',
    scale = kind === 'scales',
    gears = kind === 'gears'
  const grain = kind === 'grain'
  const state = water ? initialGates.slice() : [-1, 1, 1, 1]
  let sel = 0,
    drag = null,
    done = false,
    closed = false,
    clock = 0,
    angle = 0,
    bits = 0,
    target = 0,
    hint = -1,
    changed = 0
  let progress = 0
  const wood = new Image()
  wood.src = 'assets/oak.jpg'
  function round(x, y, r, fill, line = '#351e12', width = 3) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = fill
    c.fill()
    if (line) {
      c.lineWidth = width
      c.strokeStyle = line
      c.stroke()
    }
  }
  function stroke(x, y, a, b, w, col) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
  }
  function text(s, x, y, size = 25, col = '#fff1cc') {
    c.fillStyle = col
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + size + 'px Georgia'
    c.fillText(s, x, y)
  }
  function timber(x, y, w, h, tint = '#79451c66') {
    c.fillStyle = '#956036'
    c.fillRect(x, y, w, h)
    if (wood.naturalWidth) c.drawImage(wood, x, y, w, h)
    c.fillStyle = tint
    c.fillRect(x, y, w, h)
    c.strokeStyle = '#321907'
    c.lineWidth = 3
    c.strokeRect(x, y, w, h)
    stroke(x, y + 2, x + w, y + 2, 2, '#ffd59377')
  }
  function gear(x, y, n, a, lit = false) {
    const r = n * 4.5
    c.save()
    c.translate(x, y)
    c.rotate(a)
    const path = new Path2D()
    for (let j = 0; j < n; j++) {
      for (const [d, dr] of [
        [-0.5, -6],
        [-0.31, -6],
        [-0.18, 6],
        [0.18, 6],
        [0.31, -6],
      ]) {
        const theta = (tau * (j + d)) / n
        path.lineTo(Math.cos(theta) * (r + dr), Math.sin(theta) * (r + dr))
      }
    }
    path.closePath()
    c.save()
    c.translate(4, 6)
    c.fillStyle = '#1f100b'
    c.fill(path)
    c.restore()
    c.save()
    c.clip(path)
    timber(
      -r - 7,
      -r - 7,
      2 * r + 14,
      2 * r + 14,
      lit ? '#ffbf3688' : '#aa682a66'
    )
    c.restore()
    c.strokeStyle = lit ? '#ffed97' : '#3a1c0c'
    c.lineWidth = 2
    c.stroke(path)
    round(0, 0, r - 14, '#75442155', '#ffc776aa', 2)
    for (let k = 0; k < 6; k++) {
      c.rotate(tau / 6)
      stroke(0, 0, r - 16, 0, 10, '#4e260e88')
      stroke(0, -2, r - 18, -2, 4, '#e1ac7288')
      round(r - 21, 0, 3, '#554332', '#2b1d12', 1)
    }
    round(0, 0, 19, '#664324')
    round(0, 0, 12, '#201915', '#edbd7b', 2)
    c.restore()
  }
  function pin(x, y, active) {
    if (active) round(x, y, 33, '#febe4255', '#ffe6a1', 4)
    round(x + 4, y + 3, 13, '#281309')
    round(x, y, 11, '#aa8a5c')
    round(x - 2, y - 2, 7, '#ebc488', null)
  }
  function wheels() {
    const turning = train(slots)
    if (progress && !done) {
      const beat = Math.floor((clock - changed - 0.26) / 0.34)
      if (beat > note && beat < shafts.length) {
        note = beat
        effects.gearNote(note)
      }
      if (note >= 0)
        round(
          shafts[note],
          158,
          4.5 * teeth[note] + 14,
          '#facc4955',
          '#ffdf81',
          5
        )
    }
    timber(26, 27, 948, 269, '#45220599')
    const drop = drag?.moved ? slotAt(drag.x, drag.y) : -1
    if (drag?.moved && drag.slot !== null && drag.y >= shelfY) {
      c.fillStyle = '#ffdb7233'
      c.fillRect(12, shelfY, 976, 555 - shelfY)
    }
    const moving = drag?.n || sel
    const row = [16, ...slots, 16]
    for (const [j, n] of row.entries()) {
      const x = shafts[j]
      if (j > 0 && j < 5) text(j, x, 37, 20)
      if (n && !(drag?.moved && drag.slot === j - 1))
        gear(
          x,
          158,
          n,
          (((j % 2 ? -1 : 1) * clock * 9 + (j % 2 ? Math.PI : 0)) / n) *
            (j <= turning ? 1 : 0),
          j <= turning || (sel === n && j > 0 && j < 5)
        )
    }
    // Draw the hubs last so even a jammed pair can be picked up.
    for (const [j, x] of shafts.entries()) {
      pin(
        x,
        158,
        (hint === j - 1 && hint >= 0) || (drop >= 0 && drop === j - 1)
      )
      if (moving && j > 0 && j < 5 && !row[j] && placement(moving, j - 1))
        round(x, 158, 30, '#ffdf6922', '#ffec9f', 3)
    }
    for (const [i, n] of rack.entries()) {
      const x = 150 + i * 230
      if (slots.includes(n)) {
        const active = drag?.n === n && drag.y >= shelfY
        round(
          x,
          426,
          n * 4.5,
          '#30180566',
          active ? '#ffeb99' : '#ffe6aa66',
          active ? 5 : 2
        )
        const ink = active ? '#ffef9f' : '#ffdfaa91'
        stroke(x, 400, x, 450, 7, ink)
        stroke(x - 17, 433, x, 450, 7, ink)
        stroke(x + 17, 433, x, 450, 7, ink)
      } else text(i + 1, x, 546, 20)
      if (!slots.includes(n) && !(drag?.moved && drag.rack === i))
        gear(x, 426, n, 0, sel === n || (hint >= 0 && n === teeth[hint + 1]))
    }
    if (drag?.moved) {
      gear(drag.x, drag.y, drag.n, 0, true)
      if (drop >= 0) round(shafts[drop + 1], 158, 26, '#ffb53744',
        placement(drag.n, drop) ? '#fff4a8' : '#ff825c', 5)
    }
  }
  const sluices =
    water && headrace(c, state, { stroke, timber, round, text, gear, pin })
  const chutesX = [405, 595, 405, 595]
  const tilt = state.slice()
  let stream = 0
  function track(i) {
    const x = chutesX[i],
      y = 55 + i * 106
    return [x, y, x + 190 * tilt[i], y + 72]
  }
  function chutes(dt) {
    const reach = flow(state)
    stream = Math.min(stream + dt * 1.65, reach + 1)
    timber(344, -14, 122, 39)
    text('Obilí', 255, 27)
    for (let i = 0; i < 4; i++) {
      tilt[i] += (state[i] - tilt[i]) * (1 - Math.exp(-dt * 17))
      const [x, y, u, v] = track(i)
      stroke(x, y, u, v, 58, '#29170c')
      stroke(x, y, u, v, 50, '#ac7544')
      stroke(x, y, u, v, 35, '#432415')
      stroke(x, y - 21, u, v - 21, 4, '#edbd7b')
      stroke(x, y + 21, u, v + 21, 4, '#754721')
      pin(x, y, hint === i)
      text(i + 1 + ' ↻', x + (i % 2 ? 68 : -68), y - 28, 22)
    }
    const kernel = (x, y, j) => {
      stroke(
        x - 2,
        y + Math.sin(j) * 2,
        x + 2,
        y - Math.sin(j) * 2,
        4.4,
        j % 3 ? '#e7ab48' : '#ffdd8a'
      )
    }
    for (let j = 0; j < 20; j++)
      kernel(405 + Math.sin(j * 19) * 12, 22 + ((clock * 152 + j * 13) % 34), j)
    for (let i = 0; i < 4 && i <= reach; i++) {
      const [x, y, u, v] = track(i)
      for (let j = 0; j < 66; j++) {
        const f = (clock * 1.65 + j * 0.618) % 1
        if (f + i > stream) continue
        const slide = Math.min(1, f / 0.74)
        const drop = Math.max(0, (f - 0.74) / 0.26)
        kernel(
          x + (u - x) * slide + Math.sin(j * 21) * 7,
          y + (v - y) * slide + drop * drop * 34 + Math.cos(j * 17) * 8,
          j
        )
      }
      if (i === reach && stream >= i + 1) {
        for (let j = 0; j < 85; j++) {
          const f = (clock * 1.15 + j * 0.618) % 1
          kernel(
            u + state[i] * f * (12 + Math.sin(j) * 41) + Math.sin(j * 17) * 9,
            v + 34 + f * (80 + 380 * f),
            j
          )
        }
      }
    }
    timber(288, 486, 234, 64)
    timber(274, 473, 262, 18)
    if (progress) {
      const fill = Math.min(1, Math.max(0, (clock - changed - 0.63) / 3.45))
      for (let j = 0; j < 190 * fill; j++) {
        const x = 99 * Math.sin(j * 2.39996)
        kernel(
          405 + x,
          473 - (1 - Math.abs(x) / 105) * fill * (13 + 10 * Math.cos(j)),
          j
        )
      }
    }
    text('Násypka', 405, 519, 26)
    text('Ťukni na korýtko', 837, 478, 23)
    text('nebo stiskni 1–4', 837, 512, 22)
  }
  // Each weight travels from its own recess to a spot on the moving pan.
  const lifts = weights.map(() => 0)
  const shelfX = (i) => 140 + i * 180
  // Keep the beam rigid. Both hangers stay vertical as its ends travel in arcs.
  const halfSpan = () => Math.sqrt(271 ** 2 - angle ** 2)
  const panX = (i) => 500 + halfSpan() + (i - 2) * 58
  const panTop = (s) => 104 + s * angle + 137
  function hanger(x, y, top) {
    // Brass eye bolted through the beam, with two straps on a common pin.
    stroke(x, y, x, y + 20, 17, '#352113')
    stroke(x, y, x, y + 20, 11, '#b48143')
    stroke(x - 3, y, x - 3, y + 20, 3, '#ffe19b')
    for (const d of [-1, 1]) {
      const end = x + d * 154
      stroke(x, y + 20, end, top + 9, 8, '#382313')
      stroke(x, y + 20, end, top + 9, 5, '#b88447')
      stroke(x, y + 18, end, top + 7, 2, '#ffe3a3')
    }
    round(x, y + 20, 8, '#dfa956')
    round(x, y + 20, 3, '#5f381e', null)
    pin(x, y, false)
    stroke(x - 154, top + 11, x + 154, top + 11, 22, '#39210f')
    stroke(x - 154, top + 10, x + 154, top + 10, 16, '#94602d')
    stroke(x - 154, top + 4, x + 154, top + 4, 6, '#ebc57c')
    for (const d of [-1, 1]) {
      const end = x + d * 154
      round(end, top + 9, 9, '#ba894d')
      round(end - 1, top + 8, 4, '#ffe0a0', '#6b411f', 2)
    }
  }
  function balance(dt) {
    const sum = weightSum(bits)
    const load = weights.reduce((n, v, i) => n + v * lifts[i] ** 5, 0)
    angle +=
      (Math.tanh((load - target) / 4) * 51 - angle) * (1 - Math.exp(-dt * 9))
    timber(474, 104, 52, 236)
    timber(355, 336, 290, 24)
    const span = halfSpan()
    const left = 500 - span, right = 500 + span
    const leftY = 104 - angle, rightY = 104 + angle
    stroke(left, leftY, right, rightY, 26, '#342519')
    stroke(left, leftY, right, rightY, 18, '#906035')
    stroke(left, leftY - 6, right, rightY - 6, 4, '#ebc57c')
    pin(500, 104, false)
    for (const s of [-1, 1]) {
      const x = 500 + s * span,
        y = 104 + s * angle
      hanger(x, y, panTop(s))
      if (s < 0) {
        const cloth = c.createLinearGradient(-79, 0, 79, 0)
        cloth.addColorStop(0, '#805435')
        cloth.addColorStop(0.42, '#f3d9a1')
        cloth.addColorStop(1, '#a07040')
        c.save()
        c.translate(x, panTop(s))
        const sack = new Path2D(
          'M-65 0 Q-98 -36 -16 -78 L-28 -99 L-5 -94 L15 -101 L27 -97 L16 -78 Q98 -35 65 0 Z'
        )
        c.fillStyle = cloth
        c.fill(sack)
        c.strokeStyle = '#49280e'
        c.lineWidth = 3
        c.stroke(sack)
        stroke(-19, -77, 19, -79, 7, '#71431b')
        text(target + ' kg', 0, -32, 29, '#412311')
        c.restore()
      }
      text(s < 0 ? 'Mouka' : sum + ' kg', x, y + 190, 31)
    }
    text(
      sum === target
        ? 'Vyváženo'
        : sum < target
        ? 'Přidej závaží'
        : 'Uber závaží',
      500,
      240,
      26,
      '#ffe7aa'
    )
    timber(45, 493, 910, 22)
    weights.forEach((v, i) => {
      const x = shelfX(i)
      const on = !!(bits & (1 << i))
      const t = (lifts[i] = Math.max(
        0,
        Math.min(1, lifts[i] + (on ? 1 : -1) * dt * 3.4)
      ))
      const p = t * t * (3 - 2 * t)
      text(i + 1, x, 538, 21, '#dfc99e')
      if (t > 0) text(v + ' kg  ↓', x, 465, 23, '#e7c992')
      c.save()
      c.translate(
        x + (panX(i) - x) * p,
        493 + (panTop(1) - 493) * p - 80 * Math.sin(p * Math.PI)
      )
      const k = 1 - 0.5 * p
      c.scale(k, k)
      const w = 76 + v * 4,
        h = 42 + v * 3
      const brass = c.createLinearGradient(-w / 2, 0, w / 2, 0)
      for (const [a, col] of [
        [0, '#65401b'],
        [0.12, '#d79841'],
        [0.3, '#ffde87'],
        [0.8, '#bd8038'],
        [1, '#6e411b'],
      ])
        brass.addColorStop(a, col)
      c.lineWidth = hint === i ? 6 : 3
      c.strokeStyle = hint === i ? '#fff39c' : '#422708'
      c.fillStyle = brass
      const block = new Path2D(`M${-w / 2} 0 l5 -${h} h${w - 10} l5 ${h} Z`)
      c.fill(block)
      c.stroke(block)
      stroke(-13, -h - 3, 13, -h - 3, 9, '#a46728')
      stroke(-13, -h - 9, 13, -h - 9, 9, '#f4cb70')
      text(v + ' kg', 0, -h / 2, 25, '#39210e')
      c.restore()
    })
  }
  function frame(dt) {
    clock += dt
    c.fillStyle = '#291607'
    c.fillRect(0, 0, 1000, 560)
    for (let j = 0; j < 7; j++) timber(0, j * 80, 1000, 80, '#271508ad')
    c.lineCap = water ? 'butt' : 'round'
    if (gears) wheels()
    else if (scale) balance(dt)
    else if (water) sluices(dt, clock, hint, done)
    else chutes(dt)
    if (!done && progress && clock - changed > progress) complete()
    if (water && done) {
      stroke(302, 70, 578, 70, 86, '#fff0ad')
      stroke(302, 70, 578, 70, 78, '#204b39')
      stroke(296, 70, 309, 83, 8, '#fff2a1')
      stroke(309, 83, 337, 53, 8, '#fff2a1')
      text('Hotovo!', 458, 72, 43)
    }
  }
  function complete() {
    done = true
    hint = -1
    win(kind)
    msg.textContent = victory[kind]
    again.hidden = !scale
    listen.hidden = true
    help.hidden = true
    proceed.textContent = scale ? 'Zpět do mlýna' : 'Pokračovat'
    panel.classList.add('solved')
    proceed.focus({ preventScroll: true })
  }
  function toggle(i) {
    if (done || i < 0 || progress) return
    hint = -1
    changed = clock
    if (water) {
      state[i] = (state[i] + 1) % 3
      const { power } = sluiceFlow(state)
      progress = power === 1 ? 2.15 : 0
      if (progress) {
        stopVoice()
        listen.hidden = true
        effects.fullStream()
      }
      msg.textContent = progress
        ? 'Sleduj, jak se kolo rozbíhá…'
        : !power
        ? 'Někde stojí voda. Kudy se dostane ke kolu?'
        : 'Kolo se točí pomalu. Zkus zesílit proud.'
      tone(165 + state[i] * 52, 0.13, 0.035)
      return
    }
    if (scale) {
      bits ^= 1 << i
      progress = weightSum(bits) === target ? 0.94 : 0
    } else {
      state[i] *= -1
      stream = Math.min(stream, i)
      progress = flow(state) === 4 ? 4.85 : 0
    }
    msg.textContent = progress
      ? grain
        ? 'Sleduj zrníčka…'
        : 'Misky se vyrovnávají…'
      : labels[kind][1]
    if (progress && grain) {
      stopVoice()
      listen.hidden = true
    }
    if (!grain || !effects.pourGrain(i, progress > 0)) tone(210, 0.12, 0.035)
  }
  function placement(n, index) {
    const next = slots.slice()
    const old = next.indexOf(n)
    if (old >= 0) next[old] = index >= 0 ? next[index] : 0
    if (index >= 0) next[index] = n
    // A gap stops transmission but only an overlap prevents mounting.
    return index < 0 || train(next) >= 0 ? next : null
  }
  function place(n, index) {
    const previous = train(slots)
    const next = placement(n, index)
    hint = -1
    sel = 0
    if (!next) {
      msg.textContent = 'Tady se kola překrývají. Zkus jiný čep.'
      tone(112)
      return
    }
    slots.splice(0, slots.length, ...next)
    const drive = train(slots)
    const engaged = drive > 0 && drive > previous
    changed = clock
    progress = drive === 5 ? 4.65 : 0
    if (progress) {
      effects.runDrive()
      stopVoice()
      listen.hidden = true
    }
    msg.textContent =
      drive === 5
        ? 'Všechna kola se točí!'
        : index < 0
        ? 'Kolo je zpátky dole. Zkus jiné místo.'
        : drive < index + 1
        ? 'Kolo sedí na čepu. Mezi koly je ještě mezera.'
        : drive
        ? 'Sleduj, kde se převod zastavil.'
        : 'Začni u levého kola.'
    if (!effects.gearContact(n, engaged)) tone(265, 0.13)
  }
  // The entire column around each shaft is a target, including its number.
  // Reserve only the two fixed hubs. Size and fit never affect hit testing.
  const shelfY = 296
  function slotAt(x, y) {
    if (y >= shelfY || x < shafts[0] + 34 || x > shafts[5] - 34) return -1
    for (let i = 0; i < 3; i++)
      if (x < (shafts[i + 1] + shafts[i + 2]) / 2) return i
    return 3
  }
  function rackAt(x) {
    return Math.max(0, Math.min(3, Math.round((x - 150) / 230)))
  }
  function point(e) {
    const rect = canvas.getBoundingClientRect()
    return [
      ((e.clientX - rect.left) * 1000) / rect.width,
      ((e.clientY - rect.top) * 560) / rect.height,
    ]
  }
  canvas.onpointerdown = (e) => {
    if (done || progress || drag) return
    const [x, y] = point(e)
    if (!gears) {
      if (scale) {
        if (y > 392)
          toggle(weights.findIndex((_, i) => Math.abs(x - shelfX(i)) < 80))
        else if (Math.abs(y - (panTop(1) - 21)) < 48)
          toggle(
            weights.findIndex(
              (_, i) => bits & (1 << i) && Math.abs(x - panX(i)) <= 29
            )
          )
      } else if (water) {
        toggle(sluiceHit(x, y))
      } else
        for (let i = 0; i < 4; i++) {
          const [a, b, u, v] = track(i)
          if (
            Math.hypot(x - a, y - b) < 53 ||
            Math.hypot(x - a - (i % 2 ? 68 : -68), y - b + 28) < 30 ||
            (y >= b &&
              y < b + 99 &&
              Math.abs(x - a - ((u - a) * (y - b)) / (v - b)) < 68)
          ) {
            toggle(i)
            break
          }
        }
      return
    }
    const slot = slotAt(x, y)
    const source = y >= shelfY ? rackAt(x) : -1
    if (slot >= 0 && !slots[slot] && sel) {
      place(sel, slot)
      return
    }
    const n = slot >= 0 ? slots[slot] : rack[source]
    if (!n) return
    if (source >= 0 && slots.includes(n)) {
      place(n, -1)
      return
    }
    // A pointer capture can be lost before the release reaches the canvas.
    // Listen across the page instead, including drags outside the board.
    e.preventDefault()

    drag = {
      n,
      pointer: e.pointerId,
      mouse: e.pointerType === 'mouse',
      slot: slot < 0 ? null : slot,
      rack: source < 0 ? null : source,
      startX: e.clientX,
      startY: e.clientY,
      x,
      y,
      moved: false,
    }
  }
  function moveGear(e) {
    if (!drag || drag.pointer !== e.pointerId) return
    if (drag.mouse && e.buttons === 0) {
      dropGear(drag.x, drag.y)
      return
    }
    // Measure finger jitter in CSS pixels, independent of the canvas scale.
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 10)
      drag.moved = true
    const [x, y] = point(e)
    Object.assign(drag, { x, y })
  }
  function cancelGear(e) {
    if (e.type === 'blur' || drag?.pointer === e.pointerId) drag = null
  }
  function releaseGear(e) {
    if (!drag) return
    if (e.type === 'mouseup' ? !drag.mouse : drag.pointer !== e.pointerId) return
    dropGear(...point(e))
  }
  function dropGear(x,y) {
    const { n, slot } = drag
    drag = null
    const target = slotAt(x, y)
    if (slot !== null) {
      // A tap anywhere in the same column, or a drop anywhere on the shelf,
      // returns the gear. Dropping on another shaft moves or swaps it.
      if (y >= shelfY || target === slot) place(n, -1)
      else if (target >= 0) place(n, target)
    } else if (target >= 0) place(n, target)
    else if (y >= shelfY) sel = sel === n ? 0 : n
  }
  const gearEvents = {
    pointermove: moveGear, pointerup: releaseGear, mouseup: releaseGear,
    pointercancel: cancelGear, blur: cancelGear,
  }
  if (gears) for (const [type, handler] of Object.entries(gearEvents))
    window.addEventListener(type, handler, true)
  function suggest() {
    if (done || progress) return
    if (scale) {
      const solution = Array.from({ length: 32 }, (_, i) => i)
        .filter((i) => weightSum(i) === target)
        .sort((a, b) => weightSum(a ^ bits) - weightSum(b ^ bits))[0]
      hint = weights.findIndex((_, i) => (solution ^ bits) & (1 << i))
      msg.textContent =
        (bits & (1 << hint) ? 'Sundej' : 'Přidej') +
        ' závaží ' +
        weights[hint] +
        ' kg.'
    } else if (gears) {
      hint = slots.findIndex((v, i) => v !== teeth[i + 1])
      if (hint >= 0) {
        const needed = teeth[hint+1]
        const old = slots.indexOf(needed)
        if (!slots[hint] && old >= 0) hint = old
        sel = slots[hint] ? 0 : needed
        msg.textContent = sel ? 'Polož zvýrazněné kolo na svítící čep.' : 'Sundej kolo ze svítícího čepu.'
      }
    } else if (water) {
      hint = sluiceHint(state)
      msg.textContent =
        hint % 2
          ? 'Tudy voda utíká. Zavři odtok.'
          : 'Zvedni stavidlo úplně nahoru.'
    } else hint = flow(state)
  }
  function reset() {
    bits = 0
    done = false
    progress = 0
    hint = -1
    const previous = target
    lifts.fill(0)
    target = previous ? 4 + Math.floor(Math.random() * 14) : 6
    if (target === previous) target = target === 17 ? 4 : target + 1
    again.hidden = true
    listen.hidden = false
    help.hidden = false
    msg.textContent = labels[kind][1]
    panel.classList.remove('solved')
    proceed.textContent = 'Zpět'
  }
  reset()
  $('h2').textContent = labels[kind][0]
  again.onclick = reset
  help.onclick = suggest
  function close() {
    if (closed) return
    if (gears) effects.stopDrive()
    if (grain) effects.stopGrain()
    if (progress && !done) complete()
    closed = true
    if (gears) for (const [type, handler] of Object.entries(gearEvents))
      window.removeEventListener(type, handler, true)
    panel.oncancel = canvas.onpointerdown = null
    listen.onclick = again.onclick = help.onclick = proceed.onclick = null
    panel.close()
    back()
  }
  proceed.onclick = close
  panel.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  panel.showModal()
  return {
    frame,
    close,
    keydown(e) {
      if (e.code === 'Tab') return
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'Escape') close()
      if (drag) return
      if (e.code === 'KeyM') suggest()
      if (done && e.code === 'Space') close()
      if (
        e.code === 'Enter' &&
        panel.contains(e.target) &&
        e.target.tagName === 'BUTTON'
      )
        e.target.click()
      if (gears && !done && !progress && /^Digit[1-4]$/.test(e.code)) {
        const i = +e.code.at(-1) - 1
        if (sel) {
          const n = sel
          sel = 0
          place(n, i)
        } else if (!slots.includes(rack[i])) sel = rack[i]
        else place(rack[i], -1)
      }
      if (!gears && /^Digit[1-5]$/.test(e.code)) {
        const i = +e.code.at(-1) - 1
        if (scale || water || i < 4) toggle(i)
      }
    },
  }
}
