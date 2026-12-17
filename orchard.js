import * as T from 'three'
import { random } from './world.js'

// The shoulders bulge around the recessed stem. Five shallow lobes
// continue down the ribs to the smaller dimple at the blossom end.
export function apples(scene, count) {
  const skin = new T.SphereGeometry(1, 36, 26),
    pos = skin.attributes.position
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = pos.getY(i),
      a = Math.atan2(z, x)
    const rib = Math.sin(5 * a + 0.4 * y),
      r = Math.hypot(x, z)
    const w = (1 + 0.125 * y) * (1 + 0.026 * rib + 0.019 * Math.cos(3 * a))
    pos.setXYZ(
      i,
      x * w,
      0.9 * y - y ** 3 * (0.31 * Math.exp(-r * r * 16) - 0.05 * rib * r),
      z * w
    )
    const gold = T.MathUtils.smoothstep(
      y * 0.62 + Math.sin(a) * 0.5 + 0.13 * Math.cos(a * 17 + y),
      0.18,
      1
    )
    colors.push(
      ...new T.Color(0xc61f0c)
        .lerp(new T.Color(0xffc448), gold)
        .multiplyScalar(0.42 + 0.58 * Math.min(1, 3 * r))
        .toArray()
    )
  }
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  skin.computeVertexNormals()
  const rand = random(732),
    pixels = new Uint8Array(256 * 128 * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    const streak = Math.sin((i % 1024) * 0.28 + Math.sin(i / 29000) * 2)
    const tone = 211 + rand() * 31 + streak * 12
    pixels.set(
      rand() < 0.012
        ? [255, 245, 209, 255]
        : [tone, tone * 0.95, tone * 0.95, 255],
      i
    )
  }
  const map = new T.DataTexture(pixels, 256, 128)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  // A soft ivory bloom dotted with lenticels over red and gold pigment.

  const stem = new T.CylinderGeometry(0.026, 0.05, 0.62, 8)
    .rotateZ(-0.32)
    .translate(0.085, 0.88, 0)
  const leaf = new T.SphereGeometry(1, 12, 6)
    .scale(0.35, 0.023, 0.121)
    .rotateZ(0.27)
    .translate(-0.21, 1.08, 0)
  const parts = [skin, stem, leaf].map((geometry, i) => {
    const material = new T.MeshStandardMaterial(
      i
        ? { color: i === 1 ? 0x543017 : 0x566024 }
        : {
            map,
            vertexColors: true,
            bumpMap: map,
            bumpScale: 0.0012,
            roughness: 0.36,
          }
    )
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  })
  const size = new T.Vector3(),
    matrix = new T.Matrix4(),
    tilt = new T.Quaternion(),
    rotation = new T.Quaternion()
  return (i, p, r, q) => {
    tilt.setFromEuler(
      new T.Euler(0.42 * Math.sin(i), i * 2.39, 0.38 * Math.cos(i * 13))
    )
    rotation.copy(q).multiply(tilt)
    matrix.compose(p, rotation, size.setScalar(r))
    parts.forEach((mesh, k) => {
      mesh.setMatrixAt(i, matrix)
      mesh.instanceMatrix.needsUpdate = true
      if (!k) mesh.setColorAt(i, new T.Color(1, 0.7 + 0.3 * Math.cos(i), 0.7))
    })
  }
}
