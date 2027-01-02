import { blindSpot } from "./blind-spot.js";
import { witnessContact } from "./actor-contact.js";
import * as T from "three";
import assets from "./assets.js";
import { apparition } from "./witness-look.js";
import {
  performanceAt,
  repriseAt,
  firstCry,
  secondCry,
  inhaleAt,
  scream,
} from "./witness-beat.js";

export function witness(scene, play) {
  const hasSob = !!assets["private/sob.mp3"];
  const data = assets["private/witness.bin"];
  const figure = data && apparition(data);
  delete assets["private/witness.bin"];
  const light = new T.PointLight(0xb0d4ef, 0, 2.8);
  const source = new T.Vector3();
  if (figure) {
    figure.visible = false;
    scene.add(figure, light);
    witnessContact(figure);
  }
  let since, voice, phase, relocate;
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
      if (since !== undefined || (!figure && !hasSob)) return;
      since = t;
      phase = 0;
      relocate = blindSpot();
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
      voice = play("sob", source, 1.28, firstCry);
    },
    update(t, camera) {
      if (since === undefined || since === -Infinity) return false;
      const age = t - since,
        beat = performanceAt(age);
      if (beat.after >= 0 && phase < 3) {
        phase = 3;
        voice?.stop();
        voice = play("shriek", source, 0.49, scream);
      } else if (age >= inhaleAt && phase < 2) {
        phase = 2;
        voice?.stop();
        voice = play("breath", source, 1.1, {
          offset: 0.66,
          rate: 0.97,
          fadeIn: 0.24,
        });
      } else if (age >= repriseAt && phase === 0) {
        phase = 1;
        voice?.stop();
        voice = play("sob", source, 0.78, secondCry);
      }
      if (figure?.visible) {
        const next = relocate(camera, source, age);
        if (next) {
          light.position.sub(source).add(next);
          source.copy(next);
          figure.position.set(source.x, 0, source.z);
          figure.rotation.y = Math.atan2(
            camera.position.x - source.x,
            camera.position.z - source.z,
          );
        }
      }
      voice?.track(source);
      if (figure?.visible) {
        figure.userData.pose(beat);
        light.intensity = 1.25 + beat.recoil * 2.2;
        if (beat.after > 1.04 || camera.position.distanceTo(source) < 0.86)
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
