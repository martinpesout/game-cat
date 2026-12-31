import * as T from 'three'
import { autumnSky, cloudMap, rainAt, clearingAt } from './weather.js'
const vertexShader = `
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const fragmentShader = `
varying vec2 v;
uniform sampler2D frame,depthMap,history,dustNoise;
uniform vec3 millAir,eye;
vec3 flourMist(vec3 c,vec3 ray,float z){
 // Sample only the air between the kitten and the first opaque surface.
 float stride=min(z,10.)/18.;
 float ds=stride*length(ray);
 float age=millAir.x;
 float depth=0., shafts=0.;
 float jitter=.5+.4*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
 for(int i=0;i<18;i++){
   vec3 p=eye+ray*(float(i)+jitter)*stride;
   // Two scales of suspended flour rising through a slight cross-draught.
   vec3 q=p-vec3(.039,.086,.016)*age;
   float n=textureLod(dustNoise,(q.xy+.37*q.z)*.26,0.).r;
   float curl=textureLod(dustNoise,(q.zy-.31*q.x)*.58+vec2(n*.18,-.035*age),0.).r;
   float billow=smoothstep(.22,.81,n*.62+curl*.38);
   vec2 offset=p.xz-vec2(.53,.48)-vec2(.39,.17)*(p.y-.45)-.32*(n-.5);
   float lift=millAir.z*(1.-smoothstep(.2,2.4,p.y));
   float plume=lift/(1.+dot(offset,offset)*3.8);
   float density=(.018+.046*billow+plume*(.05+.24*billow))*ds;
   depth+=density;
   // Project both windows and their wooden crossbars into the dust.
   float span=p.z+2.83;
   vec2 pane=p.xy+vec2(-.502,.482)*span;
   pane=abs(pane-vec2(pane.x<0.?-1.9:1.86,pane.x<0.?2.48:2.55));
   float blur=.06+.036*max(span,0.);
   vec2 beam=(1.-smoothstep(vec2(.51-blur),vec2(.54+blur),pane))*
     smoothstep(vec2(.008),vec2(.04+blur),pane);
   shafts+=density*beam.x*beam.y*(1.-smoothstep(.4,5.4,span));
 }
 vec3 haze=vec3(.67,.54,.39)*(.65+.35*millAir.y);
 return mix(c,haze,1.-exp(-depth))+vec3(1.,.79,.49)*shafts*millAir.y*2.7;
}
uniform float retention,exposure;
uniform vec2 pixel;
uniform mat3 orientation;
uniform vec2 spread;
uniform vec3 sun;
float distanceAt(vec2 uv){
 float d=texture2D(depthMap,uv).r;
 return .035/(1.-d*(1.-.035/80.));}
