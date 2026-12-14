import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from './world.js'
import { pit } from './pit.js?stone'

// Tileable turbulence shared by the oxide, rising flame fronts and smoke.
function turbulence(r) {
  const n = 256,
    data = new Uint8Array(n * n)
  const f = (t) => t * t * (3 - 2 * t)
  for (let size = 4; size <= 128; size *= 2) {
    const grid = Float32Array.from({ length: size * size }, r)
    const value = (x, y) => grid[(x % size) + (y % size) * size]
    for (let i = 0; i < data.length; i++) {
      const x = ((i % n) * size) / n,
        y = (Math.floor(i / n) * size) / n,
        a = Math.floor(x),
        b = Math.floor(y)
      const row = (j) =>
        T.MathUtils.lerp(value(a, j), value(a + 1, j), f(x - a))
      data[i] +=
        T.MathUtils.lerp(row(b), row(b + 1), f(y - b)) *
        95 *
        Math.pow(4 / size, 0.61)
    }
  }
  const tex = new T.DataTexture(data, n, n, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

const vertex = `
attribute vec4 seed;
uniform float time;
varying vec2 v;
varying float phase, age;
void main(){
 v=uv;
 phase=seed.x;
 age=fract(time*seed.y+phase);
 vec3 p;
 vec2 q=position.xy;
 #ifdef SMOKE
 float h=age*2.7;
 p=vec3(.11*sin(phase*42.+h*3.)+.072*h*h,.57+h,.12*cos(phase*71.+h*2.));
 q*=.32+age*1.12;
 #elif defined(SPARK)
 p=vec3(seed.z+.03*sin(14.*age+phase*66.)+.27*age*age,.37+age*(1.55-phase*.75),seed.w+.035*cos(age*15.));
 q*=vec2(.004,.009+.019*phase)*(1.-age*.64);
 #endif
 vec4 eye=modelViewMatrix*vec4(p,1.);
 eye.xy+=q;
 gl_Position=projectionMatrix*eye;
}`

const fragment = `
uniform sampler2D flow;
uniform float time;
varying vec2 v;
varying float phase, age;
float field(vec2 p){return texture2D(flow,p).r;}
void main(){
 #ifdef SMOKE
 vec2 q=v-.5;
 float n=field(q*.78+vec2(phase*5.-.095*time,-time*.08));
 float falloff=1.-smoothstep(.05,.49,length(q)+.3*(n-.46));
 float alpha=falloff*smoothstep(.22,.7,n)*smoothstep(0.,.12,age)*(1.-smoothstep(.32,1.,age));
 gl_FragColor=vec4(mix(vec3(.125,.118,.115),vec3(.55,.53,.49),age),alpha*.34);
 #elif defined(SPARK)
 gl_FragColor=vec4(5.,1.4,.15,(1.-smoothstep(.24,.5,length(v-.5)))*(1.-age));
 #endif
}`

// Composite back-to-front through a world-space field. Every slice is depth
// tested against the bowl and logs so flame can travel through their gaps.
function flames(r, time) {
  const size = 48
  const noise = new T.Data3DTexture(
    Uint8Array.from({ length: size ** 3 }, () => 256 * r()),
    size,
    size,
    size
  )
  noise.format = T.RedFormat
  noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.needsUpdate = true
  const count = 26
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  geometry.instanceCount = count
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.66, 0), 0.7)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time, noise: { value: noise } },
    vertexShader: `
  varying vec3 p;
  void main(){
    vec2 front=normalize(cameraPosition.xz-modelMatrix[3].xz);
    float slice=(float(gl_InstanceID)+.5)/${count}. - .5;
    vec2 xz=.76*(front*slice+vec2(front.y,-front.x)*position.x);
    p=vec3(xz.x,uv.y,xz.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.29+p.y*.85,p.z,1.);
  }`,
    fragmentShader: `
  uniform highp sampler3D noise;
  uniform float time;
  varying vec3 p;
  float n(vec3 q){return texture(noise,q/48.).r-.5;}
  void main(){
    float h=p.y;
    vec2 xz=p.xz-vec2(.082,-.02)*h*h;
    if(length(xz)>.365-.17*h)discard;
    vec3 stream=vec3(xz.x*6.,h*3.1-time*2.85,xz.y*6.);
    vec2 bend=vec2(n(stream),n(stream+12.3));
    xz+=bend*(.095+.20*h);
    vec3 q=vec3(xz.x*13.,h*5.2-time*4.8,xz.y*13.);
    float eddies=n(q)+.47*n(2.07*q+time*.36)+.21*n(4.4*q);
    // Narrow ribbons rise from cracks between the pieces of wood.
    float fissure=abs(sin(29.*xz.x+2.7*eddies)*cos(24.*xz.y-1.6*eddies));
    float plume=.86-h-length(xz)*2.8+eddies*.86+.39*n(stream+6.)-.26*fissure;
    plume+=.14*n(q*7.+vec3(0.,2.*time,0.));
    float edge=1.-smoothstep(.285,.372,length(p.xz));
    float density=smoothstep(.075,.14,plume)*smoothstep(0.,.11,h)*edge*(1.-smoothstep(.72,.99,h));
    float hot=smoothstep(.09,.61,plume);
    vec3 flame=mix(vec3(2.55,.085,.003),vec3(4.5,1.12,.035),hot);
    flame+=vec3(2.8,2.7,.74)*hot*hot;
    gl_FragColor=vec4(flame,density*.32);
  }`,
  })
  const volume = new T.Mesh(geometry, material)
  volume.renderOrder = 2
  return volume
}

