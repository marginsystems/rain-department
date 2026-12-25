# Remix Rain Department

Rain Department is a short first-person horror game: a night shift in a flooded records office where it rains over one desk. The player answers the ringing phone at D7, sees something cross the aisle, loses the light, carries file 0614 from Archives to desk D8 with night vision, then breaks sight with the crawler and cuts the line at D7. Capture returns the player to D8. It is plain JavaScript with Three.js and Vite, all files are at the root, and nearly everything is built from simple shapes in code.

## Start here

Node 22.12 or newer. No key, no Blender and no other download is needed.

```bash
npm ci
npm run dev       # http://localhost:5173
npm test          # must stay green
npm run build     # the finished game in dist/ (a warning about large chunks is normal)
```

Always build with `npm run build`, not with `npx vite build`: the npm command runs `pack.mjs` first, which prepares the weather and the light. To publish, follow `https://openwebarcade.com/games/rain-department/remix.md`.

## Change the numbers

They are all in `remix.config.js`, with the unit and a sensible range next to each. Change values, never delete keys. A pair such as `[9, 15]` means at least 9, plus a random amount of up to 15.

| Value | What a player notices | Range |
| --- | --- | --- |
| `player.walkSpeed`, `player.runSpeed` | How fast one walks and runs, metres a second | 1 to 4, 2 to 6 |
| `player.eyeHeight`, `player.gloveColor`, `player.sleeveColor` | How tall the player is, and the hand that takes the phone | 0.9 to 1.6, color |
| `player.torchColor`, `player.torchStrength`, `player.torchStrengthNight` | The lamp on the camera, before and after the power cut | 0 to 8, night 0.3 to 5 |
| `crawler.bodyColor`, `crawler.faceColor`, `crawler.jointColor`, `crawler.lightColor`, `crawler.lightStrength` | The thing in the aisles, and how well it can be seen | strength 0 to 4 |
| `crawler.firstSpeed`, `crawler.glimpseSpeed` | How fast it slips away: at the start, when the player looks left (always 0.68 seconds), and when seen by chance | 2 to 6, 1.5 to 6 |
| `crawler.crossingSpeed`, `crawler.crossingSeconds` | The big crossing after the call. Keep speed x seconds near 9.1 | 3 to 6, 1.5 to 3 |
| `crawler.firstGlimpse`, `crawler.nextGlimpse` | Metres walked until it shows up at the edge of the view | 0 to 20, 1 to 40 |
| `sitter.waitSeconds`, `sitter.suitColor`, `sitter.clothColor`, `sitter.skinColor`, `sitter.darkColor` | Seconds after the power cut before someone can sit in the chair, and the colors | 5 to 60 |
| `phone.ringEvery`, `phone.ringSeconds`, `phone.ringTones`, `phone.lightColor` | The bell and the blink on the desk | in the config |
| `storm.drops`, `storm.streams` | How hard it rains, and the trickles off the desk | 300 to 6000, 0 to 60 |
| `storm.firstLightning`, `storm.nextLightning`, `storm.hitsMonitor`, `storm.boltColor`, `storm.cloudLight` | Lightning, and the light under the cloud | in the config |
| `power.firstFlicker`, `power.nextFlicker`, `power.flickerSeconds`, `power.endAfterReading` | Ceiling lamps that drop out before the call; time to read the last line | in the config |
| `office.fogColor`, `office.fogDensity`, `office.lampColor`, `office.wallColor`, `office.sideWallColor`, `office.partitionColors`, `office.chairColors`, `office.deskColor`, `office.folderColor` | How dark the room is, and its colors | fog 0.03 to 0.3 |
| `sound.rainLow`, `sound.rainHigh`, `sound.ring`, `sound.dread`, `sound.dreadTones` | Loudness of the rain, the bell and the tone while the crawler is in sight | in the config |
| `texts.goPhone`, `texts.answer`, `texts.voice`, `texts.warning`, `texts.goFile`, `texts.takeFile`, `texts.goDesk`, `texts.openFile`, `texts.lastLine`, `texts.lost`, `texts.aisle`, `texts.lookAway`, `texts.returnPhone`, `texts.disconnect`, `texts.ending` | Every line at the bottom of the screen, and the ending | short |

## Change what things are

One unit is a metre, y is up, and y = 0 is the floor.

