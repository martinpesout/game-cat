import { boxes } from './world.js'
const color = {
  lime: [0.7, 0.62, 0.49],
  blue: [0.06, 0.17, 0.31],
  hedge: [0.12, 0.18, 0.04],
  tile: [0.34, 0.08, 0.04],
}
for (let { x, y, z, w, h, d, mat } of boxes)
  console.log(x, y, z, w, h, d, ...(color[mat] || [0.21, 0.12, 0.06]))
console.log(0, -0.1, 0, 50, 0.2, 50, 0.19, 0.21, 0.08)
