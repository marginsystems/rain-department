import * as T from "three";
import { REMIX } from "./remix.config.js";

export const endDuration = 4.05;
const answerAt = 1.68;
const callAt = 0.83;
const desk8 = new T.Vector3(2.27, 0.88, 0.15);

// A single paper trail. The ID on the retrieved file is also the extension
// that calls back after the line has been cut.
export function extensionCard(canvas) {
  canvas.width = 1024;
  canvas.height = 1440;
  const ctx = canvas.getContext("2d");
  ctx.textAlign = "center";
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, 1024, 1440);
  function label(text, y, size, inverse = false) {
    ctx.fillStyle = inverse ? "black" : "white";
    ctx.font = "bold " + size + "px monospace";
    ctx.fillText(text, 512, y, 902);
  }
  for (const y of [0, 720]) {
    ctx.fillStyle = "white";
    ctx.fillRect(65, y + 150, 894, 5);
    ctx.fillRect(65, y + 537, 894, 5);
    ctx.fillRect(86, y + 349, 852, 148);
    label(y ? "PBX   /   EXT.  D7" : "ARCHIVES    /    01:27", y + 117, 61);
    label(y ? "0614" : "UNIT 0614", y + 302, y ? 162 : 134);
    label(y ? "CALLING" : "MISSING", y + 469, 127, true);
    label(y ? "LINE DISCONNECTED" : "BODYCAM   03", y + 629, 74);
  }
  const map = new T.CanvasTexture(canvas);
  map.format = T.RedFormat;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 16;
  return map;
}

export function endingSignal(age) {
  if (age < 0.18) return 1 - T.MathUtils.smoothstep(age, 0, 0.18);
  const opened = T.MathUtils.smoothstep(age, callAt, callAt + 0.09);
  return opened * (1 - T.MathUtils.smoothstep(age, 3.36, 3.68));
}

// One screen and its local wash move between desks. This reuses the replay
// light rather than introducing a new point light in every office draw.
export function extension(scene, play, card) {
  const shader = new T.ShaderMaterial({
    uniforms: { card: { value: card }, page: { value: 0 }, age: { value: 0 } },
    vertexShader: `varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying vec2 coord;
    uniform sampler2D card;
    uniform float age,page;
    void main(){
      vec2 p=coord-.5;
      p*=1.+.11*dot(p,p);
      float y=p.y+.5;
      float roll=exp(-abs(fract(y+.31*age)-.5)*47.);
      p.x+=roll*.006*sin(age*32.);
      float edge=1.-smoothstep(.44,.515,max(abs(p.x),abs(p.y)));
      float ink=texture2D(card,vec2(.5+p.x,(y+1.-page)*.5)).r;
      float reveal=smoothstep(.98,1.,min(1.,age*2.4+y));
      float scan=.94+.06*sin(690.*y)*(1.-smoothstep(.002,.008,fwidth(y)));
      float light=ink*reveal*scan+.009+.025*roll;
      gl_FragColor=vec4(vec3(.48,1.,.78)*.044*edge*light,1.);
    }`,
  });
  const screen = new T.Mesh(new T.PlaneGeometry(0.343, 0.241), shader);
  screen.visible = false;
  scene.add(screen);
  let phase = 0,
    voice,
    bell;
  return {
    reset() {
      screen.visible = false;
      voice?.stop();
      bell?.stop();
      voice = bell = undefined;
      phase = 0;
    },
    update(readAge, cutAge, spill) {
      const end = cutAge !== undefined;
      const age = end ? cutAge - callAt : readAge;
      screen.visible =
        age !== undefined &&
        age >= 0 &&
        (end ? cutAge < 3.68 : age < REMIX.power.endAfterReading);
      if (end && cutAge >= callAt && phase === 0) {
        phase = 1;
        bell = play("extension", desk8, 0.78);
      }
      if (end && cutAge >= answerAt && phase === 1) {
        phase = 2;
        play("latch", null, 0.63, { pan: -0.68, rate: 0.74 });
        voice = play("line", null, 0.61, { pan: -0.74, rate: 1.04 });
      }
      if (!screen.visible) return;
      const x = end ? -0.1 : 2.76;
      screen.position.set(x, 1.035, 0.023);
      shader.uniforms.page.value = end ? 1 : 0;
      shader.uniforms.age.value = age;
      spill.position.set(x, 1.08, 0.27);
      spill.intensity =
        0.062 *
        T.MathUtils.smoothstep(age, 0, 0.15) *
        (1 -
          T.MathUtils.smoothstep(
            age,
            end ? 2.52 : REMIX.power.endAfterReading - 0.22,
            end ? 2.85 : REMIX.power.endAfterReading,
          ));
    },
  };
}
