import * as T from 'three'
import { random } from './world.js'

const { sin, cos, PI } = Math,
  tau = 2 * PI
const { smoothstep } = T.MathUtils

export function geometry(vertices, colors, indices) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (indices) g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Longitudinal sections: forward position, centre height, width and height radii.
// Interpolate along the spine so the brow flows continuously into the muzzle.
export function coat(
  parent,
  sections,
  seed,
  amount = 12500,
  down = false,
  pigment = null,
) {
  const rng = random(seed)
  const curves = [0, 1, 2, 3].map(
    (k) =>
      new T.CatmullRomCurve3(
        sections.map((p, i) => new T.Vector3(i, p[k], 0)),
        false,
        'catmullrom',
      ),
  )
  const samples = 96,
    sides = 64
  const vertices = [],
    colors = [],
    faces = []
  const back = new T.Color(down ? 0xf3b332 : 0x685044),
    flank = new T.Color(down ? 0xffdc64 : 0xb18a68),
    cream = new T.Color(down ? 0xffefb4 : 0xeee0ca)
  function sample(t, a) {
    const [z, y, w, h] = curves.map((c) => c.getPoint(t).y)
    if (pigment)
      return {
        p: new T.Vector3(w * cos(a), y + h * sin(a), z),
        tint: pigment(t, a),
      }
    const pale = smoothstep(-sin(a) + 0.045 * cos(9 * a + 12 * t), 0.17, 0.54)
    const tint = back
      .clone()
      .lerp(flank, 1 - smoothstep(sin(a), -0.2, 1))
      .lerp(cream, pale)
    return { p: new T.Vector3(w * cos(a), y + h * sin(a), z), tint }
  }
  for (let i = 0; i <= samples; i++)
    for (let j = 0; j < sides; j++) {
      const { p, tint } = sample(i / samples, (j * tau) / sides)
      vertices.push(...p.toArray())
      colors.push(...tint.multiplyScalar(0.78 + rng() * 0.39).toArray())
      const k = i * sides + j,
        l = i * sides + ((j + 1) % sides)
      if (i < samples) faces.push(k, l, k + sides, l, l + sides, k + sides)
    }
  const skin = geometry(vertices, colors, faces)
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.97,
  })
  parent.add(new T.Mesh(skin, material))
  // Tapered guard hairs follow the coat toward the rump. Their normals follow
  // the skin so individual blades don't flash as the camera moves.
  const hairs = [],
    shades = [],
    normals = []
  for (let i = 0; i < amount; i++) {
    const t = 0.015 + 0.97 * rng(),
      a = tau * rng()
    const { p, tint } = sample(t, a)
    const n = new T.Vector3().fromBufferAttribute(
      skin.attributes.normal,
      Math.round(t * samples) * sides + Math.floor((a * sides) / tau),
    )
    const side = new T.Vector3(-sin(a), cos(a), 0)
    const length = (0.006 + 0.011 * rng()) * (down || seed === 1 ? 1 : 0.56)
    const tip = p
      .clone()
      .addScaledVector(n, length * (down ? 0.86 : 0.46))
      .addScaledVector(side, (rng() - 0.5) * 0.006)
    tip.z -= length * (down ? 0.48 : 1)
    const half = 0.00065 + rng() * 0.00075
    hairs.push(
      ...p.clone().addScaledVector(side, half).toArray(),
      ...p.addScaledVector(side, -half).toArray(),
      ...tip.toArray(),
    )
    tint.multiplyScalar(0.45 + rng() ** 2 * 1.6)
    for (let j = 0; j < 3; j++) {
      normals.push(...n.toArray())
      shades.push(
        ...tint
          .clone()
          .multiplyScalar(j === 2 ? 1.45 : 0.83)
          .toArray(),
      )
    }
  }
  const fur = geometry(hairs, shades)
  fur.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  // Winding follows the outward normal on both sides of the animal.
  parent.add(new T.Mesh(fur, material))
}