| Thing | Look | What the animation needs | Sound id |
| --- | --- | --- | --- |
| Crawler | `procedural` in `crawler.js` | Faces +x, origin on the floor under its middle, about 1.2 m long and 0.7 m high. Return `(distance, glance)`: metres run, and 0 to 1 for a head turned to the player | `crawl` |
| Figure in the chair | `fallback` in `seated.js` | Faces -z; set `body.position.y = 0.523`, the seat. The head is the first child of `body`. Return `(angle)`: 0 is the back of the head, `Math.PI` looks at the player | `snap`, `breath` |
| Eye on the monitor | the shader in `monitorFlash` in `discharge.js` | `age` runs from 0 to 0.45 | `static` |
| Phone | the part `// phone` of `station` in `office.js` | What is drawn while `moving` is true becomes the receiver in the hand | the bell is in `main.js`; `lift`, `line`, `slam` |
| Hand; file 0614 | `leftHand` in `left-hand.js`, the arm in `pickup.js`; `folder` in `office.js` | `curl(0)` open, `curl(1)` closed; one mesh, moved by `records.js` | `lift`, `slam` |
| Desks, chairs, computers; Archives and the water cooler | `station` in `office.js`, `peripherals.js`, `partitions.js`; `archives` in `records.js` | Do not move them, see below | |

