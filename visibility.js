import { Box3, Frustum, Matrix4, Vector3 } from 'three'

// Does one solid wall contain the full perspective projection of the box?
// Project both depth extremes. A partial overlap (even at a doorway) stays visible.
function covered(a, b, eye, t0, t1, lo, hi) {
  return (
    eye + (a - eye) * (a < eye ? t1 : t0) > lo &&
    eye + (b - eye) * (b > eye ? t1 : t0) < hi
  )
}
function behindWall({ min, max }, eye, walls) {
  for (const wall of walls) {
    const { alongX, plane, origin, delta } = wall
    const a = alongX ? min.x : min.z
    const b = alongX ? max.x : max.z
    if (delta > 0 ? a <= plane : b >= plane) continue
    const t0 = delta / ((delta > 0 ? b : a) - origin)
    const t1 = delta / ((delta > 0 ? a : b) - origin)
    if (
      covered(
        alongX ? min.z : min.x,
        alongX ? max.z : max.x,
        alongX ? eye.z : eye.x,
        t0,
        t1,
        wall.lo,
        wall.hi
      ) &&
      covered(min.y, max.y, eye.y, t0, t1, wall.bottom, wall.top)
    )
      return true
  }
  return false
}

// A column of the terrain grid screens a reach of water only if every
// vertex spanning its projected width clears the highest possible ray.
export function horizons(geometry) {
  const field = geometry.attributes.position
  const stride = geometry.parameters.widthSegments + 1
  const strips = []
  for (let i = 0; i < stride; i++) {
    const x = field.getX(i)
    if (x >= 21 && x <= 36) strips.push({ x, i })
  }
  const start = field.getZ(0),
    end = field.getZ(field.count - 1)
  return ({ min, max }, eye) => {
    if (
      eye.x <= max.x ||
      eye.y <= max.y ||
      Math.min(eye.z, min.z) < start ||
      Math.max(eye.z, max.z) > end
    )
      return false
    for (const { x, i } of strips) {
      if (x >= eye.x) break
      if (x <= max.x) continue
      const t0 = (eye.x - x) / (eye.x - min.x),
        t1 = (eye.x - x) / (eye.x - max.x)
      const highest = eye.y + (max.y - eye.y) * t0 + 0.01
      const lo = eye.z + (min.z - eye.z) * (min.z < eye.z ? t1 : t0)
      const hi = eye.z + (max.z - eye.z) * (max.z > eye.z ? t1 : t0)
      for (let j = i; j < field.count; j += stride) {
        if (j + stride < field.count && field.getZ(j + stride) < lo) continue
        if (field.getY(j) <= highest) break
        if (field.getZ(j) >= hi) return true
      }
    }
    return false
  }
}

export function visibility(boxes) {
  const walls = [],
    active = []
  for (const { mat, x, y, z, w, h, d, tilt } of boxes) {
    if (mat !== 'lime' || tilt || h < 1 || Math.max(w, d) < 1) continue
    const bounds = new Box3().setFromCenterAndSize(
      new Vector3(x, y, z),
      new Vector3(w, h, d)
    )
    const vertical = { bounds, bottom: y - h / 2 + 0.02, top: y + h / 2 - 0.02 }
    if (d > 1)
      walls.push({
        ...vertical,
        alongX: true,
        plane: x,
        lo: z - d / 2 + 0.02,
        hi: z + d / 2 - 0.02,
      })
    if (w > 1)
      walls.push({
        ...vertical,
        alongX: false,
        plane: z,
        lo: x - w / 2 + 0.02,
        hi: x + w / 2 - 0.02,
      })
  }
  const frustum = new Frustum(),
    matrix = new Matrix4(),
    eye = new Vector3()
  const sides = frustum.planes.slice(0, 4)
  const mirrors = [],
    poolBounds = new Box3(),
    reflected = new Box3(),
    animal = new Box3()
  const batches = []
  let shadows
  const corner = new Vector3()
  function inFrame({ min, max }) {
    for (const p of sides) {
      const { x, y, z } = p.normal
      corner.set(
        x < 0 ? min.x : max.x,
        y < 0 ? min.y : max.y,
        z < 0 ? min.z : max.z
      )
      if (p.distanceToPoint(corner) < 0) return false
    }
    return true
  }
  function visible(box) {
    if (shadows) return true
    if (frustum.intersectsBox(box) && !behindWall(box, eye, active)) return true
    // Oblique reflection clipping replaces near/far planes. Only test
    // the four unchanged lateral planes against the mirrored bounds.
    for (const y of mirrors) {
      if (box.max.y < y) continue
      reflected.copy(box)
      reflected.min.y = 2 * y - box.max.y
      reflected.max.y = 2 * y - box.min.y
      if (inFrame(reflected)) return true
    }
    return false
  }
  function pose(root, radius) {
    if (shadows || eye.distanceToSquared(root.position) < 25) return true
    animal.min.copy(root.position).addScalar(-radius)
    animal.max.copy(root.position).addScalar(radius)
    return visible(animal)
  }
  return {
    track(node, mesh = node, padding = 0) {
      mesh.computeBoundingBox()
      batches.push({
        node,
        box: mesh.boundingBox.clone().expandByScalar(padding),
      })
    },
    prepare(camera, first, pool, stream, hidden) {
      shadows = first
      camera.updateMatrixWorld()
      eye.setFromMatrixPosition(camera.matrixWorld)
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse
        )
      )
      active.length = 0
      // Close walls cover large portions of the view. Distant houses
      // seldom hide a whole batch, so leave those to the depth buffer.
      for (const wall of walls) {
        wall.origin = wall.alongX ? eye.x : eye.z
        wall.delta = wall.plane - wall.origin
        if (Math.abs(wall.delta) < 0.1 || wall.bounds.distanceToPoint(eye) > 12)
          continue
        if (frustum.intersectsBox(wall.bounds)) active.push(wall)
      }
      mirrors.length = 0
      const { surface, chute } = stream
      if (surface.visible && !first) {
        const inSight = (box) => frustum.intersectsBox(box) && !hidden(box, eye)
        surface.visible = chute.visible = stream.bounds.some(inSight)
      }
      if (surface.visible) mirrors.push(surface.position.y)
      if (pool.visible) {
        pool.updateMatrixWorld()
        if (!pool.geometry.boundingBox) pool.geometry.computeBoundingBox()
        poolBounds
          .copy(pool.geometry.boundingBox)
          .applyMatrix4(pool.matrixWorld)
        if (!first && !frustum.intersectsBox(poolBounds)) pool.visible = false
        if (pool.visible) mirrors.push(pool.position.y)
      }
      for (const { node, box } of batches) node.visible = visible(box)
    },
    pose,
    show(root, radius) {
      root.visible = pose(root, radius)
      return root.visible
    },
  }
}
