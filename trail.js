import { Vector3 } from 'three'
import { lane, terrain } from './country.js?woodland1'

export const trailLines = {
  shoe: 'Za lávkou u ohrady čeká koník. Přijď k němu blíž.',
  shoeMeet: 'Koník ztratil podkovu! Prohlédni si otisk kopyta na cestě.',
  shoePrint:
    'Vidíš ten oblouček? Sleduj takové stopy až k lesu. Pomůžou ti kočičí smysly.',
  shoeFork: 'Tady se stopy kříží. Která patří koníkovi?',
  shoeRight: 'To je ona! Podívej se, kam dál vedou otisky kopyt.',
  shoeDig: 'Něco se leskne v listí. Zkus ho rozhrábnout tlapkou.',
  shoeCall: 'Podkova! Zamňoukej, ať ji hospodář najde.',
  shoeReturn: 'Teď se vrať ke koníkovi. Čeká u ohrady.',
  shoeHome: 'Koník ti děkuje! U ohrady si teď můžeš hrát na poznávání stop.',
  shoeQuiz: 'Čí je to stopa? Vyber obrázek zvířátka.',
  shoeRetry: 'Zkus to ještě jednou. Podívej se na tvar stopy.',
}
export const cues = [
  'shoe',
  'shoeMeet',
  'shoePrint',
  'shoeRight',
  'shoeDig',
  'shoeCall',
  'shoeReturn',
  'shoeHome',
]
export const labels = [
  'Koník',
  'Otisk kopyta',
  'Stopy na cestě',
  'Stopy za loukou',
  'Listí',
  'Zamňoukej',
  'Zpět ke koníkovi',
  'Čí je to stopa?',
]
const actions = [
  'meetHorse',
  'lookPrint',
  'pickPrint',
  'pickPrint',
  'digShoe',
  'callHorse',
  'thankHorse',
  'quiz',
]
export function trailPoint(x, z = lane(x)) {
  return new Vector3(x, terrain(x, z) + 0.025, z)
}
const horse = trailPoint(31.05, 0.47),
  pile = trailPoint(64, lane(64) - 0.55)
export const goals = [
  horse,
  trailPoint(32.4, 0.15),
  trailPoint(40.8),
  trailPoint(55.8),
  pile,
  pile,
  horse,
  horse,
]
export function shoeStep(album) {
  const n = album?.shoeStep
  return Number.isInteger(n) && n >= 0 && n <= 7 ? n : 0
}
export function trailAction(p, n) {
  return p.distanceTo(goals[n]) <
    [1.95, 1.35, 1.65, 1.65, 1.12, 2.4, 1.95, 1.7][n]
    ? actions[n]
    : null
}
export const tracks = [
  ['Kůň', 'Podkova nechá v blátě široký oblouk.'],
  ['Kočka', 'Drápky schovám. V otisku uvidíš čtyři prstíky a měkký polštářek.'],
  ['Pes', 'Nad čtyřmi prsty často poznáš i špičky drápků.'],
  ['Zajíc', 'Při skoku dopadnou dlouhé zadní tlapky před ty přední.'],
  ['Srnka', 'Dva úzké paznehty vedle sebe připomínají srdíčko.'],
  ['Sýkorka', 'Tři prsty směřují dopředu, jeden dozadu.'],
  ['Liška', 'Moje stopa je úzká. Dva prostřední prsty mám daleko vpředu.'],
]
function oval(x, y, w, h) {
  return (
    'M' +
    (x - w) +
    ' ' +
    y +
    'a' +
    w +
    ' ' +
    h +
    ' 0 1 0 ' +
    2 * w +
    ' 0a' +
    w +
    ' ' +
    h +
    ' 0 1 0 ' +
    -2 * w +
    ' 0'
  )
}
function paw(dog, fox = false) {
  const y = fox ? 49 : 39
  return (
    (dog
      ? 'M27 77Q50 22 73 77Q78 91 50 85Q22 91 27 77'
      : 'M20 75Q22 63 39 52Q50 56 60 51Q81 61 80 77Q79 90 62 84Q49 93 37 84Q19 89 20 75') +
    [
      [18, y],
      [39, 24],
      [61, 22],
      [82, y],
    ]
      .map(
        ([x, y]) =>
          oval(x, y, fox ? 8 : 9, 12) +
          (dog ? 'M' + (x - 3) + ' ' + (y - 14) + 'l3 -8 3 8Z' : '')
      )
      .join('')
  )
}
export const prints = [
  'M14 88C-28 -21 127 -21 86 88L72 84C99 -3 1 -3 28 84Z' +
    [
      [15, 55],
      [17, 36],
      [28, 21],
      [85, 55],
      [83, 36],
      [72, 21],
    ]
      .map(([x, y]) => oval(x, y, 2, 3))
      .join(''),
  paw(false),
  paw(true),
  oval(29, 24, 10, 22) +
    oval(71, 24, 10, 22) +
    oval(43, 62, 8, 12) +
    oval(55, 86, 8, 11),
  'M43 9Q54 66 40 83C4 96 10 41 43 9M57 9Q46 66 60 83C96 96 90 41 57 9',
  'M48 54L50 4L55 52L91 21L56 61L46 95L47 63L7 29Z',
  paw(true, true),
]
export function printIcon(i) {
  return (
    '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' +
    prints[i] +
    '"/></svg>'
  )
}
export function portrait(i) {
  return (
    '<span class="trackPortrait" style="background-position:' +
    (i % 3) * 50 +
    '% ' +
    Math.floor(i / 3) * 50 +
    '%"></span>'
  )
}
// Avoid ambiguous dog/fox/cat comparisons for the youngest trackers.
export function optionsFor(i, r = Math.random) {
  const paws = [1, 2, 6],
    pool = tracks
      .map((_, j) => j)
      .filter((j) => j !== i && !(paws.includes(i) && paws.includes(j)))
  const choices = []
  while (choices.length < 2) {
    const j = pool.splice(Math.floor(r() * pool.length), 1)[0]
    if (!paws.includes(j) || !choices.some((k) => paws.includes(k)))
      choices.push(j)
  }
  choices.splice(Math.floor(r() * 3), 0, i)
  return choices
}
