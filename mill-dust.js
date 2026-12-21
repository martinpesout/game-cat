import * as T from 'three'
import { random } from './world.js'

// The renderer integrates the suspended flour along the view ray.
// Local puffs add short-lived detail at the chute and at paw contact.
export function millDust(scene) {
  const rand = random(526)
  const time = { value: 0 },
    sun = { value: 1 }
  const air = new T.Vector3(0, 1, 0)
  scene.userData.millAir = air
  // Recycle small clouds at paw contact and at the mouth of the flour chute.
  const count = 384,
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
        if(age>=1.){
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          opacity=0.;
          return;
        }
        p.xz+=(seed.xz-.5)*(.11+age*.98);
        p.x+=.09*sin(6.*age+seed.y*5.)*age;
        p.y+=(.18+.64*seed.y)*age*(2.-age);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((20.+age*82.)/max(.18,-mv.z),1.,156.);
        opacity=.085*(1.-age)*smoothstep(.06,.32,-mv.z);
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
      air.set(0, 1, 0)
      time.value = 0
      next = 0
      birth.array.fill(-10)
      birth.needsUpdate = true
      last = -1
    },
    update(t, intensity, milling) {
      air.z = T.MathUtils.damp(air.z, milling ? 1 : 0, 0.66, t - air.x)
      air.x = t
      air.y = intensity / 3.45
      time.value = t
      sun.value = air.y
      if (milling && t - last > 0.056) {
        puff(0.56, 0.08, 0.51, 4)
        last = t
      }
    },
  }
}
