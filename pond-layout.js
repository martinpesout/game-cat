export const pond = { x: 63.1, z: 7.1, rx: 5.2, rz: 2.85, y: 0.34 }
export const frogStory = {
  frog: 'Za úly je lesní jezírko. Najdi žabku na kameni.',
  frogHelp:
    'U prvních mušek zkus hrábnout tlapkou. Další najdeš pod listím. Skoč do hromádky a mušky vyletí k žabce.',
  frogLeaves: 'Vidíš tu tlapku nad listím? Vlez do hromádky a vyskoč.',
  frogLast: 'Už zbývá poslední muška! Zkus proskočit ještě tuhle hromádku.',
  frogHome:
    'Žabka si pochutnala na pěti muškách. U jezírka si spolu můžete hrát dál.',
}
export function pondShore(a) {
  return 1 + 0.055 * Math.sin(3 * a + 0.6) + 0.038 * Math.cos(5 * a)
}
export function pondRadius(x, z) {
  const u = (x - pond.x) / pond.rx
  const v = (z - pond.z) / pond.rz
  return Math.hypot(u, v) / pondShore(Math.atan2(v, u))
}
export function pondPoint(a, radius) {
  const r = radius * pondShore(a)
  return [
    pond.x + pond.rx * r * Math.cos(a),
    pond.z + pond.rz * r * Math.sin(a),
  ]
}
export const stations = [-2.64, -2.12, -1.6, -1.08, -0.57].map((angle, i) => {
  const [x, z] = pondPoint(angle, 0.94)
  const [shoreX, shoreZ] = pondPoint(angle, 1)
  const outward = Math.hypot(shoreX - x, shoreZ - z)
  const nx = (shoreX - x) / outward
  const nz = (shoreZ - z) / outward
  const fly = {
    x: shoreX + 0.6 * nx - ((0.24 * i) / 4) * nz,
    z: shoreZ + 0.6 * nz + ((0.24 * i) / 4) * nx,
  }
  const frog = { x, z }
  const approach = { x: fly.x + 0.55 * nx, z: fly.z + 0.55 * nz }
  return { angle, frog, fly, approach, pile: i > 0 ? approach : null }
})
export const frogCount = (album) =>
  Math.min(
    stations.length,
    Math.max(0, Number.isInteger(album?.frogCount) ? album.frogCount : 0)
  )

export function nearSwarm(player, fly) {
  return Math.hypot(player.x - fly.x, player.z - fly.z) < 1.12
}

export function landsInLeaves(player, pile) {
  return (
    pile != null && Math.hypot(player.x - pile.x, player.z - pile.z) <= 0.74
  )
}
