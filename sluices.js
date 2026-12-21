// Gates along the headrace alternate with outlets back to the brook.
// Each click lifts the two boards one at a time, then drops both.
export const initialGates = [1, 2, 0, 1, 1]
const gates = [
  [146, 182],
  [291, 366],
  [441, 182],
  [588, 366],
  [734, 182],
]
const branches = [291, 588]
const wheelX = 880
const y = 182
export function sluiceFlow(state) {
  let power = 1
  let end = wheelX
  const outlets = []
  for (const [i, level] of state.entries()) {
    if (i % 2) {
      outlets.push((power * level) / 4)
      power *= 1 - level / 4
    } else {
      if (!level) end = Math.min(end, gates[i][0])
      power *= level / 2
    }
  }
  return { end, outlets, power }
}

export function sluiceHint(state) {
  return state.findIndex((v, i) => v !== (i % 2 ? 0 : 2))
}

export function sluiceHit(x, py) {
  return gates.findIndex(([a, b], i) =>
    i % 2
      ? Math.abs(x - a) < 130 && Math.abs(py - b) < 57
      : Math.abs(x - a) < 65 && py > 13 && py < 293
  )
}

export function headrace(c, state, { stroke, timber, round, text, gear, pin }) {
  const opening = state.map((v) => v / 2)
  const fronts = [y, y],
    drift = [0, 0]
  let head = 0,
    speed = 0,
    angle = 0,
    travel = 0
  const water = c.createLinearGradient(0, y - 48, 0, y + 48)
  water.addColorStop(0, '#1c4346')
  water.addColorStop(0.28, '#397b7e')
  water.addColorStop(0.58, '#518e8a')
  water.addColorStop(1, '#275e65')
  const advance = (at, to, dt, rate = 460) =>
    at + Math.sign(to - at) * Math.min(Math.abs(to - at), rate * dt)
  function channel(width, color) {
    c.beginPath()
    c.moveTo(-85, y)
    c.lineTo(wheelX, y)
    for (const x of branches) {
      c.moveTo(x, y)
      c.lineTo(x, 630)
    }
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function drawGate(i, clock, hint) {
    const [x, gy] = gates[i]
    const drain = i % 2
    c.save()
    c.translate(x, gy)
    if (drain) c.rotate(Math.PI / 2)
    for (const side of [-1, 1]) {
      timber(-31, side * 65 - 14, 62, 28)
      const gap = opening[i] * 49
      timber(-16, side * (gap + 26) - 26, 32, 52, '#57260666')
      pin(0, side * 65, false)
    }
    c.restore()
    const px = drain ? x - 115 : x,
      py = drain ? gy : 55
    const glow = hint === i
    if (glow)
      round(px, py, 36 + 3 * Math.sin(clock * 6), '#ffdf6555', '#ffe481', 2)
    round(px, py, 28, '#38241a', glow ? '#ffe481' : '#dfbb83', glow ? 5 : 2)
    text(i + 1, px, py, 28)
    for (let k = 0; k < 2; k++)
      round(
        px + 18 * k - 9,
        py + 38,
        5,
        k < state[i] ? '#94ece3' : '#2a1711',
        '#ceab80',
        1
      )
  }

  return function draw(dt, clock, hint, done) {
    const { end, outlets, power } = sluiceFlow(state)
    head = advance(head, end, dt)
    for (let i = 0; i < 2; i++) {
      const target = head < branches[i] ? y : outlets[i] ? 635 : 366
      fronts[i] = advance(fronts[i], target, dt)
    }
    const force = head === wheelX ? power : 0
    speed += (force * 1.65 - speed) * (1 - Math.exp(-dt * 3.2))
    angle += speed * dt
    travel += dt * (88 + force * 115)
    c.lineCap = 'round'
    // Stroke the entire bed at each depth so neither bank cuts across a junction.
    channel(134, '#20120b')
    channel(126, '#a16a38')
    channel(112, '#dfaa70')
    channel(105, '#352219')
    channel(92, '#493124')
    // A single continuous surface. Branches join under the main stream.
    c.lineCap = 'butt'
    for (const [i, x] of branches.entries()) {
      if (fronts[i] <= y) continue
      const gradient = c.createLinearGradient(x - 45, 0, x + 45, 0)
      gradient.addColorStop(0, '#1e5156')
      gradient.addColorStop(0.55, '#4a8987')
      gradient.addColorStop(1, '#275559')
      stroke(x, y, x, fronts[i], 82, gradient)
      const join = c.createLinearGradient(0, y + 47, 0, y + 102)
      join.addColorStop(0, '#275e65')
      join.addColorStop(1, '#275e6500')
      stroke(x, y, x, fronts[i], 82, join)
    }
    stroke(-75, y, head, y, 94, water)
    c.lineCap = 'round'
    // Continuous glints across the gates. The offset is independent of the
    // length of the wetted bed, so changing a gate never resets the current.
    for (let j = 0; j < 175; j++) {
      const x =
        ((j * 337 + travel * (0.7 + 0.28 * Math.sin(j * 18))) % 1000) - 60
      const row = y + 38 * Math.sin(j * 31) + 3 * Math.sin(clock * 2 + j)
      const length = Math.min(11 + 9 * Math.sin(j * 13), head - 2 - x)
      if (length < 1) continue
      stroke(
        x,
        row,
        x + length,
        row + 1.6 * Math.sin(j + clock * 3),
        1.6,
        j % 3 ? '#cafbdf55' : '#10363844'
      )
    }
    for (const [i, x] of branches.entries()) {
      if (fronts[i] <= y) continue
      drift[i] += dt * (14 + outlets[i] * 310)
      for (let j = 0; j < 65; j++) {
        const d = (j * 181 + drift[i]) % 485
        const a = x + Math.sin(j * 38.71) * 31 - 39 * Math.exp(-d / 28)
        const b = y + d
        if (b + 12 > fronts[i] || a > head) continue
        stroke(
          a,
          b,
          a + 12 * Math.exp(-d / 31),
          b + 9,
          1.8,
          outlets[i] ? '#ceffef66' : '#ceffef20'
        )
      }
    }
    gates.forEach((_, i) => {
      opening[i] = advance(opening[i], state[i] / 2, dt, 2.4)
      drawGate(i, clock, hint)
    })
    gear(wheelX, y, 20, angle, done)
    text('Přítok', 60, 285, 22)
    text('Mlýnské kolo', wheelX, 318, 24)
    text('Do potoka', 291, 509, 22)
    text('Do potoka', 588, 509, 22)
    text('Ťukni nebo stiskni 1–5', 822, 416, 24)
    text('Zavřeno · napůl · otevřeno', 822, 455, 21, '#efd2aa')
    text('Síla proudu', 822, 501, 21)
    stroke(750, 534, 894, 534, 14, '#27170e')
    if (speed > 0.01)
      stroke(
        750,
        534,
        750 + (144 * speed) / 1.65,
        534,
        10,
        done ? '#ffde81' : '#85d5cc'
      )
  }
}
