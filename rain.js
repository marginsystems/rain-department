import { REMIX } from "./remix.config.js";
import * as T from "three";
import assets from "./assets.js";

export function rain(scene, time, flash, viewport, field) {
  const hits = new Uint16Array(assets["rain.bin"].buffer);
  // Each trajectory ends on its receiver. The next group of particles launches
  // from that same position and phase, including the streams at the desk edge.
  function receiver(x, z) {
    const i = Math.min(511, Math.floor((x / 2.36 + 0.5) * 512));
    const j = Math.min(383, Math.floor(((z + 0.38) / 1.69) * 384));
    return hits[j * 512 + i] * 0.001 + 0.003;
  }
  const drops = [],
    params = [];
  function add(x, y, z, r, phase, type) {
    drops.push(x, y, z);
    params.push(r, phase, type);
  }
  for (let i = 0; i < REMIX.storm.drops; i++) {
    const x = (Math.random() - 0.5) * 2.36,
      z = Math.random() * 1.69 - 0.38;
    const y = receiver(x, z);
    const r = Math.random(),
      phase = Math.random();
    add(x, y, z, r, phase, 0);
    for (let k = 0; k < 4; k++) add(x, y, z, r, phase, k + 2.0);
  }
  const cuts = [];
  for (let i = 0; i < REMIX.storm.streams; i++) {
    const x = Math.random() * 2.248 - 1.124;
    const width = 0.001 + Math.random() ** 2 * 0.006;
    const length = 0.021 + 0.41 * Math.random() ** 3;
    cuts.push({ x, width, length });
    for (let j = 0; j < 13; j++) {
      const r = Math.random(),
        phase = Math.random();
      const u = x + (Math.random() - 0.5) * width * 1.4;
      add(u, 0.004, 0.423, r, phase, 1);
      add(u, 0.004, 0.423, r, phase, 6);
      add(u, 0.004, 0.423, r, phase, 7);
    }
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 1, 3, 2]);
  g.setAttribute(
    "landing",
    new T.InstancedBufferAttribute(new Float32Array(drops), 3),
  );
  delete assets["rain.bin"];
  g.setAttribute(
    "seed",
    new T.InstancedBufferAttribute(new Float32Array(params), 3),
  );
  const streaks = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { time, flash, viewport, field: { value: field } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `
 attribute vec3 landing,seed;
 uniform float time,flash;
 uniform vec2 viewport;uniform highp sampler3D field;
 varying float brightness;varying vec2 across;
 void main(){
 float h=seed.x;
 bool stream=seed.z==1.||seed.z>5.;
 float freq=stream?1.9+.55*h:1.43+.62*h;
 float t=fract(time*freq+seed.y);
 vec3 p=landing;
 vec3 tail;
 float width=.37+.56*h;
 float energy=.036+.49*h*h*h;
 if(seed.z<1.5){
   float height=(stream?.765:3.61)-p.y;
   float lift=height*(1.-t)*(1.+t*(stream?.79:.15));
   float len=min(height-lift,.036+.125*fract(seed.y*32.));
   float wind=stream?0.:.059+.026*sin(time*1.7+seed.y*4.);
   p+=vec3(wind*lift,lift,0.);
   tail=p+vec3(wind,1.,.012)*len;
   // Attenuate the streak where it enters the body of the cloud.
   if(p.y>2.12){
    vec3 windOffset=vec3(.12*sin(time*.19+p.z),.037*sin(time*.43+p.x*2.),.09*cos(time*.28+p.x));
    vec3 uvw=(p-vec3(0,2.96,-.3)+windOffset)/vec3(6,1.68,6)+.5;
    energy*=1.-smoothstep(.14,.85,texture(field,uvw).r);
   }
   energy*=stream?.52:(1.-smoothstep(2.56,3.36,p.y))*(1.-.73*smoothstep(.4,1.25,abs(p.x)));
 }else{
   float a=t*5.3;
   if(a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   float angle=seed.z*2.4+seed.y*617.;
   vec3 direction=vec3(sin(angle),0.,cos(angle));
   p+=direction*(.029+.053*h)*a;
   p.y+=a*(1.-a)*(.03+.16*h);
   tail=p+direction*.001+vec3(0.,.007*(1.-a*2.),0.);
   width*=2.25;
   energy*=6.3*(1.-smoothstep(.1,1.,a));
 }
 vec4 start=projectionMatrix*viewMatrix*vec4(p,1.);
 vec4 end=projectionMatrix*viewMatrix*vec4(tail,1.);
 vec2 axis=(end.xy/end.w-start.xy/start.w)*viewport;
 vec2 perp=vec2(axis.y,-axis.x)/max(.0001,length(axis));
 gl_Position=mix(start,end,position.y);
 float size=width*viewport.y*.0014/clamp(start.w,.46,5.);
 gl_Position.xy+=position.x*perp*max(1.65,size*1.8)*gl_Position.w/viewport;
 across=position.xy;
 brightness=energy*(1.+flash*3.)*smoothstep(.16,.84,start.w)*min(1.,size);
 }`,
      fragmentShader: `
 varying float brightness;varying vec2 across;
 void main(){
 float shape=(1.-smoothstep(0.,1.,abs(across.x)))*smoothstep(0.,.2,across.y)*(1.-smoothstep(.24,1.,across.y));
 gl_FragColor=vec4(vec3(.74,.85,1.)*brightness*shape,1.);
 }`,
    }),
  );
  streaks.frustumCulled = false;
  streaks.renderOrder = 3;
  streaks.matrixAutoUpdate = false;
  streaks.updateMatrix();
  scene.add(streaks);
  runoff(scene, time, flash, cuts);
}

function runoff(scene, time, flash, cuts) {
  const pos = [],
    indices = [];
  const n = 1800;
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * 2.26;
    let drop = 0.003;
    for (const c of cuts) {
      const r = Math.abs(x - c.x);
      drop +=
        0.018 * Math.exp(-r * 70) + c.length * Math.exp(-((r / c.width) ** 2));
    }
    pos.push(x, 0, 0, x, drop, 0);
    const j = i * 2;
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  const sheet = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { time, flash },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
 uniform float time;varying vec2 point;
 void main(){
 float x=position.x,d=position.y;
 d*=.95+.13*sin(27.*x+time*7.);
 point=vec2(x,d);
 vec3 p=vec3(x+.009*d*sin(time*9.+x*71.),.762-d,.421+d*.016);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 uniform float time,flash;varying vec2 point;
 void main(){
 float x=point.x,y=point.y;
 float glint=.5+.5*sin(493.*x+sin(127.*x+time*8.)*4.+sin(177.*y-time*24.));
 float flow=.5+.5*cos(y*121.-time*16.+x*63.);
 float light=pow(glint,6.)*(.19+flow*.9)+.13*exp(-y*138.);
 gl_FragColor=vec4(vec3(.62,.78,1.)*(.02+light)*(1.+flash),(.3+.55*glint)*exp(-y*3.));
 }`,
    }),
  );
  sheet.frustumCulled = false;
  sheet.renderOrder = 2;
  sheet.matrixAutoUpdate = false;
  sheet.updateMatrix();
  scene.add(sheet);
}
