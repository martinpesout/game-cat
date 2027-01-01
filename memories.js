import { frogCount, frogStory } from './pond-layout.js?frog-dialogue'
import { shoeStep, cues, trailLines } from './trail.js?woodland1'
import { millStep, millCue } from './mill-story.js?gift'
import { rounds } from './species.js'
import { tunes } from './bells.js'
import { route } from './world.js?story'

import { hideaways, puddles, leafSites } from './country.js?hideaways'

export const total = route.filter((stop) => stop[2] !== 'pass').length + 1
// Before free exploration a rescue was mandatory after the first catch.
export function rescued(save) {
  return save?.rescued ?? (!!save && save.index > 0 && !save.chick)
}
export function finished(save) {
  return save?.index === route.length && rescued(save)
}
export const badges = [
  ['apple', 'Červené jablíčko', 'Pošťouchni tlapkou jablíčko v zahradě.'],
  [
    'yarn',
    'Klubíčko na útěku',
    'Kdepak se v chaloupce schovalo klubíčko? Až ho objevíš, rozkutálej ho tlapkou.',
  ],
  [
    'pile',
    'Podzimní rošťanda',
    'Rozhrábni všechny hromádky listí. Můžeš do nich i skočit.',
    leafSites.length,
  ],
  [
    'puddle',
    'Mokré tlapky',
    'Skoč do každé kaluže. Zkus i cestu za vesnicí.',
    puddles.length,
  ],
  [
    'hideaway',
    'Mistryně schovávaček',
    'Najdi s Mínou pět skrýší. Zkus se podívat do košíků, na obě půdy a do kurníku.',
    hideaways.length,
  ],
  [
    'bell',
    'Malá zvonice',
    'Přejdi potok a zatáhni tlapkou za provaz ve zvoničce.',
  ],
  ['milk', 'Mléčný knírek', 'U pelíšku najdi misku s mlíčkem a napij se z ní.'],
  [
    'bed',
    'Sladké sny',
    'Zalez do pelíšku v chaloupce a chvilku tam odpočívej.',
  ],
  [
    'loft',
    'Půdní průzkumnice',
    'Vyšplhej po žebříku na obě půdy. Jeden žebřík najdeš venku.',
    2,
  ],
  [
    'nuts',
    'Kamarádka veverek',
    'Za lávkou naproti zvoničce roste ořešák. Hledej na něm tři oříšky. U každého hrábni tlapkou.',
    3,
  ],
  [
    'melody',
    'Mína muzikantka',
    'Na boku zvoničky pod malou stříškou visí pět zvonečků. Poslechni si melodii a zahraj ji stejně. Zmáčkni čísla nebo ťukni na zvonečky.',
    tunes.length,
  ],
  [
    'nest',
    'Ježkův domeček',
    'Za první kládou zahni doleva. Najdi ježka u živého plotu a nahrň mu tři hromádky listí k jabloni.',
    4,
  ],
  [
    'concert',
    'Ptačí koncert',
    'Jdi podél pravého plotu kousek za branku. U živého plotu stojí dřevěné krmítko. Poslouchej ptáčky a zkus poznat, kdo se ozval.',
    rounds.length,
  ],
  ['summit', 'Mistryně šplhání', 'Vyšplhej po kmeni ořešáku až do koruny.'],
  ['flour', 'Moučné tlapičky', 'Proběhni rozsypanou moukou u beden ve mlýně.'],
  ['transmission', 'Malá mlynářka', 'Sestav převod, který spustí lávku ve mlýně.'],
  ['acrobat', 'Kočičí akrobatka', 'Vyskákej po bednách až do podkroví mlýna.'],
  ['dormouse', 'Kamarádka ze mlýna', 'Dones plchovi ztracený oříšek a nech mu trochu místa.'],
  ['frog', 'Setkání se žabkou', frogStory.frog],
  ['shoe', 'Malá stopařka', trailLines.shoe],
  ['balance', 'Mlynářovy váhy', 'Vyvaž pytlík mouky na vahách v přízemí mlýna.'],
]
export function stories(save) {
  const frog = frogCount(save?.album)
  const shoe = shoeStep(save?.album)
  const mill = millStep(save?.album)
  const n = save?.index ?? 0
  const catches = route.slice(0, n).filter((s) => s[2] !== 'pass').length
  const chick = rescued(save) ? 2 : save?.chick?.called ? 1 : 0
  const mode = route[n]?.[2]
  const music = count(
    save ?? {},
    badges.find((b) => b[0] === 'concert')
  )
  const nest = count(
    save ?? {},
    badges.find((b) => b[0] === 'nest')
  )
  const found = count(
    save ?? {},
    badges.find((b) => b[0] === 'nuts')
  )
  return [
    [
      'Myší honěná',
      catches,
      total - 1,
      !mode
        ? 'mouseHome'
        : mode === 'leaves'
          ? 'leaves'
          : mode === 'shy'
            ? 'sneak'
            : mode === 'pass'
              ? 'follow'
              : 'mouse',
      'Chycení',
      'mouse',
    ],
    [
      'Ztracené kuřátko',
      chick,
      2,
      ['chick', 'escort', 'chickHome'][chick],
      'Kroky',
      'chick',
    ],
    [
      'Veverčiny zásoby',
      found,
      3,
      found === 3 ? 'nutHome' : 'nuts',
      'Oříšky',
      'walnut',
    ],
    [
      'Ježkův domeček',
      nest,
      4,
      nest === 4 ? 'nestHome' : nest ? 'nestLeaves' : 'nest',
      'Kroky',
      'nest',
    ],
    [
      'Ptačí koncert',
      music,
      rounds.length,
      music === rounds.length ? 'concertHome' : 'concert',
      'Hádanky',
      'concert',
    ],
    ['Tajemství starého mlýna', mill, 5, millCue(save?.album), 'Kroky', 'mill'],
    ['Ztracená podkova', shoe, 7, cues[shoe], 'Kroky', 'shoe'],
    ['Žabí svačina', frog, 5,
      frog === 5 ? 'frogHome' : frog === 4 ? 'frogLast' : frog ? 'frogLeaves' : 'frog',
      'Mušky', 'frog'],
  ]
}
// A location counts only once, even after replaying a story.
export function collect(player, id, location = 0) {
  const badge = badges.find((b) => b[0] === id)
  if (!badge) return
  const goal = badge[3] ?? 1
  if (!Number.isInteger(location) || location < 0 || location >= goal) return
  const album = (player.album ??= {})
  if (id === 'pile') album.pileVersion = 2
  const bit = 1 << location
  if (album[id] & bit) return
  album[id] = album[id] | bit
  return badge
}
export function count(player, [id, , , goal = 1]) {
  let n = 0
  for (let i = 0; i < goal; i++) if (player.album?.[id] & (1 << i)) n++
  return n
}
