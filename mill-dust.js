import * as T from 'three'
import { random } from './world.js'

// Thin parallel slices follow the sunlight through the window panes. Their
// opacity falls off across the muntins and along the beam inside the room.
export function millDust(scene) {
  const rand = random(526)
  const time = { value: 0 },
    sun = { value: 1 }
  const positions = [],
    coords = [],
    faces = []
  for (const [x, y, z, dx, dy, dz] of [
    [-1.9, 2.48, -2.83, 2.55, -2.45, 5.08],
    [1.86, 2.55, -2.83, 2.55, -2.45, 5.08],
  ]) {
    for (let i = 0; i < 48; i++) {
      const d = (i + 0.5) / 48
      const start = positions.length / 3
      for (const depth of [-0.5, 0.5])
        for (const u of [-0.5, 0.5]) {
          positions.push(
            x + dx * d + u * (1.07 + d * 0.25),
            y + dy * d + depth * (1.1 + d * 0.3),
            z + dz * d
          )
          coords.push(u, depth, d)
        }
      faces.push(start, start + 1, start + 2, start + 2, start + 1, start + 3)
    }
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geom.setAttribute('pane', new T.Float32BufferAttribute(coords, 3))
  geom.setIndex(faces)
  const shafts = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      uniforms: { time, sun },
      vertexShader: `
      attribute vec3 pane;
      varying vec3 p;
      void main(){
        p=pane;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 p;
      uniform float time, sun;
      void main(){
        vec2 edge=abs(p.xy);
        float blur=.04+.19*p.z;
        vec2 panes=(1.-smoothstep(vec2(.5-blur),vec2(.5),edge))*
          smoothstep(vec2(.005),vec2(.035+blur*.25),edge);
        float density=.83+.11*sin(13.*p.z+time*.6)+.06*cos(p.x*24.-time*.33);
        float a=panes.x*panes.y*density*(1.-smoothstep(.06,1.,p.z));
        gl_FragColor=vec4(1.,.79,.49,a*.019*sun);
      }`,
    })
  )
  scene.add(shafts)

  // Recycle small clouds at paw contact and at the mouth of the flour chute.
  const count = 240,
    cloud = new T.BufferGeometry()
  const origin = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const birth = new T.BufferAttribute(new Float32Array(count).fill(-10), 1)
  cloud.setAttribute('position', origin)
  cloud.setAttribute('birth', birth)
  cloud.setAttribute(
    'seed',
    new T.Float32BufferAttribute(Array.from({ length: count * 3 }, rand), 3)
  )
  const powder = new T.Points(
    cloud,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, sun },
      vertexShader: `
      attribute float birth;
      attribute vec3 seed;
      uniform float time;
      varying float opacity;
      void main(){
        float age=clamp((time-birth)/(1.1+seed.x*1.6),0.,1.);
        vec3 p=position;
        p.xz+=(seed.xz-.5)*(.15+age*.84);
        p.x+=.09*sin(6.*age+seed.y*5.)*age;
        p.y+=(.09+.39*seed.y)*sin(age*2.35);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((16.+age*64.)/max(.18,-mv.z),1.,156.);
        opacity=.14*(1.-age)*smoothstep(.06,.32,-mv.z);
      }`,
      fragmentShader: `
      varying float opacity;
      uniform float sun;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float falloff=max(0.,1.-4.*dot(q,q));
        gl_FragColor=vec4(vec3(1.,.91,.73)*(.64+.36*sun),opacity*falloff*falloff);
      }`,
    })
  )
  powder.frustumCulled = false
  scene.add(powder)
  let next = 0,
    last = -1
  function puff(x, y, z, n) {
    for (let j = 0; j < n; j++) {
      origin.setXYZ(next, x, y + 0.015, z)
      birth.setX(next, time.value)
      next = (next + 1) % count
    }
    origin.needsUpdate = birth.needsUpdate = true
  }
  return {
    puff,
    reset() {
      birth.array.fill(-10)
      birth.needsUpdate = true
      last = -1
    },
    update(t, intensity, milling) {
      time.value = t
      sun.value = intensity / 3.45
      if (milling && t - last > 0.056) {
        puff(0.56, 0.08, 0.51, 4)
        last = t
      }
    },
  }
}
