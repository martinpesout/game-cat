// Shared by the scene, movement, animals, sound and the debris worker.
export const pit = { x: -0.18, z: 3.46, radius: 0.43 }
export function pitDistance(x, z) {
  return Math.hypot(x - pit.x, z - pit.z)
}
export function fireVolume(distance) {
  const t = Math.max(0, Math.min(1, (4.8 - distance) / 4))
  return 0.8 * t * t * (3 - 2 * t)
}
