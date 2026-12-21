// Outdoor positions stay in village coordinates. Interior checkpoints are local.
export const hatch = { x: 11.35, y: 0.18, z: 2.91 }
export const sluice = { x: 17.65, y: 0.4, z: 0.62 }
// A clear patch on the stream side of the carton beside the mill.
export const flourBend = { x: 14.14, y: 0.02, z: 1.22 }
export const millTasks = [
  'U mlýna před lávkou najdi stavidla na břehu. Doveď vodu ke kolu.',
  'Podél modré zdi mlýna hledej skulinu mezi prkny.',
  'Sleduj stopy v mouce. Po bednách vyskoč k převodu a sestav čtyři kola.',
  'Přejdi lávku a vyskoč po bednách až do podkroví. Kdo se tam schovává?',
  'Tady je! Přijdi k oříšku a vezmi ho do tlamičky.',
  'Plch už si pochutnává na oříšku. Zkus ještě mlynářovy váhy!',
]
export function millStep(album) {
  return Math.min(5, Math.max(0, album?.millStep | 0))
}
export function millCue(album) {
  const stage = millStep(album)
  if (stage === 3 && album.millErrand === 'found') return 'millFound'
  if (stage === 4 && album.millErrand === 'carry') return 'millCarry'
  if (stage === 4 && album.millErrand === 'placed') return 'millWait'
  return 'mill' + stage
}
// Only walk through from the front. Crossing the flour trail sideways is safe.
export function walkingIntoMill(pos, velocity, yaw) {
  return (
    Math.abs(pos.x - hatch.x) < 0.44 &&
    pos.z > hatch.z - 0.53 &&
    pos.z < hatch.z &&
    pos.y < 0.1 &&
    velocity.z > 0.08 &&
    Math.cos(yaw) < -0.18
  )
}
export function millAction(pos, stage) {
  const close = (p, r) => Math.hypot(p.x - pos.x, p.z - pos.z) < r
  if (!stage && close(sluice, 1.52)) return 'water'
  if (close(hatch, 1.23)) return stage ? 'enterMill' : 'millHint'
}

export const teeth = [16, 12, 24, 16, 20, 16]
export const shafts = [104]
for (let i = 1; i < teeth.length; i++)
  shafts.push(shafts[i - 1] + 4.5 * (teeth[i - 1] + teeth[i]))
export function train(slots) {
  const row = [16, ...slots, 16]
  let driven = 0
  for (let i = 1; i < row.length; i++) {
    const gap = teeth[i - 1] + teeth[i] - row[i - 1] - row[i]
    if (row[i - 1] && row[i] && gap < 0) return -1
    if (driven === i - 1 && row[i] && !gap) driven = i
  }
  return driven
}
export const channels = [1, -1, 1, -1]
export function flow(state) {
  const n = channels.findIndex((v, i) => v !== state[i])
  return n < 0 ? channels.length : n
}
export const weights = [1, 2, 3, 5, 8]
export const weightSum = (bits) =>
  weights.reduce((sum, w, i) => sum + ((bits >> i) & 1) * w, 0)
