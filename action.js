// The keyboard, touch button and prompts all use the same choice.
const paw = label => ({ label, touch: 'Tlapka', paw: true })
export const actions = {
  swatFly: paw('Vyplašit mušky'),
  meetHorse: paw('Pozdravit koníka'),
  lookPrint: paw('Prohlédnout otisk'),
  pickPrint: paw('Poznat stopu'),
  digShoe: paw('Rozhrábnout listí'),
  callHorse: paw('Zamňoukat'),
  thankHorse: paw('Přivítat se s koníkem'),
  quiz: paw('Čí je to stopa?'),
  water: paw('Otevřít stavidla'),
  enterMill: paw('Prolézt do mlýna'),
  millHint: paw('Najít stavidla'),
  scales: paw('Mlynářovy váhy'),
  gears: paw('Ozubená kola'),
  grain: paw('Cesta obilí'),
  nutMill: { label: 'Položit oříšek', touch: 'Položit' },
  pickNut: { label: 'Vzít oříšek', touch: 'Vzít' },
  exit: paw('Vylézt ven'),
  hop: {label:'Vyskočit výš',touch:'Skok'},
  hide: { label: 'Schovat se', touch: 'Schovat' },
  emerge: { label: 'Vylézt ze skrýše', touch: 'Ven' },
  jump: { label: 'Skok', touch: 'Skok' },
  up: { label: 'Vylézt na půdu', touch: 'Nahoru' },
  down: { label: 'Sestoupit', touch: 'Dolů' },
  tree: { label: 'Vyšplhat na strom', touch: 'Nahoru' },
  branch: { label: 'Skok na větev', touch: 'Skok' },
  nest: paw('Nahrnout listí k jabloni'),
  nut: paw('Pošťouchnout oříšek'),
  mouse: paw('Chytit myšku'),
  leaves: paw('Rozhrábnout listí'),
  leap: { label: 'Skočit do listí', touch: 'Skok' },
  yarn: paw('Rozkutálet klubíčko'),
  apple: paw('Pošťouchnout jablko'),
  milk: paw('Napít se'),
  bell: paw('Zatáhnout za provaz'),
  cup: paw('Cinknout do hrnečku'),
  concert: paw('Ptačí koncert'),
  melody: paw('Zahrát na zvonečky'),
}

export function groundAction({ ladder, inHideaway, beam, tree, bells, concert, mouse, item, position, velocity }) {
  if (inHideaway || beam) return 'jump'
  if (ladder) return ladder
  if (tree) return 'tree'
  if (concert) return 'concert'
  if (bells) return 'melody'
  if (mouse) return 'mouse'
  if (!item) return 'jump'
  if (item.leaves) {
    const dx = item.p.x - position.x, dz = item.p.z - position.z
    const toward = dx * velocity.x + dz * velocity.z
    return toward > 0.6 * Math.hypot(dx, dz) ? 'leap' : 'leaves'
  }
  return item.name ?? (item.yarn ? 'yarn' : 'apple')
}
