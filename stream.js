import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { random } from './world.js'
import { river, terrain } from './country.js'

// One reflection plane spans the bends. The two current layers drift at
// different speeds, with much shorter waves and aeration below the wheel.
const shader = {
  uniforms: {
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    color: { value: null },
    phase: { value: 0 },
    bed: { value: null },
  },
  vertexShader: `
 uniform mat4 textureMatrix;
 varying vec3 point;
 varying vec4 projected;
 varying float shore;
 void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  projected=textureMatrix*vec4(position,1.);
  shore=abs(uv.x*2.-1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`,
  fragmentShader: `
 uniform sampler2D tDiffuse,bed;
 uniform float phase;
 varying vec3 point;
 varying vec4 projected;
 varying float shore;
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 void main(){
  vec2 p=point.xz;
  float wake=1.-smoothstep(.15,1.52,length((p-vec2(18.86,6.65))*vec2(2.,.83)));
  float current=phase*.62;
  vec2 drift=p-vec2(0.,current);
  drift.x+=.084*sin(p.y*2.+phase)+.055*noise(drift*4.);
  vec2 ripple=vec2(noise(drift*vec2(6.,12.)),noise(drift*vec2(4.,8.)+22.));
  ripple+=.46*vec2(noise((p-vec2(.03,.41)*phase)*21.),noise(drift*27.));
  ripple-=.73;
  ripple*=.19+.44*wake;
  vec3 n=normalize(vec3(ripple.x,1.,ripple.y));
  vec3 viewDir=normalize(cameraPosition-point);
  float fresnel=.026+.91*pow(1.-clamp(dot(n,viewDir),0.,1.),4.5);
  vec2 st=projected.xy/projected.w+ripple*.104;
  vec3 reflection=texture2D(tDiffuse,clamp(st,.002,.998)).rgb;
  vec3 silt=texture2D(bed,p*.67+ripple*.36).rgb;
  vec3 water=mix(vec3(.019,.065,.061),silt*vec3(.38,.47,.35),.24+.66*smoothstep(.35,1.,shore));
  vec3 c=mix(water,reflection,fresnel);
  c+=vec3(3.,2.3,1.6)*pow(max(dot(reflect(-viewDir,n),normalize(vec3(.48,.38,-1.))),0.),186.);
  float bubbles=noise(drift*47.)*.51+noise(drift*11.)*.49;
  c=mix(c,vec3(.77,.8,.69),wake*smoothstep(.46,.79,bubbles));
  gl_FragColor=vec4(c,1.);
 }`,
}
export function stream(scene, add, mats, shapes, textures) {
  const water = new T.PlaneGeometry(2.48, 72, 8, 480)
  const wp = water.attributes.position
  for (let i = 0; i < wp.count; i++) wp.setX(i, wp.getX(i) + river(-wp.getY(i)))
  const surface = new Reflector(water, {
    textureWidth: 576,
    textureHeight: 320,
    clipBias: 0.001,
    multisample: 0,
    shader,
  })
  surface.rotation.x = -Math.PI / 2
  surface.position.y = -0.24
  surface.material.uniforms.bed.value = textures[1]
  scene.add(surface)
  const channel = surface.material
  // The race samples the reflection captured by the main stream.
  const chute = new T.Mesh(new T.PlaneGeometry(0.91, 3.91), channel)
  chute.rotation.x = -Math.PI / 2 + 0.025

  // Match the water plane's local coordinates for the projected reflection.
  chute.geometry.translate(18.74, -3.35, 0)
  chute.position.set(0, -0.074, 0)
  scene.add(chute)
  const reflect = surface.onBeforeRender
  surface.onBeforeRender = function (...args) {
    chute.visible = false
    try {
      reflect.apply(this, args)
    } finally {
      chute.visible = true
    }
  }
  const r = random(817)
  const rock = new T.MeshStandardMaterial({
    roughness: 0.83,
    vertexColors: true,
    bumpMap: textures[12],
    bumpScale: 0.009,
  })
  rock.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 bank;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   bank=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>`
      )
    s.fragmentShader =
      'varying vec3 bank;\n' +
      s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
   #include <roughnessmap_fragment>
   float grain=texture2D(bumpMap,bank.xz*1.6+bank.y*.8).r;
   float wet=1.-smoothstep(-.228,-.127,bank.y+.034*grain);
   diffuseColor.rgb*=mix(.72,1.26,grain)*(1.-wet*.59);
   roughnessFactor=mix(.89,.18,wet);`
      )
  }
  for (let k = 0; k < 6; k++) {
    const g = new T.IcosahedronGeometry(1, 2),
      v = g.attributes.position
    const colors = [],
      tone = new T.Color(
        [0x777878, 0x646963, 0x878988, 0x565e65, 0x88847e, 0x70747e][k]
      )
    const cuts = Array.from({ length: 7 }, () => [
      new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
      0.53 + r() * 0.36,
    ])
    for (let i = 0; i < v.count; i++) {
      const a = new T.Vector3().fromBufferAttribute(v, i)
      for (const [n, h] of cuts)
        a.addScaledVector(n, -Math.max(0, a.dot(n) - h))
      const layer = a.y + 0.18 * a.x - 0.24 * a.z
      a.y = Math.min(a.y, 0.42 + 0.14 * a.z + 0.1 * k * 0.35)
      a.multiplyScalar(1 + 0.09 * Math.sin(7 * a.x + k) * Math.cos(5 * a.z))
      v.setXYZ(i, a.x, a.y, a.z)
      const tint = tone
        .clone()
        .multiplyScalar(
          0.89 + 0.14 * Math.sin(17 * layer + k) + 0.08 * Math.sin(38 * layer)
        )
      if (layer > 0.4 && k % 2) tint.lerp(new T.Color(0x51612c), 0.46)
      colors.push(...tint.toArray())
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    shapes['rock' + k] = g
    mats['rock' + k] = rock
  }
  for (let i = 0; i < 218; i++) {
    const z = r() * 32 - 16,
      side = i % 2 ? 1 : -1
    const distance = 1.04 + r() * 0.34
    for (let j = 0; j < 7; j++) {
      const b = z + (r() - 0.5) * 0.8,
        x = river(b) + side * (distance + (r() - 0.5) * 0.39)
      const size = j === 0 ? 0.104 + r() ** 2 * 0.27 : 0.016 + r() ** 2 * 0.09
      const h = size * (0.35 + 0.65 * r())
      if (
        Math.abs(b + 2) < 1.17 ||
        (Math.abs(x - 18.74) < 0.59 + size && b > 0.82 && b < 7.6)
      )
        continue
      add(
        'rock' + Math.floor(r() * 6),
        x,
        terrain(x, b) - 0.062 * h,
        b,
        size,
        h,
        size * (0.58 + r() * 0.99),
        r() * 6,
        r() * 0.58 - 0.29,
        r() * 0.6 - 0.3,
        0.64 + r() * 0.6
      )
    }
  }
  // Keep the bends separate so a low bank can screen each reach.
  surface.updateMatrix()
  chute.updateMatrix()
  chute.geometry.computeBoundingBox()
  const bounds = [chute.geometry.boundingBox.clone().applyMatrix4(chute.matrix)]
  const stride = water.parameters.widthSegments + 1
  const vertex = new T.Vector3()
  for (let row = 0; row < water.parameters.heightSegments; row += 20) {
    const box = new T.Box3()
    const end = Math.min(wp.count, (row + 21) * stride)
    for (let i = row * stride; i < end; i++)
      box.expandByPoint(vertex.fromBufferAttribute(wp, i))
    bounds.push(box.applyMatrix4(surface.matrix))
  }
  function update(t, p) {
    surface.visible = chute.visible = p.x > 7.5
    surface.material.uniforms.phase.value = t
  }
  return { surface, chute, bounds, update }
}
