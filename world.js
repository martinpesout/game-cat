export function random(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const boxes = [],
  trees = [],
  path = (z) => 2 * Math.sin(z * 0.39) + 1.4 * Math.exp(-((z - 10) ** 2) / 6),
  rand = random(72)
function box(mat, x, y, z, w, h, d, solid = true, tilt = 0) {
  boxes.push({ mat, x, y, z, w, h, d, solid, tilt })
}
for (let s of [-1, 1]) {
  for (let i = 0; i < 150; i++) {
    box(
      'picket',
      s * 9,
      0.56,
      -14.9 + i * 0.2,
      0.055,
      1.02 + rand() * 0.15,
      0.154
    )
    if (i < 90 && !(s < 0 && Math.abs(-8.9 + i * 0.2 + 4.95) < 0.82))
      box(
        'picket',
        -8.9 + i * 0.2,
        0.56,
        s * 15,
        0.154,
        1.02 + rand() * 0.15,
        0.055
      )
  }
  for (let y of [0.27, 0.83]) {
    box('rail', s * 8.92, y, 0, 0.1, 0.11, 30)
    if (s > 0) box('rail', 0, y, 14.92, 18, 0.11, 0.1)
    else {
      box('rail', -7.4, y, -14.92, 3.2, 0.11, 0.1)
      box('rail', 2.45, y, -14.92, 13.1, 0.11, 0.1)
    }
  }
}
for (let [z, x] of [
  [7, 1],
  [-1, -1],
  [-9, 1],
]) {
  for (let side of [-1, 1]) {
    let end = x + side * 1.45
    for (let u = end; Math.abs(u) < 9; u += side * 0.9)
      box('hedge', u, 0.52, z, 0.94, 1.02, 0.85)
  }
  box('wood', x, 0.175, z, 2.4, 0.35, 0.32)
}
for (let [x, z] of [
  [-5, 10],
  [5, 11],
  [-6, 3],
  [6, 1],
  [4, -5],
  [-4, -10.2],
  [-7, -6],
  [7, -12],
]) {
  trees.push([x, z, 5 + rand() * 2])
  box('trunk', x, 1.4, z, 0.46, 2.8, 0.46)
}
for (let [x, z] of [
  [-4, 5.96],
  [4, 5.55],
  [-5, -4],
  [5, -11],
  [6, 9],
  [-6, 13],
]) {
  for (let i = 0; i < 3; i++)
    box('wood', x + i * 0.68, 0.22, z, 0.65, 0.44, 0.62)
  box('wood', x + 0.37, 0.64, z, 0.65, 0.42, 0.6)
}
// House masses and roof envelopes are shared with the offline bake.
export const cottages = [
  [-4, -19, 3.38, 2.38],
  [6, -19, 3.14, 2.14],
  [13.55, 6, 3.48, 2.52],
  [-13.6, -4, 3.18, 2.27],
  [2, 19, 3.43, 2.31],
  [-14, 12, 3.28, 2.12],
  [13.6, -10, 3.15, 2.47],
]
for (const [x, z, height, rise] of cottages) {
  if (x === -4) {
    // Leave the doorway and the deep window recess open.
    for (const [cx, w] of [
      [-6.8, 2.4],
      [-2.15, 4.3],
    ]) {
      box('lime', cx, height / 2, -16.16, w, height, 0.32)
      box('blue', cx, 0.33, -15.99, w, 0.66, 0.03, false)
      box('lime', cx, height / 2, -21.84, w, height, 0.32)
    }
    for (const cx of [-7.84, -0.16])
      box('lime', cx, height / 2, -19, 0.32, height, 5.4)
    for (const z of [-16.16, -21.84])
      box(
        'lime',
        -4.95,
        (height + 2.42) / 2,
        z,
        1.3,
        height - 2.42,
        0.32,
        false
      )
    box('lime', -4.95, 0.4, -21.84, 1.3, 0.8, 0.32)
    // Ceiling split around the ladder opening between two existing joists.
    box('wood', -3.4, 3.02, -19, 6.2, 0.15, 5.4, false)
    box('wood', -7.6, 3.02, -19, 0.2, 0.15, 5.4, false)
    box('wood', -7, 3.02, -19.8, 1, 0.15, 3.8, false)
    box('wood', -7, 3.02, -16.4, 1, 0.15, 0.2, false)
    box('door', -5.56, 1.2, -16.99, 0.08, 2.4, 1.32)
    box('hearth', -6.84, 1, -20.83, 1.48, 2, 1.44)
    box('cabinet', -0.67, 0.98, -19.2, 0.66, 1.96, 1.8)
    box('seat', -2.55, 0.215, -21.32, 2.35, 0.43, 0.48)
    for (const dx of [-0.88, 0.88])
      for (const dz of [-0.36, 0.36])
        box('leg', -2.55 + dx, 0.39, -20.24 + dz, 0.105, 0.78, 0.105)
    box('table', -2.55, 0.79, -20.24, 2.12, 0.09, 0.96)
  } else {
    box('lime', x, height / 2, z, 8, height, 6, false)
    box('blue', x, 0.36, z, 8.05, 0.72, 6.05, false)
  }
  box(
    'lime',
    x + 2,
    height + rise * 0.5,
    z + 0.64,
    0.58,
    rise + 1.18,
    0.58,
    false
  )
  for (let row = 0; row < 8; row++) {
    box(
      'roofProxy',
      x,
      height + (rise * (row + 0.5)) / 8,
      z,
      8,
      rise / 8,
      6 * (1 - (row + 0.5) / 8),
      false
    )
  }
}
box('coop', 3.55, 0.47, 13.86, 1.35, 0.94, 0.9)
// Passing a gate advances the chase without another catch or point.
export const gardenRoute = [
  [0, 10, 'mouse'],
  [4, 12, 'leaves'],
  [1, 8, 'pass'],
  [1, 5.9, 'pass'],
  [-4, 3, 'shy'],
  [2, 1, 'leaves'],
  [-1, 0.1, 'pass'],
  [-1, -2.2, 'pass'],
  [3, -4, 'shy'],
  [-2, -7, 'leaves'],
  [1, -7.8, 'pass'],
  [1, -10.2, 'pass'],
  [6, -13, 'shy'],
  [-2, -13, 'mouse'],
]
export const mouseHole = { x: -7.6, z: -19.04 }
export const cottageRoute = [
  [-4.95, -14.1, 'pass'],
  [-4.95, -17.6, 'pass'],
  [-4.95, -21.08, 'shy'],
  [-3.96, -19.12, 'pass'],
  [-2.55, -20.26, 'mouse'],
  [-1.85, -18.04, 'shy'],
  [-4.4, -18.4, 'pass'],
  [-6.24, mouseHole.z, 'mouse'],
]
export const route = [...gardenRoute, ...cottageRoute]
