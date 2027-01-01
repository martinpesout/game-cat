import { hayShelter,underRoof } from './hay-shelter.js'
import { previewWillows } from './willows.js'
import { buildPond } from './pond.js?frog-leaves'
import { pond, pondShore } from './pond-layout.js?frog-leaves'
import { aviary } from './songbirds.js'
import { instrument } from './bells.js'
import { squirrel } from './squirrel.js?calls'
import { visibility, horizons } from './visibility.js'
import { rainAt } from './weather.js'
import { countryside } from './mill.js?pond2'
import { terrain, puddles, shore, hideawayClearance } from './country.js?willows'
import { buildHideaways } from './hideaways.js?hideaways'
import { furnishings } from './play.js?hideaways'
import { horse, hen } from './farm.js?horse-audio'
import { playthings } from './playthings.js?hideaways'
import { rescue } from './adventure.js?calls'
import { firePit } from './fire.js?ember'
import { pitDistance } from './pit.js?stone'
import { attic } from './attic.js?hay'
import { furnish } from './cottage.js?lane'
import { villageMaterials, buildVillage } from './village.js?lane'
import { butterflies } from './butterflies.js?gaze'
import { plantGarden } from './plants.js?hideaways'
import { createChick, createBrood } from './chick.js?calls'
import { createMouse } from './mouse.js?mill'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { hedgehog } from './hedgehog.js'
import { boxes, trees, path, random } from './world.js?story'
const r = random(1066),
  pi = Math.PI