// Cut uneven flagstones along the bisectors between neighbouring centres.
function paving(r) {
  const sites = [new T.Vector2(0.03, -0.02)]
  for (let i = 0; i < 11; i++) {
    const a = (i * Math.PI * 2) / 11,
      radius = 0.37 + r() * 0.13
    sites.push(new T.Vector2(Math.cos(a) * radius, Math.sin(a) * radius))
  }
  const stones = sites.map((site) => {
    const radius = 0.56 + r() * 0.14
    let shape = Array.from(
      { length: 24 },
      (_, i) =>
        new T.Vector2(
          Math.cos((i * Math.PI) / 12) * radius,
          Math.sin((i * Math.PI) / 12) * radius
        )
    )
    for (const other of sites) {
      if (site === other) continue
      const normal = other.clone().sub(site)
      const border = normal.dot(other.clone().lerp(site, 0.5))
      const clipped = []
      shape.forEach((v, i) => {
        const w = shape[(i + 1) % shape.length],
          a = normal.dot(v) - border,
          b = normal.dot(w) - border
        if (a <= 0) clipped.push(v)
        if (a * b < 0) clipped.push(v.clone().lerp(w, a / (a - b)))
      })
      shape = clipped
    }
    const stone = new T.ExtrudeGeometry(
      new T.Shape(shape.map((v) => v.lerp(site, 0.11))),
      {
        depth: 0.034 + r() * 0.009,
        bevelSegments: 2,
        bevelThickness: 0.009,
        bevelSize: 0.009,
      }
    )
    const colors = [],
      v = stone.attributes.position
    const c = new T.Color(0x8e9398).lerp(new T.Color(0x4b4d57), r())
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i)
      const shade =
        (0.73 + 0.2 * Math.cos(x * 42 + y * 25) + 0.12 * r()) *
        (0.48 + 0.65 * Math.hypot(x, y))
      colors.push(c.r * shade, c.g * shade, c.b * shade)
    }
    stone.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    return stone.rotateX(-Math.PI / 2).translate(0, -0.013, 0)
  })
  return mergeGeometries(stones)
}

