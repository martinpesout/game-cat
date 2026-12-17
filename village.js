import * as T from 'three'
import { boxes, cottages, random } from './world.js'
import { gardenLoft } from './loft.js?hay'

const { PI, sin, cos } = Math
function shapedBox(shape, segments = 1) {
  const g = new T.BoxGeometry(1, 1, 1, segments, 1, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    p.setXYZ(i, ...shape(x, y, z))
  }
  g.computeVertexNormals()
  return g
}
export function villageMaterials(surface, motif) {
  const oak = surface(0xdfc9af, 16)
  oak.bumpMap = oak.map
  oak.bumpScale = 0.027
  const base = oak.onBeforeCompile
  oak.customProgramCacheKey = () => 'individual-oak-slats'
  oak.onBeforeCompile = (shader) => {
    base(shader)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
 #include <uv_vertex>
 float board=(float(gl_InstanceID%8)+.055+.89*uv.x)/8.;
 vMapUv.x=board;
 vBumpMapUv.x=board;`
    )
  }
  const plaster = surface(0xfffaf0, 12)
  plaster.bumpMap = plaster.map
  plaster.bumpScale = 0.034
  // Treat the ornament as pigment on the lit wall. Neutral limewash
  // multiplies by white, so the plaster grain and shadows show through.
  const art = new T.ShaderMaterial({
    uniforms: { motif: { value: motif } },
    transparent: true,
    blending: T.MultiplyBlending,
    premultipliedAlpha: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
      varying vec2 motifUV;
      void main() {
        motifUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D motif;
      varying vec2 motifUV;
      void main() {
        vec3 sampleColor = texture2D(motif, motifUV).rgb;
        float darkest = min(sampleColor.r, min(sampleColor.g, sampleColor.b));
        float brightest = max(sampleColor.r, max(sampleColor.g, sampleColor.b));
        float ink = smoothstep(.085, .17, (brightest - darkest) / max(brightest, .01))
                  * (1. - smoothstep(.56, .76, darkest));
        if (ink == 0.) discard;
        vec3 pigment = clamp(sampleColor / vec3(.84, .81, .80), 0., 1.);
        gl_FragColor = vec4(mix(vec3(1.), pigment, ink), 1.);
      }`,
  })
  const window = surface(0xb9c7d6, 14)
  window.roughness = 0.31
  const plank = surface(0xc2aa8f, 16)
  const door = surface(0xffffff, 15)
  const slate = surface(0x39464b)
  const cobalt = surface(0x24528b, 12)
  const sage = surface(0x477061, 12)
  const ochre = surface(0xb87e43, 12)
  return {
    mats: {
      picket: oak,
      post: oak,
      rail: plank,
      door,
      glass: window,
      lime: plaster,
      gable: plaster,
      cheek: plaster,
      art,
      blue: cobalt,
      sage,
      ochre,
      iron: slate,
      nail: slate,
      geranium: surface(0xa61e19),
      foliage: surface(0x375124),
      clay: surface(0x98442a),
    },
    shapes: {
      art: new T.PlaneGeometry(),
      picket: shapedBox(
        (x, y, z) => [x, y > 0 ? y - 0.093 * Math.abs(x) : y, z],
        2
      ),
      post: shapedBox(
        (x, y, z) => [x, y > 0 ? y - 0.11 * Math.abs(x) : y, z],
        2
      ),
      cheek: shapedBox((x, y, z) => [x, y > 0 && z > 0 ? -0.4999 : y, z]),
      gable: shapedBox((x, y, z) => [x, y, z * (y > 0 ? 0.0001 : 1)]),
      nail: new T.SphereGeometry(1, 7, 5),
      geranium: new T.SphereGeometry(1, 8, 6),
      foliage: new T.SphereGeometry(1, 7, 5),
    },
  }
}
export function buildVillage(add) {
  const r = random(3214)
  for (const { mat, x, z, h, w, d, y } of boxes) {
    if (mat === 'picket') {
      if (x === 9 && Math.abs(z + 4) < 0.4) continue
      const yaw = Math.abs(x) === 9 ? (-Math.sign(x) * PI) / 2 : z > 0 ? PI : 0
      const length = h * (0.98 + r() * 0.04),
        lean = (r() - 0.5) * 0.043
      add(
        'picket',
        x,
        length / 2 + 0.018,
        z,
        0.147 + r() * 0.017,
        length,
        0.055,
        yaw,
        (r() - 0.5) * 0.025,
        lean,
        0.69 + 0.38 * r()
      )
      for (const level of [0.27, 0.83])
        add(
          'nail',
          x + sin(yaw) * 0.134,
          level,
          z + cos(yaw) * 0.134,
          0.011,
          0.011,
          0.011
        )
    } else if (mat === 'rail') {
      if (x === 8.92) {
        for (const [center, length] of [
          [-10.5, 9],
          [-5.23, 1.34],
          [5.7, 18.6],
        ])
          add('rail', x, y, center, 0.097, length, 0.092, PI / 2, 0, PI / 2)
        continue
      }
      const side = d > w
      // Run the grain along the rails.
      add(
        'rail',
        x,
        y,
        z,
        0.097,
        Math.max(w, d),
        0.092,
        side ? PI / 2 : 0,
        0,
        PI / 2
      )
    }
  }
  for (const s of [-1, 1]) {
    for (let i = -14; i <= 14; i += 2)
      if (s < 0 || i !== -4)
        add('post', s * 8.865, 0.635, i, 0.166, 1.31, 0.174, PI / 2)
    for (let i = -8; i <= 8; i += 2)
      if (s > 0 || i !== -4)
        add('post', i, 0.635, s * 14.865, 0.166, 1.31, 0.174)
  }
  // Closed side gate. Only the loose boards beside its latch can move.
  add('post', 8.865, 0.635, -4.47, 0.166, 1.31, 0.174, PI / 2)
  add('post', 8.865, 0.635, -3.56, 0.166, 1.31, 0.174, PI / 2)
  add('rail', 8.85, 0.56, -5.24, 0.088, 1.34, 0.075, PI / 2, 0, 0.99)
  for (const y of [0.27, 0.83]) add('iron', 8.8, y, -5.8, 0.046, 0.064, 0.42)
  add('iron', 8.78, 0.79, -4.58, 0.05, 0.058, 0.35)
  // Cross bracing and iron straps mark a closed garden gate.
  for (const s of [-1, 1]) {
    add('rail', s * 0.49, 0.55, -14.824, 0.095, 1.11, 0.062, 0, 0, s * 1.03)
    for (const y of [0.27, 0.83])
      add('iron', s * 0.82, y, -14.835, 0.4, 0.054, 0.03)
  }
  cottages.forEach(([x, z, H, rise], i) => {
    const tint = 0.91 + r() * 0.09
    const trim = ['blue', 'ochre', 'blue', 'sage'][i % 4]
    const angle = Math.atan2(rise, 3)
    const hayDoor = x === gardenLoft.x && z === gardenLoft.z
    if (i !== 0 && !hayDoor)
      add('gable', x, H + rise / 2 - 0.006, z, 8, rise, 6, 0, 0, 0, tint)
    const roofTone = 0.69 + 0.3 * r()
    for (const s of [-1, 1]) {
      add(
        'tile',
        x,
        H + rise * 0.45,
        z + s * 1.65,
        8.62,
        0.135,
        3.42 / cos(angle),
        0,
        s * angle,
        0,
        roofTone
      )
      add('iron', x, H - rise * 0.105, z + s * 3.34, 8.63, 0.118, 0.145)
      add('rail', x, H - 0.11, z + s * 3.03, 8.54, 0.21, 0.21)
      for (let j = 0; j < 14; j++)
        add(
          'wood',
          x - 3.94 + j * 0.606,
          H - 0.205,
          z + s * 3.12,
          0.105,
          0.147,
          0.45,
          0,
          s * angle
        )
      add(
        'clay',
        x + s * 4.29,
        H + rise * 0.45,
        z + 1.65,
        0.105,
        0.18,
        3.4 / cos(angle),
        0,
        angle
      )
      add(
        'clay',
        x + s * 4.29,
        H + rise * 0.45,
        z - 1.65,
        0.105,
        0.18,
        3.4 / cos(angle),
        0,
        -angle
      )
    }
    for (let j = 0; j < 24; j++)
      add(
        'clay',
        x - 4.1 + j * 0.356,
        H + rise + 0.053,
        z,
        0.353,
        0.145,
        0.235,
        0,
        0,
        0,
        0.83 + r() * 0.23
      )
    add('clay', x + 2, H + rise + 0.61, z + 0.64, 0.75, 0.19, 0.75)
    add('iron', x + 2, H + rise + 0.73, z + 0.64, 0.48, 0.085, 0.48)
    const end = Math.abs(x) > 10
    const yaw = end ? (-Math.sign(x) * PI) / 2 : z > 0 ? PI : 0
    const depth = end ? 4 : 3,
      half = end ? 3 : 4
    function face(k, u, y, offset, w, h, d, v = 1) {
      add(
        k,
        x + u * cos(yaw) + (depth + offset) * sin(yaw),
        y,
        z - u * sin(yaw) + (depth + offset) * cos(yaw),
        w,
        h,
        d,
        yaw,
        0,
        0,
        v
      )
    }
    face('lime', 0, H - 0.035, 0.045, 2 * half + 0.15, 0.14, 0.22)
    // The lane runs along the previously hidden eaves of these two houses.
    if (x > 10) {
      const side = z > 0 ? -1 : 1
      const along = (k, u, y, offset, w, h, d) =>
        add(k, x + u, y, z + side * (3 + offset), w, h, d, side < 0 ? PI : 0)
      for (const u of [-2.57, 0, 2.57]) {
        along(trim, u, 1.74, 0.043, 1.38, 1.61, 0.14)
        along('glass', u, 1.74, 0.126, 1.14, 1.39, 0.045)
        along('lime', u, 1.74, 0.164, 0.066, 1.43, 0.063)
        along('lime', u, 1.89, 0.164, 1.17, 0.064, 0.061)
        along('lime', u, 0.94, 0.126, 1.51, 0.112, 0.44)
        along('lime', u, 2.58, 0.089, 1.52, 0.087, 0.27)
        if (z > 0) {
          along('clay', u, 1.09, 0.21, 0.97, 0.18, 0.195)
          for (let j = 0; j < 12; j++) {
            along(
              'foliage',
              u - 0.45 + j * 0.08,
              1.21,
              0.26,
              0.115,
              0.098,
              0.109
            )
            along(
              'geranium',
              u - 0.45 + j * 0.08,
              1.32 + 0.073 * sin(j * 4),
              0.26,
              0.072,
              0.062,
              0.059
            )
          }
        }
      }
    }
    if (hayDoor) {
      // Two triangular cheeks and the central gable above an open hay door.
      const sill = gardenLoft.deck,
        halfWidth = 0.63
      const top = H + rise * (1 - halfWidth / 3)
      const lintel = sill + 1.06
      for (const s of [-1, 1]) {
        add(
          'cheek',
          x + 3.93,
          (H + top) / 2,
          z + (s * (3 + halfWidth)) / 2,
          0.14,
          top - H,
          3 - halfWidth,
          s < 0 ? PI : 0
        )
        face('timber', s * halfWidth, sill + 0.54, 0.008, 0.094, 1.18, 0.24)
        // Open shutters with iron strap hinges and diagonal braces.
        for (let j = 0; j < 5; j++)
          face(
            'sage',
            s * (0.746 + j * 0.112),
            sill + 0.53,
            0.078,
            0.109,
            1.016,
            0.053,
            0.73 + 0.22 * r()
          )
        for (const y of [0.18, 0.87]) {
          face('iron', s * 0.91, sill + y, 0.116, 0.52, 0.045, 0.024)
          for (const d of [0.7, 1.09])
            face('nail', s * d, sill + y, 0.135, 0.014, 0.014, 0.012)
        }
        add(
          'timber',
          x + 4.114,
          sill + 0.53,
          z + s * 0.965,
          0.034,
          0.79,
          0.055,
          0,
          s * 0.58
        )
      }
      face(
        'lime',
        0,
        (lintel + top) / 2,
        -0.07,
        halfWidth * 2,
        top - lintel,
        0.14
      )
      add(
        'gable',
        x + 3.93,
        (top + H + rise) / 2,
        z,
        0.14,
        H + rise - top,
        halfWidth * 2
      )
      face('timber', 0, lintel, 0.02, 1.47, 0.098, 0.26)
      face('timber', 0, sill - 0.035, 0.095, 1.57, 0.087, 0.32)
      face('art', 0, lintel + 0.265, 0.004, 1.15, 0.42, 1)
    } else if (end) {
      face('art', 0, H + 0.77, 0.002, 2.5, 1.41, 1)
      for (const s of [-1, 1]) {
        face(trim, s * 0.26, H + 1.62, 0.026, 0.29, 0.43, 0.045)
        face('iron', s * 0.26, H + 1.62, 0.056, 0.175, 0.306, 0.026)
      }
    }
    for (const u of end ? [-1.85, 0, 1.85] : [-2.85, -0.95, 0.95, 2.85]) {
      if (u === (end ? 0 : -0.95)) {
        if (i === 0) {
          for (const side of [-1, 1])
            face(trim, u + side * 0.7, 1.21, 0.04, 0.16, 2.42, 0.14)
          face(trim, u, 2.5, 0.04, 1.56, 0.16, 0.14)
          face('art', u, H - 0.48, 0.002, 1.62, 0.59, 1)
          continue
        }
        face(trim, u, 1.31, 0.04, 1.46, 2.62, 0.14)
        face('door', u, 1.21, 0.12, 1.16, 2.42, 0.07)
        face('lime', u, 2.64, 0.15, 1.65, 0.11, 0.4)
        if (!end) face('art', u, H - 0.48, 0.002, 1.62, 0.59, 1)
        continue
      }
      face(trim, u, 1.825, 0.045, 1.41, 1.79, 0.15)
      face('lime', u, 1.825, 0.13, 1.16, 1.58, 0.075)
      face('glass', u, 1.825, 0.172, 1.03, 1.45, 0.024)
      face('lime', u, 1.825, 0.199, 0.058, 1.48, 0.06)
      face('lime', u, 1.825, 0.199, 1.08, 0.056, 0.06)
      face('lime', u, 2.76, 0.08, 1.51, 0.115, 0.32)
      face('lime', u, 0.955, 0.13, 1.51, 0.135, 0.44)
      if (r() < 0.85) {
        face('clay', u, 1.13, 0.29, 1.03, 0.22, 0.21)
        for (let j = 0; j < 13; j++) {
          const dx = u + (r() - 0.5) * 1.01
          face(
            'foliage',
            dx,
            1.25 + r() * 0.08,
            0.37,
            0.11,
            0.086,
            0.093,
            0.65 + 0.5 * r()
          )
          face(
            'geranium',
            dx,
            1.36 + r() * 0.15,
            0.35,
            0.066,
            0.062,
            0.061,
            0.55 + 0.6 * r()
          )
        }
      }
    }
  })
}
