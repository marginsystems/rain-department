import { clearView } from "./blind-spot.js";
import { extension } from "./extension.js";
import * as T from "three";

// A second walker falls in behind the player, then takes two steps too many.
export function follower(play, random = Math.random) {
  let remaining = 4 + random() * 3,
    pace,
    next,
    end,
    foot,
    lastMove,
    side;
  return (t, travel, enabled) => {
    if (!enabled) {
      if (pace) foot?.stop?.();
      pace = undefined;
      return;
    }
    if (travel > 0.002) lastMove = t;
    if (!pace) {
      remaining -= travel;
      if (remaining > 0 || !travel) return;
      pace = 0.39 + 0.08 * random();
      next = t;
      end = t + 5;
      side = random() < 0.5 ? 1 : -1;
    }
    if (t > end) {
      pace = undefined;
      remaining = 9 + random() * 13;
      return;
    }
    if (t < next) return;
    const stopped = t - lastMove > 0.18;
    if (stopped) end = Math.min(end, t + pace * 1.2);
    foot = play("foot", null, stopped ? 0.48 : 0.29, {
      pan: side * (stopped ? 0.82 : 0.44),
      rate: 0.9 + random() * 0.17,
    });
    side *= -1;
    next = t + pace;
  };
}

// The archive image is sampled from an already resolved scene texture.
// Only the small, cropped still survives. No second camera or readback.
export function tape(scene, time, play, card) {
  const still = new T.WebGLRenderTarget(512, 360, {
    format: T.RedFormat,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const center = new T.Vector2(),
    size = new T.Vector2();
  const point = new T.Vector3();
  const shader = new T.ShaderMaterial({
    uniforms: {
      still: { value: still.texture },
      time,
      closeUp: { value: 0 },
      focus: { value: new T.Vector2() },
    },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      uniform sampler2D still;
      uniform float time, closeUp;
      uniform vec2 focus;
      varying vec2 v;
      void main(){
        float bar=fract(v.y-time*.29);
        vec2 p=v-.5;
        p*=1.+.15*dot(p,p);
        p.x+=.009*exp(-abs(bar-.48)*40.)*sin(time*56.);
        float scan=.89+.11*cos(524.*v.y);
        float y=texture2D(still,.5+focus*closeUp+p*mix(1.,.52,closeUp)).r;
        float rim=1.-smoothstep(.43,.51,max(abs(p.x),abs(p.y)));
        float noise=fract(sin(dot(floor(v*vec2(257.,180.)),vec2(7.2,4.1))+floor(time*24.))*95.);
        vec3 c=vec3(.49,.86,.83)*(.00008+.00028*noise+y*y*.076)*scan*rim;
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const screens = new T.Group();
  const plane = new T.PlaneGeometry(0.343, 0.241);
  for (const x of [-2.42, -0.1, 2.76]) {
    const monitor = new T.Mesh(plane, shader);
    monitor.position.set(x, 1.035, 0.023);
    monitor.matrixAutoUpdate = false;
    monitor.updateMatrix();
    screens.add(monitor);
  }
  screens.matrixAutoUpdate = false;
  screens.updateMatrix();
  const spill = new T.PointLight(0xa4ffee, 0, 1.5);
  spill.position.set(-0.1, 1.08, 0.27);
  screens.visible = false;
  scene.add(screens, spill);
  const terminal = extension(scene, play, card);
  let saved = false,
    closeAt,
    line,
    wanted = false;
  return {
    target: still,
    center,
    size,
    reset() {
      terminal.reset();
      saved = wanted = screens.visible = false;
      spill.intensity = 0;
      closeAt = undefined;
      line?.stop?.();
      line = undefined;
    },
    frame(camera, subject, height, checkSight = false) {
      if (saved || !subject) return;
      camera.updateMatrixWorld();
      if (checkSight && !clearView(camera.position, subject)) return;
      point.copy(subject).project(camera);
      if (
        point.z <= 0 ||
        point.z >= 1 ||
        Math.abs(point.x) > 0.76 ||
        Math.abs(point.y) > 0.82
      )
        return;
      const h = T.MathUtils.clamp(
        (height * camera.projectionMatrix.elements[5]) /
          (2 * camera.position.distanceTo(subject)),
        0.08,
        0.94,
      );
      size.set(Math.min(0.98, (h * 512) / 360 / camera.aspect), h);
      center.set(0.5 + 0.5 * point.x, 0.5 + 0.5 * point.y);
      center.x = T.MathUtils.clamp(center.x, size.x * 0.5, 1 - size.x * 0.5);
      center.y = T.MathUtils.clamp(center.y, size.y * 0.5, 1 - size.y * 0.5);
      // Preserve the head in the punch-in even when the original crop
      // had to shift to avoid sampling beyond the edge of the frame.
      const focus = shader.uniforms.focus.value;
      focus.set(
        (0.5 + 0.5 * point.x - center.x) / size.x,
        (0.5 + 0.5 * point.y - center.y) / size.y + (checkSight ? 0.18 : 0),
      );
      focus.clampScalar(-0.21, 0.21);
      wanted = true;
    },
    update(camera, t, active, readAge, cutAge) {
      spill.position.set(-0.1, 1.08, 0.27);
      const show = active && saved;
      screens.visible = show;
      if (!show && line) {
        line.stop?.();
        line = undefined;
      }
      const distance = camera.position.distanceTo(spill.position);
      if (show && distance < 1.48 && closeAt === undefined) {
        point.copy(spill.position).project(camera);
        if (
          point.z > 0 &&
          point.z < 1 &&
          Math.abs(point.x) < 0.78 &&
          Math.abs(point.y) < 0.8
        ) {
          closeAt = t;
          play("latch", null, 0.65, { pan: -0.8 });
          line = play("line", null, 0.39, {
            rate: 0.79,
            reverse: true,
            pan: 0.74,
          });
        }
      }
      const zoom = closeAt !== undefined && t >= closeAt;
      shader.uniforms.closeUp.value = zoom ? 1 : 0;
      spill.intensity = show ? (zoom ? 0.095 : 0.047) : 0;
      terminal.update(readAge, cutAge, spill);
      if (!wanted) return;
      wanted = false;
      saved = true;
      return this;
    },
  };
}
