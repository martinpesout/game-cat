import * as T from 'three'
import { random } from './world.js'

// Shared weather front. The sky clears only after the rain has stopped.
// A slower variation leaves some dry intervals partly cloudy.
const front = (t) => Math.sin(t * 0.12 - 2)
export const rainAt = (t) => T.MathUtils.smoothstep(front(t), 0, 1)
export function clearingAt(t) {
  const opening = -front(t) * (0.76 - 0.24 * Math.cos(t * 0.058))
  return T.MathUtils.smoothstep(opening, 0.18, 0.79)
}

// Bake periodic value noise once. Mipmaps soften the compressed bands near the horizon.
export function cloudMap() {
  const size = 256,
    r = random(413)
  const field = new Float32Array(size * size)
  const smooth = (t) => t * t * (3 - 2 * t)
  for (let n = 4, weight = 0.48; n <= 256; n *= 2, weight *= 0.63) {
    const grid = Float32Array.from({ length: n * n }, () => r() - 0.5)
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size,
        row = Math.floor(v),
        f = smooth(v - row)
      const a = row * n,
        b = ((row + 1) % n) * n
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          i = Math.floor(u),
          j = (i + 1) % n,
          g = smooth(u - i)
        const top = grid[a + i] * (1 - g) + grid[a + j] * g
        const bottom = grid[b + i] * (1 - g) + grid[b + j] * g
        field[y * size + x] += weight * (top * (1 - f) + bottom * f)
      }
    }
  }
  const bytes = Uint8Array.from(field, (v) =>
    Math.max(0, Math.min(255, 128 + 240 * v))
  )
  const map = new T.DataTexture(bytes, size, size, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

export const autumnSky = `
varying vec3 p;
uniform vec3 sun;
uniform sampler2D clouds;
uniform float time, rain, clearing;
void main(){
  vec3 d=normalize(p);
  float a=max(dot(d,sun),0.);
  float high=smoothstep(.03,.78,d.y);
  vec2 uv=d.xz*vec2(.107,.163)/max(.12,d.y+.13)+vec2(.0016,.00045)*time;
  float mass=texture2D(clouds,uv).r;
  float wisps=texture2D(clouds,uv*2.83-vec2(.0009*time,0.)).r;
  float density=mass*.74+wisps*.26+.045+.135*rain;
  // Thin edges break up before the denser cloud cores disappear.
  float cover=smoothstep(.36,.65,density-.34*clearing)*smoothstep(.015,.205,d.y)*(1.-clearing);
  high=mix(high,smoothstep(.02,.64,d.y),clearing);
  vec3 air=mix(vec3(1.7,1.32,.81),vec3(.39,.62,.94),high);
  air=mix(air,vec3(.29,.57,1.02),.42*high*clearing);
  vec3 grey=mix(vec3(.99,.94,.87),vec3(.25,.285,.34),smoothstep(.46,.79,density));
  float glow=pow(a,24.);
  vec3 rim=vec3(1.,.62,.29)*(1.-smoothstep(.43,.69,density))*(.36+1.6*glow);
  vec3 sky=mix(air,grey+rim,cover*.92);
  sky+=vec3(1.,.69,.24)*(3.*glow+18.*pow(a,1700.))*(1.-cover*.94);
  gl_FragColor=vec4(sky,1.);
}`