void main(){
 vec2 q=v*2.-1.,uv=.5+.5*q*(.974+.013*dot(q,q));
 vec3 ray=orientation*vec3((uv*2.-1.)*spread,-1.);
 float z=distanceAt(uv);
 vec3 c=texture2D(frame,uv).rgb;
 float ao=0.;
 vec3 bloom=vec3(0.);
 for(int i=0;i<12;i++){
 float a=float(i)*2.39996;
 vec2 dir=vec2(cos(a),sin(a));
 float dif=z-distanceAt(uv+dir*pixel*clamp(34./z,2.,18.)*(.25+.06*float(i)));
 ao+=smoothstep(.007,.08,dif)*(1.-smoothstep(.12,.48,dif));
 bloom+=max(texture2D(frame,uv+dir*pixel*(2.+float(i)*1.6)).rgb-1.,0.);
 }
 c=c*(1.-ao*.032*(1.-smoothstep(36.,50.,z)))+bloom*.023;
 if(millAir.y>0.){
   c=flourMist(c,ray,z);
 }else{
 float mu=max(0.,dot(normalize(ray),sun));
 float travel=min(z,42.),stepSize=travel/14.;
 float fog=0.;
 vec3 light=transpose(orientation)*sun;
 for(int i=0;i<14;i++){
 float t=stepSize*(float(i)+.5);
 vec3 p=vec3((uv*2.-1.)*spread,-1.)*t+light*3.;
 vec2 st=.5-.5*p.xy/(p.z*spread);
 float lit=step(-p.z,distanceAt(clamp(st,0.,1.)));
 fog+=stepSize*.012*exp(-max(0.,ray.y*t)*.26)*(.32+.68*lit);
 }
 c=mix(c,vec3(1.,.79,.54)*(1.+1.75*pow(mu,18.)),1.-exp(-fog));
 c+=vec3(1.,.58,.22)*pow(mu,48.)*.14;
 }
 c*=exposure*(1.-.13*dot(q,q));
 // One non-finite HDR sample must not persist in the ping-pong buffers.
 // Even mix(fresh, NaN, 0.) can produce NaN, so bypass history on cuts.
 if(any(isnan(c)) || any(isinf(c))){
   c=texture2D(frame,uv+pixel).rgb;
   if(any(isnan(c)) || any(isinf(c))) c=vec3(.18);
 }
 if(retention>0.){
   vec3 previous=texture2D(history,v).rgb;
   if(!any(isnan(previous)) && !any(isinf(previous))){
     float change=length(previous-c)/(.14+length(c));
     c=mix(c,previous,retention*(1.-smoothstep(.06,.38,change)));
   }
 }
 c=clamp(c,0.,65504.);
 gl_FragColor=vec4(c,1.);
}`
export function renderer() {
  const gpu = new T.WebGLRenderer({ powerPreference: 'high-performance' })
  document.body.prepend(gpu.domElement)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(67, 1, 0.035, 80)
  camera.layers.enable(2) // First-person indicators stay out of planar reflections.
  const sun = new T.DirectionalLight(0xffd49a, 4.4)
  sun.position.set(12, 9.5, -25)
  sun.position.multiplyScalar(1.3)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -73,
    right: 17,
    top: 11,
    bottom: -16,
    near: 0.1,
    far: 72,
  })
  sun.shadow.mapSize.set(2560, 2048)
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.00015
  sun.shadow.radius = 3
  gpu.shadowMap.enabled = true
  gpu.shadowMap.type = T.PCFShadowMap
  scene.add(sun, new T.HemisphereLight(0xffeee0, 0xcc9066, 1.04))
  const direction = sun.position.clone().normalize()
  scene.background = new T.Color(0xffe6bc)
  const sky = new T.Mesh(
    new T.SphereGeometry(58, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: {
        sun: { value: direction },
        clouds: { value: cloudMap() },
        time: { value: 0 },
        rain: { value: 0 },
        clearing: { value: 0 },
      },
      vertexShader:
        'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: autumnSky,
    })
  )
  sky.renderOrder = 100 // Let opaque scenery reject hidden sky fragments.
  scene.add(sky)
  const target = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  let base = target(),
    front = target(),
    back = target()
  base.depthTexture = new T.DepthTexture(1, 1)
  const u = {
    frame: { value: base.texture },
    depthMap: { value: base.depthTexture },
    history: { value: null },
    pixel: { value: new T.Vector2() },
    spread: { value: new T.Vector2() },
    orientation: { value: new T.Matrix3() },
    sun: { value: direction },
    dustNoise: sky.material.uniforms.clouds,
    eye: { value: new T.Vector3() },
    millAir: { value: new T.Vector3() },
    retention: { value: 0 },
    exposure: { value: 0.91 },
  }
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const post = new T.ShaderMaterial({
    uniforms: u,
    vertexShader,
    fragmentShader,
  })
  const display = new T.ShaderMaterial({
    uniforms: { source: { value: null } },
    vertexShader,
    fragmentShader: `
 uniform sampler2D source;varying vec2 v;
 void main(){vec3 x=texture2D(source,v).rgb;
 x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);
 gl_FragColor=vec4(pow(clamp(x,0.,1.),vec3(.45,.46,.48)),1.);}`,
  })
  let resetHistory = true
  function resize() {
    resetHistory = true
    let scale = Math.min(
      devicePixelRatio,
      Math.sqrt(1580000 / (innerWidth * innerHeight))
    )
    let w = Math.floor(innerWidth * scale),
      h = Math.floor(innerHeight * scale)
    gpu.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    for (let t of [base, front, back]) t.setSize(w, h)
    u.pixel.value.set(1 / w, 1 / h)
    u.spread.value
      .set(camera.aspect, 1)
      .multiplyScalar(Math.tan((camera.fov * Math.PI) / 360))
  }
  resize()
  addEventListener('resize', resize)
  let present, hdrTarget, hdrPass
  if (new URLSearchParams(location.search).has('hdr')) {
    import('./hdr.js')
      .then((m) => m.extendedOutput(gpu))
      .then((output) => {
        if (!output) return
        hdrTarget = target()
        hdrPass = new T.ShaderMaterial({
          uniforms: display.uniforms,
          vertexShader,
          fragmentShader: `
 uniform sampler2D source;varying vec2 v;
 void main(){vec3 x=texture2D(source,vec2(v.x,1.-v.y)).rgb;
 gl_FragColor=vec4(3.*x/(3.+x),1.);}`,
        })
        present = output
      })
      .catch(console.warn)
  }
  let tick = 0,
    desired = 0.91,
    prior = new T.Matrix4(),
    reading = false
  const meter = new T.WebGLRenderTarget(1, 1)
  const average = new T.ShaderMaterial({
    vertexShader,
    uniforms: { source: { value: base.texture } },
    fragmentShader: `
 uniform sampler2D source;
 void main(){vec3 a=vec3(0.);for(int i=0;i<8;i++)for(int j=0;j<8;j++)a+=min(texture2D(source,(vec2(i,j)+.5)/8.).rgb,vec3(2.));gl_FragColor=vec4(a/128.,1.);}`,
  })
  function draw(material, out) {
    quad.material = material
    gpu.setRenderTarget(out)
    gpu.render(quad, ortho)
  }
  return {
    invalidateHistory() {
      resetHistory = true
    },
    scene,
    camera,
    canvas: gpu.domElement,
    render(mouseRunning = false, time = 0, active = scene) {
      const weather = sky.material.uniforms
      weather.time.value = time
      weather.rain.value = rainAt(time)
      weather.clearing.value = clearingAt(time)
      sun.intensity =
        4.4 - 1.65 * weather.rain.value + 0.75 * weather.clearing.value
      sky.position.copy(camera.position)
      // A saved game may start indoors. Each scene needs its own first shadow pass.
      const first = !active.userData.lit
      active.userData.prepareView?.(camera, first)
      gpu.setRenderTarget(base)
      if (first) {
        gpu.shadowMap.needsUpdate = true
        active.userData.lit = true
      }
      gpu.render(active, camera)
      gpu.shadowMap.autoUpdate = false
      if (tick++ % 18 === 0 && !reading) {
        draw(average, meter)
        reading = true
        gpu
          .readRenderTargetPixelsAsync(meter, 0, 0, 1, 1, new Uint8Array(4))
          .then((p) => {
            desired = T.MathUtils.clamp(64 / (p[1] + 27), 0.8, 1.54)
            reading = false
          })
      }
      u.exposure.value += (desired - u.exposure.value) * 0.04
      u.orientation.value.setFromMatrix4(camera.matrixWorld)
      const air = active.userData.millAir
      if (air) {
        u.eye.value.setFromMatrixPosition(camera.matrixWorld)
        u.millAir.value.copy(air)
      } else u.millAir.value.set(0,0,0)
      u.retention.value =
        resetHistory || mouseRunning
          ? 0
          : prior.equals(camera.matrixWorld)
          ? 0.68
          : 0.08
      resetHistory = mouseRunning
      prior.copy(camera.matrixWorld)
      u.history.value = back.texture
      draw(post, front)
      display.uniforms.source.value = front.texture
      draw(display, null)
      if (present) {
        hdrTarget.setSize(front.width, front.height)
        draw(hdrPass, hdrTarget)
        present(hdrTarget)
        gpu.setRenderTarget(null)
      }
      ;[front, back] = [back, front]
    },
  }
}
