// Stable indices are shared by the atlas image grid and the profile bit mask.
export const species = [
  [
    'tit',
    'Sýkora koňadra',
    'Parus major',
    'Pod černou čepičkou mám bílé tváře. Přes žluté bříško mi vede černá kravata.',
  ],
  [
    'blue',
    'Sýkora modřinka',
    'Cyanistes caeruleus',
    'Poznáš mě podle modré čepičky a tmavého proužku přes oči.',
  ],
  [
    'blackbird',
    'Kos černý',
    'Turdus merula',
    'Jsem kosí sameček. Mám černý kabátek a oranžový zobák. V listí hledám žížaly.',
  ],
  [
    'robin',
    'Červenka obecná',
    'Erithacus rubecula',
    'Oranžovou mám nejen náprsenku, ale i tváře. Ráda poskakuji pod keři.',
  ],
  [
    'sparrow',
    'Vrabec domácí',
    'Passer domesticus',
    'Jsem vrabčí sameček. Pod zobákem mám černou skvrnu. Rád štěbetám s kamarády.',
  ],
  [
    'woodpecker',
    'Strakapoud velký',
    'Dendrocopos major',
    'Na černých křídlech mám bílé skvrny. Poslouchej, jak zobákem bubnuji do dřeva.',
  ],
].map(([id, name, latin, info], i) => ({
  id,
  name,
  latin,
  info,
  src: 'assets/concert/' + id + '.mp3',
  position: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 100 + '%',
}))

export const rounds = [
  { mode: 'name', birds: [2, 3], answer: [3] },
  { mode: 'song', birds: [0, 5], answer: [5] },
  { mode: 'song', birds: [1, 2, 4], answer: [4] },
  { mode: 'song', birds: [0, 1, 3, 5], answer: [1] },
  { mode: 'pair', birds: [0, 2, 3, 4], answer: [2, 0] },
]
export const completeConcert = (1 << rounds.length) - 1

export function challenge(level, mode, random = Math.random) {
  function mix(values) {
    const out = values.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  const lesson = rounds[level]
  const birds = mix(lesson?.birds ?? species.map((_, i) => i)).slice(0, 4)
  mode =
    lesson?.mode ?? mode ?? ['name', 'song', 'pair'][Math.floor(random() * 3)]
  const answer = lesson?.answer ?? mix(birds).slice(0, mode === 'pair' ? 2 : 1)
  let step = 0
  return {
    birds,
    answer,
    mode,
    reset() {
      step = 0
    },
    pick(id) {
      if (step === answer.length || !birds.includes(id)) return
      if (answer[step] !== id) {
        step = 0
        return 'retry'
      }
      return ++step === answer.length ? 'won' : 'next'
    },
  }
}
