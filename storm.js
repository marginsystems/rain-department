import { reflectionGate } from "./reflection.js";
import { lightning } from "./discharge.js";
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
import assets from "./assets.js";
import { footsteps } from "./water-contact.js";
import { carpet } from "./carpet.js";
import { rain } from "./rain.js";

export function storm(scene, time, flash, floor, viewport, play) {
  const field = new T.Data3DTexture(assets["anvil.bin"], 288, 96, 288);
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
    if(den>0.){
    float alpha=1.-exp(-den*stride*9.);
    float veil=exp(-2.45*length(p-vec3(-.14,2.98,-.36)))+.87*exp(-2.72*length(p-vec3(.83,3.03,.44)));
    float silver=pow(mass.g,1.2)*(.22+detail*1.48)*(1.68-.93*den);
    float radiance=.0026+1.5*silver*silver+veil*.041+.017*detail*detail;
    if(flash!=0.)radiance+=flash*exp(-1.82*length(p-origin))*(.36+3.1*silver);
    light+=trans*alpha*radiance;
    trans*=1.-alpha;
    if(trans<.008)break;
    }
   }
   p+=dir*stride;
 }
 gl_FragColor=vec4(vec3(.55,.71,1.)*light/max(.001,1.-trans),1.-trans);
 }`,
    }),
  );
  sky.position.set(0, 2.96, -0.3);
  sky.renderOrder = 1;
  sky.matrixAutoUpdate = false;
  sky.updateMatrix();
  scene.add(sky);
  const steps = footsteps();
  const beam = new T.Vector4();
  const power = { value: 1 };
  const reflection = water(scene, time, flash, floor, steps, beam, power);
  rain(scene, time, flash, viewport, field);
  return {
    strike: lightning(scene, flash, origin, play),
    reflection,
    steps,
    beam,
    power,
  };
}

function water(scene, time, flash, floor, steps, beam, power) {
  const shader = Reflector.ReflectorShader;
  const mirror = new Reflector(new T.PlaneGeometry(16, 16), {
    textureWidth: 1,
    textureHeight: 1,
    multisample: 4,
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
 uniform sampler2D fibers,relief,finish;
 uniform vec4 impacts[4],beam;
 uniform float gridPower;
 ${noise}
 // Sum signed radial derivatives. Two rings can cancel one another.
 vec2 wake(vec2 p){
   vec2 sum=vec2(0.);
   for(int i=0;i<4;i++){
     vec4 hit=impacts[i];
     float age=time-hit.z;
     if(age<0. || age>1.34 || hit.w==0.)continue;
     vec2 delta=p-hit.xy;
     float d=length(delta);
     float u=d-.73*age;
     if(abs(u)>.28)continue;
     float amp=hit.w*smoothstep(0.,.06,age)*(1.-smoothstep(.22,1.34,age));
     sum+=delta/max(d,.025)*amp*exp(-u*u*68.)*cos(58.*u);
   }
   return sum;
 }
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
 vec3 occ=texture2D(contactMap,p/16.+.5).rgb;
 float pool=n(p*1.54)+.27*n(p*5.5)+.08*n(p*29.);
 float wet=smoothstep(.06,.55,pool+.54-.35*length((p+vec2(0,.64))*vec2(.88,1.08)));
 // Turn adjacent 60 cm tiles a quarter turn, preserving the gradients
 // across tile boundaries so distant seams don't flicker.
 vec2 tile=p/.6, cell=floor(tile), st=fract(tile);
 vec2 dx=dFdx(tile),dy=dFdy(tile);
 float pitch=max(length(dx),length(dy))*.6;
 float orientation=hash(cell);
 mat2 axis=orientation<.5?mat2(1.):mat2(0.,1.,-1.,0.);
 vec2 uvTile=axis*st+vec2(orientation,hash(cell+1.));
 vec3 pile=textureGrad(fibers,uvTile,axis*dx,axis*dy).rgb;
 vec2 tilt=textureGrad(relief,uvTile,axis*dx,axis*dy).rg*2.-1.;
 vec2 traits=textureGrad(finish,uvTile,axis*dx,axis*dy).rg;
 vec2 edge=min(st,1.-st)*.6;
 float joint=1.-smoothstep(0.,.002+pitch,min(edge.x,edge.y));
 float detail=.52+min(2.,dot(pile,vec3(.24,.68,.08))*13.8);
 detail*=(.91+.18*orientation)*(.89+.23*traits.r)*(1.-.27*joint*.003/(.003+pitch));
 vec3 toFloor=vec3(p.x,0.,-p.y)-cameraPosition;
 vec3 V=-normalize(toFloor);
 vec3 pileN=normalize(vec3((tilt*axis)*vec2(.44,-.44),1.).xzy);
 float torch=beam.w*smoothstep(.816,1.,dot(-V,beam.xyz))/max(dot(toFloor,toFloor),.42);
 float returnLight=torch*max(0.,dot(pileN,V))*(1.34-traits.g);
 float ambient=.097+.09*gridPower+occ.g*1.75*gridPower;
 vec3 carpet=detail*(flash*occ.b*occ.b*vec3(.22,.38,.68)+vec3(.016,.022,.03)*ambient
   +vec3(.034,.041,.045)*returnLight);
 vec4 base;
 if(wet==0.){
   base.rgb=carpet*occ.x;
 }else{
 vec2 uv=vUv.xy/vUv.w;
 float lip=exp(-abs(p.y+.43)*25.)*(1.-smoothstep(1.,1.19,abs(p.x)));
 vec2 rip=wave(p*3.5,1.51)+wave(p*6.2+.3,1.77)+wave(p*8.1-.1,1.92);
 vec2 micro=vec2(n(p*26.+time*.54),n(p*38.-time*.74))-.5;
 // Discrete drip impacts decay into quiet water beyond the desk.
 float nearDesk=1.-smoothstep(.8,1.88,length(p+vec2(0.,.4)));
 vec2 slope=(rip*.025*nearDesk*(1.-smoothstep(.003,.011,pitch))
   +micro*(.004+lip*.033)+wake(p)*.047*(1.-smoothstep(.013,.045,pitch)))*wet;
 vec2 margin=min(uv,1.-uv);
 float limit=smoothstep(0.,.055,min(margin.x,margin.y));

 float f=pow(max(1.-abs(V.y),0.),4.);
 base=textureLod(tDiffuse,uv+limit*slope*vec2(.25,.54),0.);
 float glint=pow(max(0.,dot(normalize(vec3(slope.x*4.,1.,slope.y*4.)),normalize(V+normalize(vec3(-.23-p.x,2.8,.75+p.y))))),110.);
 base.rgb=(carpet*(1.-.74*wet)+wet*(base.rgb*(.31+f*.62)+vec3(.65,.82,1.)*glint*(.028+.142*gridPower+flash)*(.22+2.3*lip)))*occ.x;
 }
 `,
          )
          .replace("blendOverlay( base.rgb, color )", "base.rgb"),
    },
  });
  Object.assign(mirror.material.uniforms, {
    ...carpet,
    impacts: { value: steps.impacts },
    gridPower: power,
    beam: { value: beam },
    time,
    flash,
    contactMap: { value: floor },
  });
  // Only the resolved color is read by the floor shader.
  const reflection = mirror.getRenderTarget();
  reflection.resolveDepthBuffer = false;
  reflection.storeMultisampledDepthBuffer = false;
  reflectionGate(mirror);
  mirror.rotation.x = -Math.PI / 2;
  mirror.matrixAutoUpdate = false;
  mirror.updateMatrix();
  scene.add(mirror);
  return reflection;
}
