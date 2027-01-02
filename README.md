# Rain Department

**[Play it in your browser](https://rain-department.openwebarcade.com)** · [Open Web Arcade listing](https://openwebarcade.com/games/rain-department)

A short, playable first-person horror opening. One cubicle in the records office has its own weather. Answer the ringing desk phone at D7. When the power fails, use night vision to follow a side aisle to Archives. Take file 0614 beside the cooler and open it at D8 with E or USE. The line at the bottom names the goal, the way round the desks and the distance. It goes quiet between the call and the power cut, while something crosses the office.

Open Web Arcade features Rain Department in its list of [open-source horror games you can play in a browser](https://openwebarcade.com/collections/open-source-horror-games).

![Rain and runoff at D7](cover.jpg)

Press Start shift, then use WASD to move, hold Shift to run, toggle night vision with N, look with the mouse or arrows, press Esc to release the cursor, and press E to answer. On touchscreens, drag on the left to walk (farther to run), swipe on the right to look and tap USE to answer or NV for night vision. Sound starts with the shift. Press M or tap the sound label to turn it off. Contains lightning and a sudden scare.

## Remix it

Want the crawler to be a cat, or a faster walk through harder rain? [`REMIX.md`](REMIX.md) is a short guide for you or your AI agent: how the game is built, and which file holds what. The fun numbers, colors and words are in `remix.config.js`. Publish your version at [openwebarcade.com/games/rain-department/remix](https://openwebarcade.com/games/rain-department/remix).

## Local development

Use Node.js 22.12+ and a WebGL 2 browser with floating point render targets.

```sh
npm ci
npm run dev
```

Run `npm run build` to produce the Open Web Arcade build in `dist/`. Preview with `npx vite preview`. Both npm commands for development and builds run `pack.mjs` first. It prepares losslessly compressed weather and office data under `.generated/`. Restart the development server after rebaking data. Serve the entire build over HTTP with the binary files as static bytes. The browser decompresses them using DecompressionStream. Startup shows a still until the first rendered frame, with progress and a retry option for interrupted downloads.

## Rendering

- `office.js` builds instanced office props and paints the textures and forms on canvases.
- `lighting.js` loads two overlapping Three.js r187 WebGL light probe grids. The higher priority 20 × 12 × 20 D7 volume replaces the 24 × 6 × 24 office grid inside the cubicle. Both contain Blender Cycles diffuse lighting sampled in 14 directions at each cell center and projected onto nine RGB spherical harmonics coefficients.
- `storm.js` marches a precomputed density and light volume, adds animated erosion and electrical discharges, and distorts a planar reflection with expanding ripples.
- `rain.js` uses a height field from the actual office meshes to terminate drops and launch spray. `post.js` resolves multisampled HDR color before filtering bloom and applying the lens.
- `main.js` handles input, motion, the phone sequence, dynamic lighting and generated sound.

### Rebuilding the lighting and weather

The runtime data is checked in. After changing geometry or lights, run the following from the repository root with Blender 4.4 on your PATH.

```sh
node bake-office.mjs --cycles
blender -b --factory-startup --python-exit-code 1 -P cycles.py
node bake-office.mjs
node bake-cloud.mjs
node --test
```

The first command writes intermediate geometry and lamps under the ignored `private/` directory. Cycles bakes the two half-float `.sh.bin` atlases. The separate CPU ray tracer produces the red visibility and green illumination channels in the three surface maps and the millimeter rain receiver field. Pass `desk`, `floor`, `partition` or `rain` to `bake-office.mjs` to rebuild one of them.

Inspired by [Jav's indoor rain demonstration](https://x.com/javpixel_art/status/2134441578907271470). The office furnishings, weather effects and procedural sound layers are generated locally. The cover is a frame from the game.

The source code and original procedural assets are MIT licensed. Three.js is distributed under [its own MIT notice](public/THREE-LICENSE.txt).

## Phone and sound

The D7 receiver, gloved hand and coiled lead animate for just under four seconds. M enables audio. The arcade release adds [ElevenLabs](https://elevenlabs.io/sound-effects/game) effects and a filtered voice performance outside the MIT code license. Public builds retain the procedural rain, phone ring, sighting tone and subtitles. To use your own recordings, put room, snap, impact, breath, crawl, lift, line and slam MP3 files in private/ with lowercase names. The room loops and the line should last about 2.1 seconds.

The blue channel of each receiver map stores the square root of occlusion-tested irradiance from 16 samples along the monitor discharge. The renderer squares this value and scales it by the strike envelope. Static Cycles probe data stays independent of transient effects.

## Alternate mannequin performance

A fresh clone uses an articulated mannequin with procedural inverse kinematics. The arcade release uses Adobe Mixamo's Mannequin with the Crawling animation, darkened and reshaped for this scene. [Adobe’s Mixamo terms](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) allow royalty-free use in games. The Adobe content is outside the MIT license and is excluded from this repository.

To build that version, export the 55-frame forward hands-and-knees Crawling animation on Mannequin from [Mixamo](https://www.mixamo.com/) as binary FBX with skin, 30 fps, no key reduction, and In Place unchecked. Use Blender 4.4 to prepare the poses before starting Vite.

```sh
blender -b --factory-startup --python-exit-code 1 -P bake.py -- /path/to/Crawling.fbx
blender -b --factory-startup --python-exit-code 1 -P chair_pose.py -- /path/to/Crawling.fbx
npm run build
```

The build embeds the local motion in the game. Keep the FBX and generated private directory out of source control.

## File 0614 encounters

Taking the archive file triggers a single distressed witness. For the private build, put the ElevenLabs effects in `private/sob.mp3` and `private/shriek.mp3`. Use the Mixamo Fitness Grandma rig with skin. The runtime identifies each hand in the arms-down frame and interpolates the six baked poses on separate timings. The second cry fades into a held breath before the scream rises at 12.4 seconds. Seeing her and turning fully away in the archive aisle can change where she stands once per shift.

The D8 terminal identifies the missing unit when the file is returned. The last call comes from that same extension after the line is cut at D7. Both terminals share a phosphor texture and one local light with the bodycam replay. The HUD meter reads the game mix only.

```sh
mkdir -p private
blender -b --factory-startup --python-exit-code 1 -P witness_pose.py -- /path/to/granny-skate.fbx
npm run build
```

The figure and voice clips are optional private assets. Returning the file to D8 enables pursuit even in public builds. Turning away or breaking sight behind cover cancels a chase. Capture restores the player at D8 with the file already returned.

## Low light and water

The floor uses [Dirty Carpet by Rohit Seervi](https://polyhaven.com/a/dirty_carpet), released under [CC0](https://polyhaven.com/license). The three original 2048 × 2048 maps and their source checksums live in [carpet/](carpet/scan.json). Phones and tablets load 1024 × 1024 copies from `carpet/phone/`, made from the same originals: 0.95 MB instead of 12.8 MB. Each tile spans 60 cm. The renderer uses the linearized diffuse image for pile variation over the original blue-gray floor, the OpenGL normal for the camera beam and the packed occlusion and roughness channels for the pile response. Static lighting geometry and the average Cycles floor color stay unchanged. The blackout cuts the overhead term in the floor shader. Moving feet displace the reflected image and its highlights.

The archive monitor stores one crop of the rendered office in a GPU texture during the shift. It never accesses the device camera or writes a recording to disk. The image clears on replay. In a public build without a witness it shows the pursuit instead.