- **Who moves the crawler**: `encounters` in `fear.js` has the first run and the big crossing, `sightings.js` has the glimpses. They only say where it is; the look does the rest. Once it has been in view and is lost, also behind a cabinet, it is gone for good. The game fades it with `opacity`, so give it materials of its own.
- **Sounds**: `mix` in `sound.js` keeps them in `clips`, by id. In a clone only `static`, the rain and the bell exist, made in code; the other ids are silent. Set one with `clips.set("crawl", buffer)` as in the example, or put `room`, `snap`, `impact`, `breath`, `crawl`, `lift`, `line` or `slam` as `.mp3` in a folder `private/`. Git ignores that folder; the build picks the files up.
- **A model of your own**: put `monster.glb` at the root (under 2 MB, 20,000 triangles, a run clip, made to the crawler's size and direction above; turn it with `model.rotation.y` if it looks another way). Then in `crawler.js`:

```js
// at the top
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import url from "./monster.glb?url&no-inline";
const { scene: model, animations } = await new GLTFLoader().loadAsync(url);
// in createCrawler, in place of: const pose = mannequin(body) ?? procedural(body);
body.add(model);
const mixer = new T.AnimationMixer(model);
if (animations[0]) mixer.clipAction(animations[0]).play();
const pose = (distance) => mixer.setTime(distance / 1.2); // 1.2 m for each second of the clip
```

### Example: turn the crawler and the figure in the chair into cats

For the crawler alone, do steps 1, 2, 4 and its part of 6. Everything here also works for any other animal.

1. Make this new file.

```js
// cat.js
import * as T from "three";

// Every cat gets materials of its own: the game fades the running one in and out.
function kit(coat, white, dark) {
  const paint = (color) => new T.MeshStandardMaterial({ color, roughness: 0.75 });
  const eye = new T.MeshBasicMaterial({ color: new T.Color(1.5, 2, 0.4) }); // above 1 glows
  const m = { coat: paint(coat), white: paint(white), dark: paint(dark), eye };
  const add = (to, g, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(g, material);
    mesh.position.set(x, y, z);
    return to.add(mesh), mesh;
  };
  const ball = (to, material, x, y, z, ...size) =>
    add(to, new T.SphereGeometry(1, 20, 14), material, x, y, z).scale.set(...size);
  const tail = (to, points) => {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(to, new T.TubeGeometry(curve, 24, 0.035, 10), m.coat);
    ball(to, m.white, ...points.at(-1), 0.04, 0.04, 0.04);
  };
  const head = (to) => { // looks along +x
    ball(to, m.coat, 0, 0, 0, 0.14, 0.13, 0.15);
    ball(to, m.white, 0.11, -0.045, 0, 0.06, 0.045, 0.07);
    ball(to, m.dark, 0.168, -0.02, 0, 0.014, 0.012, 0.018);
    for (const s of [-1, 1]) {
      add(to, new T.ConeGeometry(0.06, 0.13, 4), m.coat, -0.01, 0.15, s * 0.09).rotation.x = s * 0.25;
      ball(to, m.eye, 0.112, 0.03, s * 0.062, 0.028, 0.036, 0.03);
      ball(to, m.dark, 0.138, 0.03, s * 0.064, 0.006, 0.03, 0.008);
      add(to, new T.CylinderGeometry(0.002, 0.002, 0.2), m.white, 0.13, -0.04, s * 0.14).rotation.x = 1.5;
    }
  };
  return { m, ball, tail, head };
}
/** Runs along +x with its paws at y = 0. */
export function runningCat(body, { bodyColor, faceColor, jointColor }) {
  const { m, ball, tail, head } = kit(bodyColor, faceColor, jointColor);
  const trunk = new T.Group(), face = new T.Group(), back = new T.Group();
  body.add(trunk.add(face, back));
  for (const [x, w, h] of [[0, 0.4, 0.15], [0.24, 0.18, 0.17], [-0.26, 0.17, 0.17]]) ball(trunk, m.coat, x, 0.01, 0, w, h, 0.147);
  ball(trunk, m.white, 0.33, -0.05, 0, 0.11, 0.11, 0.1);
  for (const x of [-0.2, -0.08, 0.04]) ball(trunk, m.dark, x, 0.04, 0, 0.022, 0.14, 0.15);
  face.position.set(0.46, 0.17, 0);
  back.position.set(-0.4, 0.06, 0);
  head(face);
  tail(back, [[0, 0, 0], [-0.16, 0.06, 0], [-0.28, 0.24, 0], [-0.24, 0.42, 0]]);
  const legs = [[0.27, -1, 0], [0.27, 1, 0.12], [-0.27, -1, 0.5], [-0.27, 1, 0.62]].map(([x, s, late]) => {
    const leg = new T.Group();
    leg.position.set(x, -0.04, s * 0.085);
    ball(leg, m.coat, 0, -0.17, 0, 0.055, 0.21, 0.05);
    ball(leg, m.white, 0.025, -0.36, 0, 0.065, 0.035, 0.045);
    return trunk.add(leg), [leg, late * Math.PI * 2];
  });
  return (distance, glance) => {
    const beat = (distance / 1.3) * Math.PI * 2;
    trunk.position.y = 0.435 + 0.035 * Math.sin(beat);
    trunk.rotation.z = 0.07 * Math.cos(beat);
    face.rotation.y = 1.25 * glance;
    back.rotation.set(0.25 * Math.sin(beat / 2), 0, 0.15 * Math.sin(beat));
    for (const [leg, late] of legs) leg.rotation.z = 0.75 * Math.sin(beat + late);
  };
}
/** Sits on the chair with its back to the player and looks along -z. */
export function sittingCat(body, { suitColor, skinColor, darkColor }) {
  const { m, ball, tail, head } = kit(suitColor, skinColor, darkColor);
  const neck = new T.Group(), face = new T.Group();
  body.position.y = 0.523;
  body.add(neck.add(face)); // the head stays the first child, a test looks at it
  neck.position.set(0, 0.62, -0.09);
  face.rotation.y = Math.PI / 2; // from +x to -z
  face.scale.setScalar(1.15);
  head(face);
  ball(body, m.coat, 0, 0.17, -0.02, 0.19, 0.18, 0.2);
  ball(body, m.coat, 0, 0.36, -0.06, 0.14, 0.25, 0.13);
  for (const y of [0.3, 0.38, 0.46]) ball(body, m.dark, 0, y, -0.055, 0.143, 0.016, 0.133);
  for (const s of [-1, 1]) ball(body, m.white, s * 0.07, 0.1, -0.2, 0.05, 0.1, 0.06);
  tail(body, [[0.12, 0.05, 0.02], [0.27, 0.03, -0.02], [0.33, -0.12, 0.02], [0.3, -0.3, 0.05]]);
  return (angle) => neck.rotation.set(0, angle, 0);
}
/** "Mee" goes up, "ow" goes down, while the mouth opens and closes. */
export function meow(ctx) {
  const rate = ctx.sampleRate, buffer = ctx.createBuffer(1, Math.round(rate * 0.8), rate);
  const out = buffer.getChannelData(0);
  for (let i = 0, turn = 0; i < out.length; i++) {
    const u = i / out.length, rise = Math.sin(Math.PI * Math.min(1, u * 1.25) ** 0.7);
    const pitch = 380 + 260 * rise, mouth = 700 + 1500 * rise;
    turn += (2 * Math.PI * pitch) / rate;
    for (let k = 1; k < 12; k++) out[i] += Math.sin(turn * k) * (0.15 / k + Math.exp(-(((k * pitch - mouth) / 500) ** 2)));
    out[i] *= 0.35 * Math.min(1, u * 12) * (1 - u) ** 0.6;
  }
  return buffer;
}
```

2. In `crawler.js` add `import { runningCat } from "./cat.js";` at the top and change `mannequin(body) ?? procedural(body)` to `mannequin(body) ?? runningCat(body, REMIX.crawler)`.
3. In `seated.js` add `import { sittingCat } from "./cat.js";` at the top and change `?? fallback(body)` to `?? sittingCat(body, REMIX.sitter)`. The old functions may stay.
4. In `sound.js` add `import { meow } from "./cat.js";` at the top, and after `clips.set("static", burst);` add `clips.set("crawl", meow(ctx));`. It plays each time the cat comes into view. (A file `private/crawl.mp3` would replace the meow, and `private/motion.bin` the cats. A clone has neither; if you made them, take them out.)
5. In `discharge.js` give the eye on the monitor a slit: change `smoothstep(.122,.138,r)` to `smoothstep(.122,.138,length(gaze*vec2(3.2,.75)))`.
6. In `remix.config.js` set the coat, once for each cat: `bodyColor` and `suitColor` to `0xd9822b`, `faceColor` and `skinColor` to `0xfff3df`, `jointColor` and `darkColor` to `0x5a2c14`. Set `lightStrength` to `2.5`, so the cat can be seen, `voice` to `"“Meow.”"` and `warning` to `"“Behind you. It is hungry.”"`. `faceColor` and `skinColor` paint the muzzle and paws, `jointColor` and `darkColor` the stripes and the nose, and `clothColor` is not used by the cat; change the comments there to match. No other line speaks of the crawler; the title and the first page are in `index.html`.

## Change the look, the sound and the levels

- **The first page**: `<title>`, `h1` and the text under it, and the camera labels are in `index.html`, with all of the styling. `startup.jpg` (960 x 600) is the still behind the loading bar: replace it with a picture of your remix (to leave the labels out, hide `aside` and `footer` in the browser first). Signs and papers are painted by `print`, `station` and `stamp` in `office.js` and `archives` in `records.js`; the number 0614 is there too.
- **Colors that sit in shaders**: night vision is the part `if(night>.5)` in `post.js`, with bloom, grain and the lens next to it. The cloud is `vec3(.55,.71,1.)` and the wet floor is in `water`, both in `storm.js`. Raindrops and trickles are in `rain.js`.
- **The light in the room is baked** for the furniture as it stands, in `anvil.bin`, `rain.bin`, `office.sh.bin`, `d7.sh.bin`, `desk.png`, `partition.png` and `floor.png`. Colors, small props and new creatures are fine without a new bake. If you move desks, old shadows stay behind; the README explains the bake, which needs Blender.
- **The errand**: the two stops, where to stand and what happens there are `stops` in `records.js`. Where one can walk is `open` in `floor.js`; new furniture must be added there. `guide.test.js` checks that a player reaches every goal. The start is `x = -0.68`, `z = 2.96` in `main.js`, twice: at the top and in `begin`.
- **The order of events** is `stage` in `main.js`: 0 the phone rings, 1 the call, 2 the crossing, 3 the dark, 4 the end.

## How the code is laid out

`main.js` holds input, walking, the stages and the frame loop. `office.js` builds the room, with `partitions.js`, `peripherals.js`, `surface.js` and `records.js`. `storm.js`, `rain.js`, `discharge.js` and `reflection.js` are the weather, `lighting.js` the baked light, `post.js` the camera look. `crawler.js`, `sightings.js`, `fear.js` and `seated.js` are the scares, `pickup.js` and `left-hand.js` the call. `guide.js` finds the way for the hints, `line.js` fades them, `assets.js` loads the packed data.

## Keep it working

- **Paths stay relative**: the game runs from a subfolder. Import files from code, or put them in `public/`. No requests to other servers, so no fonts, scripts or pictures from a CDN. No camera and no multiplayer server; the game uses neither.
- **Saves work** on the arcade: it keeps `localStorage` for each game and player. Wrap every use in `try`, as `main.js` does.
- **Phones**: the left thumb walks, the right thumb looks, and USE and NV are buttons. Look at your remix at 390 x 844 too.
- **Looks unused, is needed**: `motion.js` (returns nothing in a clone, so the shapes in code are used), `probes.json`, `window.OWA?.ready()` in `main.js` (tells the arcade that the game has loaded), and `prepare` in `post.js` (draws hidden things once, so that nothing stutters later). `bake-office.mjs`, `bake-cloud.mjs`, `bake.py`, `chair_pose.py` and `cycles.py` only make new baked files.
- **Shaders**: never write `pow` of a number that can go below zero; `shader-safety.test.js` finds that.

## Check your remix

1. `npm test` and `npm run build` pass.
2. `npx vite preview` prints an address. Open it (a browser of your own: start it with `--mute-audio`) and press Start shift. Look left at once: something slips away. Walk to the phone, press E, and after the call turn around to the right, not quite all the way: it crosses the aisle. Then the lights fail: press N, follow the line to Archives, take the file with E and carry it to D8. Half a minute after the power cut, walk up to the chair at D6 or D8 from behind to meet the one who sits there. Open the file at D8 and look down the aisle. Look away from the crawler, then cut the line at D7. The end is a page with "Signal lost". The browser console stays free of errors.
3. Everything that moves is quick and dark on purpose. For pictures, set these for a while: `crawler.crossingSpeed` 1, `crawler.crossingSeconds` 9 and `crawler.lightStrength` 4 for a slow crossing, and `sitter.waitSeconds` 1. Then put them back and build again: `npx vite preview` shows the last build.
4. For a script, use a small window: without a graphics card the game runs in slow motion, because one frame counts for 0.1 seconds at most. So count game time, not your own, and allow several minutes. Inside an `async` function in the page, this plays through the file handoff:

```js
const press = (code, type = "keydown") => dispatchEvent(new KeyboardEvent(type, { code }));
const frame = () => new Promise(requestAnimationFrame);
const hold = async (code, seconds) => { // seconds of game time
  press(code);
  for (let last = await frame(), now; seconds > 0; last = now) seconds -= Math.min(0.1, ((now = await frame()) - last) / 1000);
  press(code, "keyup");
};
const says = (text) => document.querySelector("#line").textContent.includes(text);
const until = async (text) => { while (!says(text)) await frame(); };
const moves = { AROUND: ["ArrowRight", 0.5], LEFT: ["ArrowLeft", 0.1], RIGHT: ["ArrowRight", 0.1], AHEAD: ["KeyW", 0.2] };
const go = async (text) => { // follows the hint at the bottom of the screen
  for (let word; !says(text); ) { // one step in ten is a random one, so it never circles for long
    word = Math.random() < 0.1 ? Object.keys(moves)[Math.floor(Math.random() * 4)] : Object.keys(moves).find(says);
    await (word ? hold(...moves[word]) : frame());
  }
};
press("Enter"); await go("ANSWER"); press("KeyE"); await until("Behind you"); // texts.answer, texts.warning
await hold("ArrowRight", 1.5); // no longer: it is gone for good if you turn past it. Now it crosses, take pictures
await until("NIGHT"); press("KeyN"); await go("TAKE"); press("KeyE"); await go("OPEN"); press("KeyE"); // the last line, then the hunt
```

   It does not meet the figure in the chair. To look at any creature in daylight, save this as `preview.html` at the root, open `http://localhost:5173/preview.html` under `npm run dev`, and delete it afterwards:

```html
<script type="module">
  import * as T from "three";
  import { runningCat, sittingCat } from "./cat.js";
  import { REMIX } from "./remix.config.js";
  const renderer = new T.WebGLRenderer(), scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 2, 0.1, 50);
  scene.background = new T.Color(0x39434a);
  const show = (x, make, config, ...pose) => { const body = new T.Group(); scene.add(body); make(body, config)(...pose); body.position.x = x; };
  show(-1, runningCat, REMIX.crawler, 0.7, 0); // metres run, glance
  show(0.3, sittingCat, REMIX.sitter, 0); show(1.2, sittingCat, REMIX.sitter, Math.PI); // from behind, and turned
  scene.add(new T.HemisphereLight(0xffffff, 0x777777, 4));
  camera.position.set(0, 1.2, 5); camera.lookAt(0, 0.6, 0);
  renderer.setSize(1000, 500); document.body.append(renderer.domElement); renderer.render(scene, camera);
</script>
```

5. Get the uploader outside the repository and let it check the build:

```bash
curl -o ../openwebarcade.mjs https://openwebarcade.com/cli/openwebarcade.mjs
node ../openwebarcade.mjs check dist
```

## Credit

`LICENSE` (MIT) and every copyright line stay as they are. `public/THREE-LICENSE.txt` stays in the build. The line "Built by Mergestorm" on the start screen (`#maker` in `index.html`) says who made the original game: please keep it. The credits in `README.md` stay; add your own name, or your user's, in a line of its own at the end of it. `openwebarcade.json` and `cover.jpg` belong to the original's page on the arcade: write your own title, texts, developer, links and contact, take out `asset_rights`, set `rights_confirmed` and `policy_confirmed` to `false` until the person who publishes has confirmed both, and make your own cover (16:10, like `startup.jpg`). The voice, the recorded effects and the Mixamo figure that the original's page names are not in this repository, so your remix does not contain them.
