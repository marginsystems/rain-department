import { witnessContact } from "./actor-contact.js";
import * as T from "three";
import assets from "./assets.js";
import { apparition } from "./witness-look.js";
import { performanceAt, repriseAt } from "./witness-beat.js";

export function witness(scene, play) {
  const data = assets["private/witness.bin"];
  const figure = data && apparition(data);
  const light = new T.PointLight(0xb0d4ef, 0, 2.8);
  const source = new T.Vector3();
  if (figure) {
    figure.visible = false;
    scene.add(figure, light);
    witnessContact(figure);
  }
  let since, voice, phase;
  function hide() {
    if (figure) figure.visible = false;
    light.intensity = 0;
  }
  return {
    get subject() {
      return figure?.visible ? source : null;
    },
    reset() {
      voice?.stop();
      since = voice = undefined;
      hide();
    },
    start(t, camera) {
      if (since !== undefined || (!figure && !assets["private/sob.mp3"]))
        return;
      since = t;
      phase = 0;
      const side = camera.getWorldDirection(new T.Vector3()).x > 0 ? -1 : 1;
      source.set(side * 5.45, 1.35, -5.69);
      if (figure) {
        figure.position.set(source.x, 0, source.z);
        figure.rotation.y = -side * 1.49;
        figure.userData.pose(performanceAt(0));
        figure.visible = true;
        light.position.set(source.x + side * 0.63, 1.7, source.z - 0.38);
        light.intensity = 1.25;
      }
      voice = play("sob", source, 1.28, { rate: 0.94 });
    },
    update(t, camera) {
      if (since === undefined || since === -Infinity) return false;
      const age = t - since,
        beat = performanceAt(age);
      if (beat.after >= 0 && phase < 2) {
        phase = 2;
        voice?.stop();
        voice = play("shriek", source, 0.62);
      } else if (age >= repriseAt && phase === 0) {
        phase = 1;
        voice?.stop();
        voice = play("sob", source, 0.78, { offset: 1.81, rate: 1.04 });
      }
      voice?.track(source);
      if (figure?.visible) {
        figure.userData.pose(beat);
        light.intensity = 1.25 + beat.recoil * 2.2;
        if (beat.after > 0.72 || camera.position.distanceTo(source) < 0.86)
          hide();
      }
      if (beat.after > 1.95) {
        since = -Infinity;
        voice = null;
        return false;
      }
      return true;
    },
  };
}
