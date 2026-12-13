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
      0.154,
    )
    if (i < 90)
      box(
        'picket',
        -8.9 + i * 0.2,
        0.56,
        s * 15,
        0.154,
        1.02 + rand() * 0.15,
        0.055,
      )
  }
  for (let y of [0.27, 0.83]) {
    box('rail', s * 8.92, y, 0, 0.1, 0.11, 30)
    box('rail', 0, y, s * 14.92, 18, 0.11, 0.1)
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
  box('lime', x, height / 2, z, 8, height, 6, false)
  box('blue', x, 0.36, z, 8.05, 0.72, 6.05, false)
  box(
    'lime',
    x + 2,
    height + rise * 0.5,
    z + 0.64,
    0.58,
    rise + 1.18,
    0.58,
    false,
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
      false,
    )
  }
}
export const route = [
  [0, 10],
  [4, 12],
  [1, 8],
  [1, 5.9],
  [-4, 3],
  [2, 1],
  [-1, 0.1],
  [-1, -2.2],
  [3, -4],
  [-2, -7],
  [1, -7.8],
  [1, -10.2],
  [6, -13],
  [-2, -13],
  [-5, -10.7],
  [1, -10.2],
  [1, -7.8],
  [6, -5],
  [-3, -3],
  [-1, -2.2],
  [-1, 0.2],
  [-6, 4],
  [1, 5.9],
  [1, 8],
  [-4, 12],
  [3, 13],
  [1, 8],
  [1, 5.9],
  [6, 3],
  [-1, 0.1],
  [-1, -2.2],
  [-4, -6],
  [1, -7.8],
  [1, -10.2],
  [0, -13.6],
]