export function firePit(scene, textures) {
  const group = new T.Group()
  group.position.set(pit.x, 0, pit.z)
  scene.add(group)
  const r = random(162),
    flow = turbulence(r),
    time = { value: 0 }
  const tau = Math.PI * 2
  function mesh(geo, material) {
    const item = new T.Mesh(geo, material)
    item.receiveShadow = item.castShadow = true
    group.add(item)
    return item
  }
  const steel = new T.MeshStandardMaterial({
    color: 0x766960,
    metalness: 0.38,
    roughness: 0.47,
    bumpMap: flow,
    bumpScale: 0.0018,
    side: T.DoubleSide,
  })
  const profile = [
    [0.001, 0.151],
    [0.14, 0.152],
    [0.226, 0.172],
    [0.293, 0.209],
    [0.345, 0.252],
    [0.385, 0.303],
    [0.41, 0.36],
    [0.416, 0.375],
    [0.403, 0.375],
    [0.37, 0.313],
    [0.334, 0.267],
    [0.281, 0.224],
    [0.219, 0.19],
    [0.13, 0.168],
    [0.001, 0.168],
  ]
  const bowl = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    96
  )
  const tint = []
  const positions = bowl.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i),
      y = positions.getY(i)
    const rust =
      0.5 +
      0.24 * Math.sin(49 * x + z * 13) +
      0.18 * Math.cos(23 * z - 12 * y) +
      0.07 * r()
    const c = new T.Color(0x919ca5).lerp(new T.Color(0xff9861), rust * rust)
    if (i % profile.length >= 8) c.multiplyScalar(0.26)
    tint.push(c.r, c.g, c.b)
  }
  bowl.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  const metal = steel.clone()
  metal.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     outgoingLight+=vec3(.098,.09,.08)*rim+vec3(.045,.033,.026)*smoothstep(.52,.92,vBumpMapUv.y);
     #include <opaque_fragment>`
    )
  }
  metal.vertexColors = true
  mesh(bowl, metal)
  const iron = [
    new T.TorusGeometry(0.41, 0.013, 10, 96)
      .rotateX(Math.PI / 2)
      .translate(0, 0.375, 0),
  ]
  for (let i = 0; i < 4; i++) {
    const angle = (i * tau) / 4 + 0.55
    iron.push(
      new T.CylinderGeometry(0.026, 0.019, 0.226, 12)
        .rotateZ(0.33)
        .translate(0.29, 0.135, 0)
        .rotateY(angle)
    )
    iron.push(
      new T.CylinderGeometry(0.037, 0.041, 0.016, 16)
        .translate(0.33, 0.04, 0)
        .rotateY(angle)
    )
  }
  for (const s of [-1, 1]) {
    iron.push(
      new T.TorusGeometry(0.082, 0.009, 8, 32, Math.PI)
        .rotateZ(-Math.PI / 2)
        .rotateX(Math.PI / 2)
        .translate(0.389, 0.339, 0)
        .rotateY((s * Math.PI) / 2)
    )
    for (const x of [-0.082, 0.082])
      iron.push(
        new T.SphereGeometry(0.016, 10, 7).translate(x, 0.339, 0.385 * s)
      )
  }
  mesh(mergeGeometries(iron), steel)
  const pad = new T.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: flow,
    bumpScale: 0.037,
    roughness: 1,
  })
  pad.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    float grain=texture2D(bumpMap,vBumpMapUv*3.).r;
    float veins=texture2D(bumpMap,vBumpMapUv*.62+grain*.045).r;
    diffuseColor.rgb*=.22+.94*grain+.62*smoothstep(.35,.68,veins);
    diffuseColor.rgb+=.07*smoothstep(.67,.74,grain);
   `
    )
  }
  mesh(paving(random(741)), pad)
  const coal = new T.DodecahedronGeometry(1, 0)
  const bed = new T.InstancedMesh(
    coal,
    new T.MeshStandardMaterial({ roughness: 1 }),
    112
  )
  const glow = new T.InstancedMesh(coal, new T.MeshBasicMaterial(), 84)
  const o = new T.Object3D()
  for (const batch of [bed, glow]) {
    for (let i = 0; i < batch.count; i++) {
      const a = tau * r(),
        d = 0.224 * Math.sqrt(r()),
        size = (batch === bed ? 0.036 : 0.012) + r() * 0.026
      o.position.set(d * Math.cos(a), 0.268 + 0.035 * r(), d * Math.sin(a))
      o.scale.set(size, size * 0.73, size * 1.31)
      o.rotation.set(r(), a, r())
      o.updateMatrix()
      batch.setMatrixAt(i, o.matrix)
      batch.setColorAt(
        i,
        batch === bed
          ? new T.Color(0x383335).multiplyScalar(0.15 + r())
          : new T.Color(1 + r() * 3, 0.035 + r() * 0.26, 0.004)
      )
    }
    group.add(batch)
  }
  const logs = []
  for (let i = 0; i < 6; i++) {
    const a = i % 2 ? 1.32 : 0.1
    const wood = new T.CylinderGeometry(0.046, 0.056, 0.55 - r() * 0.11, 12, 5)
    const p = wood.attributes.position
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j)
      const scale = 1 + 0.09 * Math.sin(x * 109 + z * 54 + y * 14)
      p.setXYZ(j, x * scale, y, z * scale)
    }
    wood
      .rotateZ(1.42 + 0.26 * r())
      .translate(0, 0.331 + i * 0.024, ((i % 3) - 1) * 0.142)
      .rotateY(a)
    logs.push(wood)
  }
  const char = new T.MeshStandardMaterial({
    map: textures[6],
    color: 0x614133,
    bumpMap: textures[6],
    bumpScale: 0.006,
  })
  char.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
     float bark=texture2D(bumpMap,vBumpMapUv).g;
     float split=1.-smoothstep(.025,.11,bark);
     totalEmissiveRadiance+=vec3(.28,.019,.001)*split*split;
   `
    )
  }
  mesh(mergeGeometries(logs), char)
  for (const [kind, count, order] of [
    ['SMOKE', 25, 1],
    ['SPARK', 25, 3],
  ]) {
    const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
    const seeds = []
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4,
        d = 0.217 * Math.sqrt(i / count)
      seeds.push(
        (i + r()) / count,
        kind === 'SPARK' ? 0.48 + r() * 0.45 : 0.25 + r() * 0.055,
        d * Math.cos(angle),
        d * Math.sin(angle)
      )
    }
    geo.setAttribute(
      'seed',
      new T.InstancedBufferAttribute(new Float32Array(seeds), 4)
    )
    geo.instanceCount = count
    geo.boundingSphere = new T.Sphere(new T.Vector3(0.5, 1.5, 0), 2.5)
    const material = new T.ShaderMaterial({
      defines: { [kind]: 1 },
      uniforms: { flow: { value: flow }, time },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: kind === 'SPARK' ? T.AdditiveBlending : T.NormalBlending,
    })
    const layer = new T.Mesh(geo, material)
    layer.renderOrder = order
    group.add(layer)
  }
  group.add(flames(r, time))
  const light = new T.PointLight(0xff7926, 1.4, 2.7)
  group.add(light)
  return (t) => {
    time.value = t
    light.position.set(
      0.03 * Math.sin(7 * t),
      0.59 + 0.04 * Math.cos(8 * t),
      0.034 * Math.cos(13 * t)
    )
    light.intensity =
      1.42 +
      0.21 * Math.sin(13 * t) +
      0.18 * Math.cos(21.3 * t) +
      0.24 * Math.sin(7.84 * t)
  }
}