export async function garden(scene, voices = {}) {
  const loader = new T.TextureLoader()
  async function loadTexture(file) {
    const url = 'assets/' + file
    try {
      return await loader.loadAsync(url)
    } catch {
      return loader.loadAsync(url)
    }
  }
  const [textures, bytes] = await Promise.all([
    Promise.all(
      [
        'm0.jpg',
        'm1.jpg',
        'm2.jpg',
        'm3.jpg',
        null, // Retain texture slots used by the village and cottage.
        'f2.webp',
        'bark.jpg',
        'spray0.webp',
        'spray1.webp',
        'blade0.webp',
        'blade1.webp',
        'tortoiseshell.jpg',
        'house0.jpg',
        'house1.jpg',
        'house2.jpg',
        'house3.jpg',
        'oak.jpg',
        'madonna.webp',
      ].map((file) => file && loadTexture(file))
    ),
    fetch('assets/gi.bin').then((res) => res.arrayBuffer()),
  ])
  for (const t of textures) {
    if (!t) continue
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
  }
  function gi(start, w, h) {
    // The bake stores RGB triples. Upload RGBA8 for WebGL2 immutable storage.
    const rgb = new Uint8Array(bytes, start, w * h * 3)
    const rgba = new Uint8Array(w * h * 4)
    for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
      rgba[j] = rgb[i]
      rgba[j + 1] = rgb[i + 1]
      rgba[j + 2] = rgb[i + 2]
      rgba[j + 3] = 255
    }
    const tex = new T.DataTexture(rgba, w, h)
    tex.magFilter = tex.minFilter = T.LinearFilter
    tex.needsUpdate = true
    return tex
  }
  const ground = gi(0, 144, 240),
    probes = gi(144 * 240 * 3, 12, 360)
  function surface(color, map, scale = 1, cut = false, floor = false) {
    const m = new T.MeshStandardMaterial({
      color,
      map: textures[map] || null,
      side: cut ? T.DoubleSide : T.FrontSide,
      alphaTest: cut ? 0.44 : 0,
      roughness: 0.83,
    })
    if (map === undefined) {
      m.bumpMap = textures[1]
      m.bumpScale = 0.008
    }
    if (map != null && map < 4) {
      m.bumpMap = m.map
      m.bumpScale = 0.035
    }
    m.customProgramCacheKey = () => [cut, floor, scale].join('/')
    m.onBeforeCompile = (s) => {
      s.uniforms.irr = { value: ground }
      s.uniforms.vol = { value: probes }
      s.vertexShader =
        'varying vec3 worldP;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
 vec4 wp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wp=instanceMatrix*wp;
 #endif
 worldP=(modelMatrix*wp).xyz;
 #include <project_vertex>`
        )
      s.fragmentShader =
        `varying vec3 worldP;
 uniform sampler2D irr,vol;
 vec3 probe(vec2 uv,float plane){
 return texture2D(vol,vec2(uv.x,(uv.y+plane)/18.)).rgb;}
 vec3 layer(vec2 uv,vec3 n,float k){
 return probe(uv,k+step(n.x,0.))*n.x*n.x+
 probe(uv,k+2.+step(n.y,0.))*n.y*n.y+
 probe(uv,k+4.+step(n.z,0.))*n.z*n.z;}
 ` +
        s.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `
 #include <roughnessmap_fragment>
 float stain=sin(worldP.x*7.+sin(worldP.z*4.))*cos(worldP.z*8.+worldP.y*3.);
 float damp=(1.-smoothstep(.0,.45,worldP.y))*(.56+.24*stain);
 roughnessFactor-=damp*${cut ? '0.1' : '0.43'};
 diffuseColor.rgb*=1.-damp*.24;`
          )
          .replace(
            '#include <lights_fragment_end>',
            `
 #include <lights_fragment_end>
 vec2 pos=worldP.xz/vec2(18.,30.)+.5;
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 vec2 grid=clamp(pos,vec2(.042,.026),vec2(.958,.974));
 float height=clamp((worldP.y-.35)/1.6,0.,1.999);
 float band=floor(height)*6.;
 vec3 bounce=${
   floor
     ? 'texture2D(irr,clamp(pos,.002,.998)).rgb'
     : 'mix(layer(grid,wn,band),layer(grid,wn,band+6.),fract(height))'
 };
 float outside=max(abs(pos.x-.5),abs(pos.y-.5));
 reflectedLight.indirectDiffuse+=bounce*diffuseColor.rgb*1.24*(1.-smoothstep(.5,.65,outside));`
          )
    }
    if (scale !== 1) m.map.repeat.setScalar(scale)
    return m
  }
  const village = villageMaterials(surface, textures[13])
  const mats = {
    ...village.mats,
    wood: surface(0xb69b77, 2),
    tile: surface(0xeeeeee, 3, 3),
    trunk: surface(0x776451, 2),
    leaf: surface(0xffd68a, 5, 1, true),
    apple: surface(0xb32c0a),
    pumpkin: surface(0xe46b10),
  }
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    ball = new T.SphereGeometry(1, 12, 9)
  const view = visibility(boxes)
  const showWillows = previewWillows(scene, view, textures[6])
  const groups = new Map(),
    obj = new T.Object3D()
  function add(k, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, tint = 1) {
    if (k === 'leaf' && hideawayClearance(x, z) < Math.hypot(w, h) / 2) return
    // Oak boards use the original instance index to select the grain.
    const simple =
      !village.shapes[k] && !['apple', 'pumpkin', 'picket', 'post'].includes(k)
    const tile = simple && mats[k]?.transparent === false ? 14 : 7
    const id = [k, Math.floor(x / tile), Math.floor(z / tile)].join()
    if (!groups.has(id)) groups.set(id, { k, items: [] })
    obj.position.set(x, y, z)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    groups
      .get(id)
      .items.push([obj.matrix.clone(), new T.Color(tint, tint, tint)])
  }
  function flush() {
    for (const { k, items } of groups.values()) {
      const geo =
        village.shapes[k] ??
        (k === 'leaf' ? plane : ['apple', 'pumpkin'].includes(k) ? ball : cube)
      const mesh = new T.InstancedMesh(geo, mats[k], items.length)
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.receiveShadow = true
      mesh.castShadow = k !== 'leaf' && k !== 'art' && k !== 'baleShade'
      view.track(mesh)
      scene.add(mesh)
    }
    groups.clear()
  }
  for (let { mat, x, y, z, w, h, d, tilt } of boxes) {
    if (
      [
        'hedge',
        'trunk',
        'rail',
        'picket',
        'hearth',
        'roofProxy',
        'coop',
      ].includes(mat)
    )
      continue
    add(mat, x, y, z, w, h, d, 0, tilt, 0, 0.78 + r() * 0.22)
  }
  buildVillage(add)
  const bonfire = firePit(scene, textures)
  const fire = furnish(scene, add, mats, village.shapes, textures)
  const toys = playthings(scene, mats, village.shapes)
  const chickQuest = rescue(scene, add)
  const dust = attic(scene, add, mats, village.shapes)
  hayShelter(add)
  const frogs = buildPond(scene, add, view, textures, mats.leaf)
  const hog = hedgehog(scene, mats.leaf)
  const friend = squirrel(scene, voices.chitter)
  const plants = plantGarden(scene, surface, view)
  const mill = countryside(scene, add, mats, village.shapes, textures, plants)
  const songbirds = aviary(scene, add)
  const bells = instrument(scene, add, textures[16])
  const hides = buildHideaways(scene, add, view)
  const props = furnishings(scene, add, mats, mill)
  props.hides = hides
  const mare = horse(scene, voices.horseSound),
    chicken = hen(scene, voices.hen)
  const flock = butterflies(scene, textures[11])
  const chick = createChick()
  const other = createChick()
  other.root.scale.setScalar(0.91)
  scene.add(chick.root, other.root)
  const brood = createBrood([chick, other], voices.peep)
  for (let [x, z] of [
    [-2.8, 4.35],
    [3.9, 3.4],
    [5, 8.35],
    [-5.2, -4.7],
    [4, -10],
  ]) {
    for (let j = 0; j < 3; j++) {
      let q = 0.12 + r() * 0.18,
        X = x + j * 0.49
      for (let i = 0; i < 10; i++)
        add(
          'pumpkin',
          X + q * 0.5 * Math.sin((i * pi) / 5),
          q * 0.77,
          z + q * 0.5 * Math.cos((i * pi) / 5),
          q * 0.56,
          q * 0.79,
          q * 0.56,
          0,
          0,
          0,
          0.72 + 0.26 * r()
        )
      add('trunk', X, q * 1.6, z, 0.042, 0.105, 0.044, 0, 0.32, 0.16)
    }
  }
  flush()
  // Scatter windblown leaves along the garden borders and around the apple trees.
  for (const [x, z] of trees) {
    for (let j = 0; j < 110; j++) {
      const a = r() * pi * 2,
        d = 0.3 + r() * 2.2,
        size = 0.07 + r() * 0.13
      if (pitDistance(x + Math.sin(a) * d, z + Math.cos(a) * d) < 0.68) continue
      add(
        'leaf',
        x + Math.sin(a) * d,
        0.024 + r() * 0.023,
        z + Math.cos(a) * d,
        size,
        size,
        1,
        a,
        -pi / 2 + r() * 0.21,
        0,
        0.26 + r() * 0.73
      )
    }
  }
  flush()
  const worker = new Worker('./debris.js?stone', { type: 'module' })
  worker.onmessage = ({ data }) => {
    plants.meadow(data.grass)
    for (const [x, z, size, a, t] of data.leaves) {
      add(
        'leaf',
        x,
        0.017 + t * 0.009,
        z,
        size,
        size,
        1,
        a,
        -pi / 2 + 0.11 * t,
        0,
        0.36 + t * 0.64
      )
    }
    flush()
    worker.terminate()
  }
  const lawn = new T.Mesh(
    new T.PlaneGeometry(96, 96, 284, 192),
    surface(0xe2d48a, 0, 40, false, true)
  )
  lawn.geometry.rotateX(-pi / 2)
  const field = lawn.geometry.attributes.position
  // Reserve the finest grid for the stream and path, keeping distant fields coarse.
  for (let i = 0; i < field.count; i++) {
    const u = i % 285,
      v = Math.floor(i / 285)
    const x =
      u <= 16
        ? -48 + 4 * u
        : u <= 24
        ? 16 + (u - 16) * 0.2
        : u <= 60
        ? 17.6 + (u - 24) * 0.1
        : u <= 276
        ? 21.2 + (u - 60) * 0.25
        : 75.2 + (u - 276) * 4
    const z =
      v < 24
        ? -48 + v * 1.25
        : v <= 168
        ? (v - 96) * 0.25
        : 18 + (v - 168) * 1.25
    field.setXYZ(i, x, terrain(x, z), z)
    lawn.geometry.attributes.uv.setXY(i, x / 96 + 0.5, 0.5 - z / 96)
  }
  lawn.geometry.computeVertexNormals()
  lawn.receiveShadow = true
  scene.add(lawn)
  const strip = new T.PlaneGeometry(2, 30, 1, 160),
    v = strip.attributes.position
  strip.rotateX(-pi / 2)
  for (let i = 0; i < v.count; i++)
    v.setX(i, v.getX(i) + path(v.getZ(i)) + 0.06 * r())
  const stone = surface(0xdac6a7, 1, 1, false, true)
  stone.map.repeat.set(1, 15)
  const road = new T.Mesh(strip, stone)
  road.position.y = 0.008
  road.receiveShadow = true
  scene.add(road)
  const surfaceShape = new T.CircleGeometry(1, 80)
  const rim = surfaceShape.attributes.position
  for (let i = 1; i < rim.count; i++) {
    const x = rim.getX(i),
      y = rim.getY(i)
    const scale = shore(Math.atan2(-y, x))
    rim.setXY(i, x * scale, y * scale)
  }
  // Share one reflection pass. Other pools keep a dark wet sheen.
  const sheen = new T.MeshStandardMaterial({
    color: 0x645444,
    roughness: 0.075,
    transparent: true,
    opacity: 0.58,
  })
  const pools = puddles.map(({ x, y, z, rx, rz, depth }) => {
    const patch = new T.Mesh(surfaceShape, sheen)
    patch.position.set(x, y + depth, z)
    patch.scale.set(rx, rz, 1)
    patch.rotation.x = -pi / 2
    scene.add(patch)
    return patch
  })
  const pondShape = new T.CircleGeometry(1, 128)
  const edge = pondShape.attributes.position
  for (let i = 1; i < edge.count; i++) {
    const x = edge.getX(i), y = edge.getY(i)
    const r = pondShore(Math.atan2(-y, x))
    edge.setXY(i, r * x, r * y)
  }
  const forestWater = new T.Mesh(pondShape, sheen)
  forestWater.position.set(pond.x, pond.y + .002, pond.z)
  forestWater.scale.set(pond.rx, pond.rz, 1)
  forestWater.rotation.x = -pi / 2
  scene.add(forestWater)
  pools.push(forestWater)
  const pool = new Reflector(surfaceShape, {
    textureWidth: 384,
    textureHeight: 256,
    color: 0x746952,
    clipBias: 0.001,
  })
  pool.rotation.x = -pi / 2
  pool.material.transparent = true
  pool.material.fragmentShader = pool.material.fragmentShader.replace(
    'vec4( blendOverlay( base.rgb, color ), 1.0 )',
    'vec4( mix(blendOverlay(base.rgb,color), vec3(.12,.15,.16), .19), .62 )'
  )
  pool.material.uniforms.pondTime = {value:0}
  pool.material.uniforms.pondActive = {value:0}
  pool.material.fragmentShader = pool.material.fragmentShader.replace(
    'uniform vec3 color;',
    'uniform vec3 color; uniform float pondTime; uniform float pondActive;'
  ).replace(
    'texture2DProj( tDiffuse, vUv )',
    'texture2DProj(tDiffuse, vUv + vec4(pondActive * vUv.w * vec2(.0028*sin(vUv.y*71.+pondTime*1.9), .0015*cos(vUv.x*87.-pondTime*2.2)), 0., 0.))'
  )
  scene.add(pool)
  const leaves = new T.InstancedMesh(plane, mats.leaf, 165)
  leaves.frustumCulled = false
  scene.add(leaves)
  const drift = Array.from({ length: 165 }, () => [
    r() * 20 - 10,
    r() * 7,
    r() * 30 - 15,
    r() + 0.6,
  ])
  const { root: mouse, animate } = createMouse()
  const shade = new T.Mesh(
    new T.PlaneGeometry(0.4, 0.67),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { strength: { value: 0.65 } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float strength;void main(){
    gl_FragColor=vec4(.023,.011,.003,strength*(1.-smoothstep(.06,.5,length(v-.5))));}`,
    })
  )
  shade.rotation.order = 'YXZ'
  shade.rotation.x = -pi / 2
  scene.add(mouse, shade)
  const rain = new T.BufferGeometry(),
    drops = new Float32Array(900 * 6)
  rain.setAttribute('position', new T.BufferAttribute(drops, 3))
  const shower = new T.LineSegments(
    rain,
    new T.LineBasicMaterial({
      color: 0xfff1d4,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    })
  )
  shower.frustumCulled = false
  scene.add(shower)
  const rainSeeds = Array.from({ length: 900 }, () => [
    r() * 18 - 9,
    r() * 5,
    r() * 30 - 15,
  ])
  // The cinematic camera can move after the simulation step. Resolve
  // visibility once its final transform is known, before any reflection pass.
  const hidden = horizons(lawn.geometry)
  let frame
  scene.userData.prepareView = (camera, first) => {
    if (!frame) return
    const { t, dt, distance, jump, player, speed } = frame
    frame = null
    view.prepare(camera, first, pool, mill.water, hidden)
    showWillows(player)
    frogs.draw(t, player)
    view.show(bells.root, 0.75)
    songbirds.update(t,dt,player,speed,view.show)
    hog.update(t,dt,player,view.show)
    friend.update(t,dt,player,view.show)
    mare(t, player, view.show, dt)
    chicken(t, dt, player, view.show)
    animate(t, dt, distance, jump, view.pose(mouse, 1))
    if (player) brood.update(t, dt, player, speed, view.show)
    else {
      chick.update(t)
      other.root.visible = false
    }
    flock.update(t, view.show)
  }
  return {
    greet: mare.greet,
    frogs,
    hog,
    friend,
    songbirds, mill, textures,
    bells,
    mouse,
    toys,
    props,
    rescue: chickQuest,
    chick: chick.root,
    butterfly: flock.first,
    butterflies: flock.roots,
    resetBrood: brood.reset,
    update(t, dt, distance, jump, player, speed = 0) {
      toys.update(dt)
      let nearest = null,
        range = 10
      for (const patch of pools) {
        const d = patch.position.distanceTo(player)
        patch.visible = true
        if (d < range) {
          nearest = patch
          range = d
        }
      }
      pool.visible = !!nearest
      if (nearest) {
        nearest.visible = false
        pool.geometry = nearest.geometry
        pool.material.uniforms.pondTime.value = t
        pool.material.uniforms.pondActive.value = Number(nearest === forestWater)
        pool.position.copy(nearest.position)
        pool.scale.copy(nearest.scale)
      }
      props.update(t, dt)
      mill.update(t, dt, player)
      frame = { t, dt, distance, jump, player, speed }
      shade.visible = mouse.visible
      fire(t)
      bonfire(t)
      dust(t)
      plants.update(t)
      shade.rotation.y = mouse.rotation.y
      shade.material.uniforms.strength = 0.65 - 0.53 * jump
      shade.position.set(mouse.position.x, 0.018, mouse.position.z)
      shower.material.opacity = 0.13 * rainAt(t)
      shower.visible = shower.material.opacity > 0.001
      if (shower.visible) {
        rainSeeds.forEach(([seedX, h, z], i) => {
          // Recycle drops behind the player along the extended lane.
          const x =
            seedX + 18 * Math.round((Math.max(0, player.x - 1) - seedX) / 18)
          let y = 5 - ((h + t * 4) % 5)
          if (y<2.66 && underRoof(x+y*.12,z)) y=-1
          drops.set(
            [x + y * 0.12, y, z, x + y * 0.12 + 0.011, y + 0.095, z],
            6 * i
          )
        })
        rain.attributes.position.needsUpdate = true
      }
      drift.forEach(([x, y, z, s], i) => {
        obj.position.set(
          x + Math.sin(t * s + y),
          7 - ((y + t * 0.54 * s) % 7),
          z + Math.cos(t + x)
        )
        obj.rotation.set(t * s, x + t * 0.73, y + t)
        obj.scale.setScalar(0.095 * s)
        obj.updateMatrix()
        leaves.setMatrixAt(i, obj.matrix)
      })
      leaves.instanceMatrix.needsUpdate = true
    },
  }
}
