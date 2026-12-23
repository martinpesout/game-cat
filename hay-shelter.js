import { random } from './world.js'
export const barn = { x: 57, z: -3.85, y: 0.14 }
export function underRoof(x, z) {
  return Math.abs(x - barn.x) < 1.76 && Math.abs(z - barn.z) < 1.39
}
export const stacks = [
  [-0.8, -0.52],
  [0.51, -0.52],
  [-0.18, -0.52, 1],
  [-0.8, 0.14],
]
export function hayShelter(add, solid) {
  const r = random(7123)
  const { x, y, z } = barn
  function piece(mat, a, b, c, w, h, d, rx = 0, rz = 0) {
    if (solid) {
      if (mat === 'post' || mat === 'bale')
        solid(x + a, y + b - h / 2, z + c, w, h, d)
    } else add(mat, x + a, y + b, z + c, w, h, d, 0, rx, rz, 0.76 + 0.24 * r())
  }
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      piece('post', 1.45 * s, 0.88, 1.04 * side, 0.16, 2.1, 0.16)
      piece(
        'timber',
        1.2 * s,
        1.59,
        1.04 * side,
        0.76,
        0.094,
        0.108,
        0,
        -s * 0.79
      )
    }
    piece('timber', 0, 1.92, s * 1.04, 3.3, 0.16, 0.17)
    for (let j = 0; j < 6; j++) {
      piece(
        'timber',
        -1.5 + j * 0.6,
        2.22,
        s * 0.7,
        0.089,
        0.129,
        1.56,
        s * 0.39
      )
    }
    for (let j = 0; j < 9; j++) {
      piece(
        'plank',
        0,
        2.55 - j * 0.064,
        s * (0.092 + j * 0.156),
        3.55,
        0.061,
        0.188,
        s * 0.31
      )
    }
  }
  piece('timber', 0, 2.54, 0, 3.58, 0.11, 0.14)
  for (let j = 0; j < 17; j++)
    piece('plank', -1.36 + j * 0.17, 0.92, -1.15, 0.154, 1.84, 0.045)
  for (const [a, c, row = 0] of stacks) {
    const b = 0.203 + 0.41 * row
    piece('bale', a, b, c, 1.26, 0.41, 0.62)
    for (const s of [-1, 1])
      piece('cord', a + s * 0.34, b, c, 0.014, 0.426, 0.633)
  }
}
