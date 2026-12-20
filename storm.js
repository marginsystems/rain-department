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
export function storm(scene, time, flash) {
  const uniforms = { time, flash };
  const data = new Uint8Array(64 ** 3);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 256;
  const field = new T.Data3DTexture(data, 64, 64, 64);
  field.format = T.RedFormat;
  field.minFilter = field.magFilter = T.LinearFilter;
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping;
  field.needsUpdate = true;
  const sky = new T.Mesh(
    new T.BoxGeometry(6.8, 1.59, 5.7),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, field: { value: field } },
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      vertexShader: `varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `uniform float time,flash;varying vec3 world;uniform highp sampler3D field;
${noise}
float density(vec3 p){
vec3 v=p*.073+vec3(time*.005,-time*.002,.19);
float a=texture(field,v).r*.47+texture(field,v*2.13).r*.26+texture(field,v*4.23).r*.15+texture(field,v*8.79).r*.08+texture(field,v*18.54).r*.04;
return smoothstep(.39,.69,a+.14-.35*abs(p.y-3.13)-.049*dot(p.xz,p.xz));
}
void main(){
vec3 dir=normalize(world-cameraPosition);
vec3 inv=1./dir;
vec3 lo=(vec3(-3.4,2.21,-2.85)-cameraPosition)*inv;
vec3 hi=(vec3(3.4,3.8,2.85)-cameraPosition)*inv;
vec3 near=min(lo,hi);
float start=max(0.,max(near.x,max(near.y,near.z)));
float stride=(length(world-cameraPosition)-start)/24.;
vec3 p=cameraPosition+dir*(start+stride*hash(gl_FragCoord.xy));
float light=0.,trans=1.;
for(int i=0;i<24;i++){
float den=density(p);
float fade=smoothstep(2.21,2.65,p.y);
float alpha=1.-exp(-den*stride*6.*fade);
float dist=length(p-vec3(.08,3.21,-.39));
float radiance=(.06+.21*flash)*exp(-dist*1.85)*(2.1-1.9*den);
light+=trans*alpha*(.001+radiance*5.);
trans*=1.-alpha;
if(trans<.016)break;
p+=dir*stride;
}
gl_FragColor=vec4(vec3(.56,.73,1.)*light/max(.001,1.-trans),1.-trans);
}`,
    }),
  );
  sky.position.y = 3.005;
  sky.renderOrder = 1;
  scene.add(sky);
  const shader = Reflector.ReflectorShader;
  const mirror = new Reflector(new T.PlaneGeometry(16, 16), {
    textureWidth: 800,
    textureHeight: 512,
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
        `varying vec2 surface;uniform float time;${noise}
vec2 wave(vec2 p){
vec2 cell=floor(p);float h=hash(cell);
vec2 d=fract(p)-.5+.33*vec2(sin(h*50.),cos(h*93.));
float a=fract(time*1.56+h*8.);
float r=length(d)-a*.36;
return d*sin(105.*r)*exp(-abs(r)*30.)*(1.-a);
}
` +
        shader.fragmentShader
          .replace(
            "vec4 base = texture2DProj( tDiffuse, vUv );",
            `
vec2 p=surface;
vec2 uv=vUv.xy/vUv.w;
vec2 rip=wave(p*4.)+wave(p*5.7+.45);
uv+=rip*.16+vec2(.003,.009)*(n(p*62.+time*2.)-.5)+.008*(n(p*13.-time)-.5);
float wet=smoothstep(.24,.68,n(p*1.6)+.48*n(p*5.)-.11*length(p));
vec4 base=texture2D(tDiffuse,uv);
base.rgb=base.rgb*vec3(.54,.72,.88)*(.048+wet*.52)+vec3(.006,.009,.012)*n(p*230.)+wet*pow(length(rip)*6.,3.)*.17;
`,
          )
          .replace("blendOverlay( base.rgb, color )", "base.rgb"),
    },
  });
  mirror.material.uniforms.time = time;
  mirror.rotation.x = -Math.PI / 2;
  scene.add(mirror);
  const streams = Array.from({ length: 29 }, () => Math.random() * 2.24 - 1.12);
  function rain(count, mode) {
    const g = new T.BufferGeometry(),
      data = [],
      intensity = [];
    for (let i = 0; i < count; i++) {
      const x =
          mode === 1
            ? streams[i % streams.length] + Math.random() * 0.011
            : (Math.random() - 0.5) * 2.46,
        z = mode === 1 ? 0.422 : Math.random() * 1.91 - 0.39;
      const y = (Math.abs(x) < 1.142 && z < 0.42) || mode === 1 ? 0.76 : 0.006;
      let speed = Math.random(),
        phase = Math.random();
      for (let s = 0; s < 2; s++) {
        data.push(x, y, z);
        intensity.push(speed, phase, s);
      }
    }
    g.setAttribute("position", new T.Float32BufferAttribute(data, 3));
    g.setAttribute("params", new T.Float32BufferAttribute(intensity, 3));
    const lines = new T.LineSegments(
      g,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `attribute vec3 params;uniform float time;varying float alpha;
void main(){
vec3 p=position;
float h=params.x,k=params.y,s=params.z;
float f=fract(k*16.+time*(1.7+h*.63));
alpha=.026+.37*h*h*h;
${
  mode === 0
    ? `
p.y+=(1.-f)*(2.68-p.y)+s*(.022+.078*h);
p.x-=.097*f;
alpha*=smoothstep(0.,.3,f)*(1.-smoothstep(.76,1.,f));
`
    : mode === 1
      ? `
p.y-=.76*f*f+s*(.015+h*.124);
p.z+=.026*f+.003*sin(time*19.+h*28.);
alpha*=.49;`
      : `
float t=f+s*.093;
p.y+=t*(1.-t)*(.035+h*.144);
p.xz+=vec2(sin(128.*k),cos(128.*k))*t*.056;
alpha*=1.-f;`
}
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,
        fragmentShader: `varying float alpha;uniform float flash;void main(){gl_FragColor=vec4(.61,.8,1.,alpha*(1.+flash));}`,
      }),
    );
    lines.frustumCulled = false;
    lines.renderOrder = 2;
    scene.add(lines);
  }
  rain(1700, 0);
  rain(620, 1);
  rain(3650, 2);
  const lip = new T.Mesh(
    new T.BoxGeometry(2.28, 0.007, 0.019, 490, 1, 1),
    new T.MeshStandardMaterial({
      color: 0xd6e8ff,
      roughness: 0.14,
      transparent: true,
      opacity: 0.47,
    }),
  );
  const a = lip.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i);
    if (a.getY(i) < 0)
      a.setY(
        i,
        -0.002 -
          Math.random() * 0.004 -
          0.043 *
            Math.exp(-Math.min(...streams.map((v) => Math.abs(v - x))) * 108),
      );
  }
  lip.position.set(0, 0.761, 0.419);
  scene.add(lip);
}
