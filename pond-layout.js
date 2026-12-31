export const pond = { x: 63.1, z: 7.1, rx: 5.2, rz: 2.85, y: 0.34 }
export const frogStory = {
  frog: 'Za úly je lesní jezírko. Najdi žabku na kameni.',
  frogHelp:
    'Obejdi mušky a hrábni po nich směrem k žabce. Odletí od tvé tlapky.',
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
  // The last three swarms need two pushes around a thick clump of reeds.
  const side = i === 3 ? -1 : 1
  const rest =
    i < 2
      ? null
      : {
          x: fly.x + 0.02 * nx - 0.68 * side * nz,
          z: fly.z + 0.02 * nz + 0.68 * side * nx,
        }
  const cover =
    i < 2
      ? null
      : {
          x: fly.x + (frog.x - fly.x) * 0.5 + 0.045 * side * nz,
          z: fly.z + (frog.z - fly.z) * 0.5 - 0.045 * side * nx,
          radius: 0.23,
        }
  return {
    angle,
    frog,
    fly,
    approach,
    rest,
    cover,
    reach: i === 0 ? 0.36 : i === 1 ? 0.23 : 0.27,
  }
})
export const frogCount = (album) =>
  Math.min(
    stations.length,
    Math.max(0, Number.isInteger(album?.frogCount) ? album.frogCount : 0)
  )

export function inSwatReach(p, fly) {
  const gap = Math.hypot(p.x - fly.x, p.z - fly.z)
  return gap >= 0.16 && gap < 0.98
}
export function flyHeading(p, fly) {
  const dx = fly.x - p.x
  const dz = fly.z - p.z
  const distance = Math.hypot(dx, dz) || 1
  return { x: dx / distance, z: dz / distance }
}

export const flySpeed = 1.57
const maxFlight = 1.14 * flySpeed

// Find the first place the flight ray enters a circle on the horizontal plane.
function entryDistance(origin, direction, target, radius) {
  const x = target.x - origin.x,
    z = target.z - origin.z
  const forward = x * direction.x + z * direction.z
  const offset = x * direction.z - z * direction.x
  const chord = radius * radius - offset * offset
  if (chord <= 0 || forward + Math.sqrt(chord) < 0) return Infinity
  return Math.max(0, forward - Math.sqrt(chord))
}

export function flyRoute(player, origin, station, moved) {
  const direction = flyHeading(player, origin)
  let distance = maxFlight
  let outcome = 'miss'
  if (station.cover) {
    const reeds = entryDistance(
      origin,
      direction,
      station.cover,
      station.cover.radius
    )
    if (reeds < distance) {
      distance = reeds
      outcome = 'reeds'
    }
  }
  const landing = station.rest && !moved
  const goal = entryDistance(
    origin,
    direction,
    landing ? station.rest : station.frog,
    landing ? 0.21 : station.reach
  )
  if (goal < distance) {
    distance = goal
    outcome = landing ? 'land' : 'catch'
  }
  return { direction, distance, outcome }
}
