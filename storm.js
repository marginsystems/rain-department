import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
const noise = `
float hash(vec2 p){
vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float n(vec2 p){
vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`;
import volume from "./anvil.bin?url&inline";
import { unpack } from "./lighting.js";
import { rain } from "./rain.js";

export function storm(scene, time, flash, floor, viewport) {
  const field = new T.Data3DTexture(unpack(volume), 288, 96, 288);
  field.format = T.RGFormat;
  field.minFilter = field.magFilter = T.LinearFilter;
  field.needsUpdate = true;
  const data = new Uint8Array(64 ** 3);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 256;
  const fine = new T.Data3DTexture(data, 64, 64, 64);
  fine.format = T.RedFormat;
  fine.minFilter = fine.magFilter = T.LinearFilter;
  fine.wrapS = fine.wrapT = fine.wrapR = T.RepeatWrapping;
  fine.needsUpdate = true;
  const origin = { value: new T.Vector3(0, 2.89, 0) };
  const sky = new T.Mesh(
    new T.BoxGeometry(6, 1.68, 6),
    new T.ShaderMaterial({
      uniforms: {
        time,
        flash,
        field: { value: field },
        fine: { value: fine },
        origin,
      },
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      vertexShader: `varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `
 uniform highp sampler3D field,fine;
 uniform float time,flash;
 uniform vec3 origin;
 varying vec3 world;
 ${noise}
 void main(){
 vec3 dir=normalize(world-cameraPosition);
 vec3 lo=(vec3(-3.,2.12,-3.3)-cameraPosition)/dir;
 vec3 hi=(vec3(3.,3.8,2.7)-cameraPosition)/dir;
 vec3 entry=min(lo,hi);
 float start=max(0.,max(entry.x,max(entry.y,entry.z)));
 float stride=(length(world-cameraPosition)-start)/36.;
 vec3 p=cameraPosition+dir*(start+stride*(.25+.5*hash(gl_FragCoord.xy)));
 float light=0.,trans=1.;
 for(int i=0;i<36;i++){
   vec3 wind=vec3(.12*sin(time*.19+p.z),.037*sin(time*.43+p.x*2.),.09*cos(time*.28+p.x));
   vec3 coord=(p-vec3(0,2.96,-.3)+wind)/vec3(6,1.68,6)+.5;
   vec2 mass=texture(field,coord).rg;
   if(mass.r>.012){
    vec3 u=p*.19+vec3(.006,-.002,.003)*time;
    float detail=texture(fine,u).r*.52+texture(fine,u*2.21).r*.28+texture(fine,u*5.71).r*.14+texture(fine,u*12.74).r*.06;
    float den=smoothstep(.1,.58,mass.r+(detail-.54)*.91);
    float alpha=1.-exp(-den*stride*9.);
    float veil=exp(-2.45*length(p-vec3(-.14,2.98,-.36)))+.87*exp(-2.72*length(p-vec3(.83,3.03,.44)));
    float silver=pow(mass.g,1.2)*(.22+detail*1.48)*(1.68-.93*den);
    float radiance=.0026+1.5*silver*silver+veil*.041+.017*detail*detail+flash*exp(-2.52*length(p-origin))*(.36+3.1*silver);
    light+=trans*alpha*radiance;
    trans*=1.-alpha;
    if(trans<.008)break;
   }
   p+=dir*stride;
 }
 gl_FragColor=vec4(vec3(.55,.71,1.)*light/max(.001,1.-trans),1.-trans);
 }`,
    }),
  );
  sky.position.set(0, 2.96, -0.3);
  sky.renderOrder = 1;
  scene.add(sky);
  water(scene, time, flash, floor);
  rain(scene, time, flash, viewport, field);
  return lightning(scene, flash, origin);
}

function lightning(scene, flash, origin) {
  const material = new T.LineBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    color: new T.Color(2, 3, 5),
  });
  const arc = new T.LineSegments(new T.BufferGeometry(), material);
  arc.renderOrder = 2;
  scene.add(arc);
  let last = -100,
    next = 2.3;
  function build() {
    const points = [];
    function fork(p, d, n, depth) {
      for (let i = 0; i < n; i++) {
        const q = p
          .clone()
          .add(d)
          .add(
            new T.Vector3(
              Math.random() - 0.5,
              Math.random() - 0.5,
              Math.random() - 0.5,
            ).multiplyScalar(0.067),
          );
        points.push(p, q);
        if (depth && Math.random() < 0.12)
          fork(
            q,
            new T.Vector3(d.x * 0.45, 0.01, (Math.random() - 0.5) * 0.072),
            Math.floor(3 + Math.random() * 12),
            depth - 1,
          );
        p = q;
      }
    }
    origin.value.set(Math.random() - 0.5, 2.68, Math.random() * 0.78 - 0.46);
    for (const sign of [-1, 1])
      fork(
        origin.value,
        new T.Vector3(sign * 0.032, 0.009, sign * 0.008),
        37,
        2,
      );
    arc.geometry.dispose();
    arc.geometry = new T.BufferGeometry().setFromPoints(points);
  }
  return (t) => {
    if (t >= next) {
      last = t;
      next = t + 6 + Math.random() * 6;
      build();
    }
    const age = t - last;
    flash.value =
      Math.exp(-age * 10) * 0.72 +
      (age > 0.16 ? Math.exp(-14 * (age - 0.16)) : 0) +
      0.13 * Math.exp(-age * 3);
    arc.visible = age < 0.34;
    material.opacity = flash.value * 0.43;
  };
}

function water(scene, time, flash, floor) {
  const shader = Reflector.ReflectorShader;
  const mirror = new Reflector(new T.PlaneGeometry(16, 16), {
    textureWidth: 1280,
    textureHeight: 768,
    multisample: 2,
    clipBias: 0.001,
    shader: {
      ...shader,
      vertexShader:
        "varying vec2 surface;\n" +
        shader.vertexShader.replace(
          "void main() {",
          "void main() { surface=position.xy;",
        ),
      fragmentShader:
        `varying vec2 surface; uniform float time,flash; uniform sampler2D contactMap;
 ${noise}
 vec2 wave(vec2 p,float speed){
 vec2 cell=floor(p);float h=hash(cell);
 vec2 d=fract(p)-.5+.13*vec2(sin(h*50.),cos(h*93.));
 float a=fract(time*speed+h*8.);
 float r=length(d)-a*.39;
 return d/max(.02,length(d))*sin(100.*r)*exp(-abs(r)*28.)*(1.-a)*(1.-smoothstep(.33,.48,length(d)));
 }
 ` +
        shader.fragmentShader
          .replace(
            "vec4 base = texture2DProj( tDiffuse, vUv );",
            `
 vec2 p=surface;
 vec2 occ=texture2D(contactMap,p/16.+.5).rg;
 float pool=n(p*1.54)+.27*n(p*5.5)+.08*n(p*29.);
 float wet=smoothstep(.28,.38,pool+.39-.25*length(p+vec2(0,.64)));
 vec2 uv=vUv.xy/vUv.w;
 float lip=exp(-abs(p.y+.43)*25.)*(1.-smoothstep(1.,1.19,abs(p.x)));
 vec2 rip=wave(p*3.5,1.51)+wave(p*6.2+.3,1.77)+wave(p*8.1-.1,1.92);
 vec2 micro=vec2(n(p*26.+time*.54),n(p*38.-time*.74))-.5;
 vec2 slope=rip*.041+.022*micro+.02*(n(p*7.-time*.29)-.5)+lip*micro*.17;
 vec3 V=normalize(cameraPosition-vec3(p.x,0.,-p.y));
 float f=pow(1.-abs(V.y),4.);
 vec4 base=texture2D(tDiffuse,uv+slope*vec2(.25,.54));
 float glint=pow(max(0.,dot(normalize(vec3(slope.x*4.,1.,slope.y*4.)),normalize(V+normalize(vec3(-.23-p.x,2.8,.75+p.y))))),110.);
 float sheen=exp(-abs(p.y+.46)*15.)*(1.-smoothstep(.87,1.13,abs(p.x)));
 float spray=pow(n(p*vec2(109.,72.)+time*11.),4.)*sheen;
 vec3 carpet=vec3(.016,.022,.03)*(.19+occ.g*1.75)*(.45+n(p*180.));
 base.rgb=vec3(.22,.31,.41)*spray+(carpet*(1.-.74*wet)+wet*(base.rgb*(.31+f*.62)+vec3(.65,.82,1.)*glint*(.17+flash)*(.22+5.*lip)))*occ.x;
 `,
          )
          .replace("blendOverlay( base.rgb, color )", "base.rgb"),
    },
  });
  Object.assign(mirror.material.uniforms, {
    time,
    flash,
    contactMap: { value: floor },
  });
  mirror.rotation.x = -Math.PI / 2;
  scene.add(mirror);
}
