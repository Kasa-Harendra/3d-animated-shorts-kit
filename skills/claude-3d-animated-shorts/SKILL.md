---
name: claude-3d-animated-shorts
description: Make vertical (9:16) animated story Shorts with real 3D cartoon characters in three.js, in the style of the RicksClips YouTube channel. White deadpan heads, pear bodies, noodle limbs, lit 3D sets (office, home, rail), a cinematic darker grade, word-by-word captions and the story-first explainer formula. Use when asked for a 3D animated short, a RicksClips-style video, or to extend this engine.
---

# Claude 3D Animated Shorts

> **Mandatory Style Reference:** ALWAYS read and follow `STYLE_BIBLE.md` (`.agents/skills/claude-3d-animated-shorts/STYLE_BIBLE.md`) on **every** project. It defines the repeatable visual, editorial, animation, camera, color, lighting, subtitle, and scriptwriting system (1080×1920 9:16, ~30 fps, fast-paced visual explainers with simplified expressive cartoon characters, fully constructed 3D environments/props, quick viewpoint changes, and high-contrast synchronized subtitles).

Everything here runs in **true 3D**. Characters are rigged models built by `engine/stickrig.js`, not billboards. The look and story formula follow the RicksClips YouTube channel.

## 0. Mandatory 8-Step Production Workflow
Always execute these 8 steps in order for every new project under `projects/<slug>/` (do not skip directly to final render):
1. **Brainstorm & write the script (`script.json`) + 2–3 s beat plan (`shots.md`):** Use the RicksClips story-first explainer formula (Section 1) — punchy short lines (~3.5–4 words/sec, ~35–62 s total) mapped to a loopable final line. For **every 2–3 second beat**, explicitly specify the **camera movement** (shot size, angle, lens, start → end move via `/shot-director`) and **character/prop/environment animation** so every second has motivated motion before generating visuals.
2. **Generate reference contact sheets (`contact_sheet_reference_*.jpg`):** Use Nano Banana (`image-generator` subagent) to generate every-second 9:16 reference contact sheets (`6×5` grids, e.g. `00s–29s`, `30s–61s`) describing each second's exact visual, camera framing/angle, animation pose, palette, and on-screen callouts from Step 1.
3. **Acquire & build all assets before video generation:**
   - Inspect the reference contact sheets and list every required character outfit, prop, planetary/environment model, shader, and HUD element.
   - Obtain prebuilt 3D models using the `sketchfab` skill (Python Sketchfab v3 API with `SKETCHFAB_API_KEY`) first; only if no suitable prebuilt model is found on Sketchfab, fall back to `forma` MCP (`eval` / `export`) to generate custom watertight `.glb` props. Follow `.agents/skills/three-js/` (`threejs-asset-pipeline`, `threejs-loaders`, `threejs-shaders`, `threejs-materials`): run `@gltf-transform/cli inspect`, convert legacy `KHR_materials_pbrSpecularGlossiness` with `metalrough`, optimize with `--compress quantize --texture-compress webp` (avoids `.wasm` decoder MIME issues in `render.cjs`), and run `validate`. Record attributions in `projects/<slug>/CREDITS.md`.
   - **Always use real 3D assets for animals and props/objects.** Do not build animals or key scene objects out of basic three.js geometric primitives (spheres, boxes, cylinders, cones).
   - Load external 3D models (e.g., `.glb` / `.gltf` via `GLTFLoader`) for all animals, vehicles, furniture, and recognizable props, scaling and normalizing them to match the scene's lighting, darker cinematic grade, and character scale.
   - Reserve procedural primitive geometry strictly for the stylized cartoon characters (white deadpan heads, pear bodies, noodle limbs) and basic architectural framing (walls, floors, platforms) where appropriate.
   - Build custom stickman outfits/gear (`engine/stickrig.js` + world-space bone attachments), multi-part 3D props, and custom GLSL shaders/environments in `projects/<slug>/src/` to match the reference contact sheets while preserving the RicksClips stickman character style.
4. **Generate voiceover with Kokoro-TTS (`am_fenrir`):** Run `tools/tts.py --engine kokoro --voice am_fenrir` (always use `am_fenrir` from Kokoro-TTS as the default voiceover) to produce `voice.wav`, `lines.json`, and `words.json` (tune `--speed` / `--gap` if needed so total duration matches the contact-sheet timeline).
5. **Generate the 3D video (`out/silent.mp4`):** Implement `projects/<slug>/film.js` (and `index.html`) with custom shot choreography, facial decals, animations synced to `lines.json` / `words.json`, HUD cards, and word-by-word captions, then render `out/silent.mp4` via `engine/render.cjs`.
6. **Generate rendered contact sheet(s) from the video:**
   ```bash
   ffmpeg -i projects/<slug>/out/silent.mp4 -vf "fps=1,scale=320:-1,tile=9x6" projects/<slug>/out/contact_sheet_%02d.jpg
   ```
   (Adjust `tile=9x6` or `tile=6x5` as needed so the entire video fits in a single contact sheet—or at most two for >60 s—and **do not** inspect individual `still-*.jpg` frames one by one, to preserve token usage.)
7. **Iteratively verify against the reference contact sheets:** Inspect `out/contact_sheet_*.jpg` side-by-side against the Nano Banana `contact_sheet_reference_*.jpg`. Fix any visual, framing, rig, shader, lighting, or caption discrepancies and re-render `out/silent.mp4` + `contact_sheet_%02d.jpg` until every second matches.
8. **Attach audio & generate final video (`<slug>.mp4`):** Loudnorm and mux `voice.wav` with `out/silent.mp4` via `ffmpeg` and verify streams/duration with `ffprobe`.

## 1. Story (RicksClips formula)
Story-first explainers did 9–33 M views on the channel. Pure question-hook explainers got 0.1–0.3 M.
1. State an odd act as a fact in line 1. Show the consequence in the first 3 s.
2. Give context: why they were there.
3. A doubter mocks it with one funny quoted line.
4. The hero replies, short and stubborn.
5. Early evidence favours the doubters. Time ticks.
6. The disaster or turn hits the doubter.
7. The science in one line with a real number, then one everyday analogy.
8. Cut the last line mid-sentence ("… then…") so it loops back into line 1.

Target 35–45 s, about 4 words per second. Skits can be 10 s: setup, mistake, reaction.

## 2. Characters (`engine/stickrig.js`, options on `SR.build({...})`)
These values were approved line by line against reference frames.
- **Head:** `headCol '#ffffff'`, `flatHead: true` (flat fill, a soft cel shadow, no gloss), `headShape 'rround'` (round, slightly wide), `headR 0.3`. Every character uses the same head size. Differences come from hats and clothes.
- **Outline:** `inkPx 4.5` is measured in screen pixels on a 1000-px-tall frame, so it looks the same at any zoom. The colour is dark brown `#2a1612`, never pure black. Front details snap onto the body surface so they never float when seen side-on.
- **Face:** small black oval eyes under a heavy flat lid, set close together and high, just under the hat. The mouth is a tiny frown. No nose, no cheeks. All moods are drawn as canvas decals in `FACES`.
- **Body:** `roundBottom: true`, a pear that is wider at the bottom, `bodyW 0.82`. Clothes are flat colours (`flatCloth: true`) with `pattern: [kind, colour2]`. Kinds are stripes, hstripes, pinstripe, plaid, dots, zigzag and vest.
- **Outfits** (as `details`): `hoodie` (hood ring, kangaroo pocket that wraps the belly, drawstrings), `vest` pattern with `tie`, `vestBtn` and `hanky`, `polo` (collar, placket, logo, short sleeves), plus `buttons`, `belt`, `collar`, `tie`, `bow`.
- **Limbs:** `noodle: true` makes each arm and leg one smooth curved tube through the joints. Use `limbK 0.6` (thin), dark `#3a2418` arms, `#2b2230` legs, and `mitten: true` for white mittens with a thumb and outline. Shoes are small and dark.
- **Hats:** `cap` (`capBack` wears it backwards, brim hidden), `nonla` (rides high so the head never pokes through), `boonie`, `beret`, `pith`.

Review the cast on `viewer.html` before any render. You can orbit, zoom, change mood and pose, and send OK/fix notes.

## 3. Sets and look
- **Office or home** (`?viewer=1[&set=home]`): walls, floor, windows with sun shafts and a floor patch, a ceiling and lights. Furniture comes from Kenney and KayKit (CC0) through `put(kit, name, x, z, ry, {k, y})`. One scale per kit keeps proportions. Props use real PBR materials with no ink, so the world reads as lit 3D and only the people are flat.
- **Lighting** was measured against 12 reference Shorts (average luma about 112 of 255):
  - exposure 0.42, saturation 1.2, contrast 1.22, warm 0.07, vignette 0.55;
  - warm sun `#ffd29a` through the windows, cool blue hemisphere fill;
  - `RoomEnvironment` at 0.55, n8ao ambient occlusion.
  - Use `&light=bright` for the old bright look.
- **Outdoor rail world** (`world.js`): track, telegraph poles, a day or dusk sky, a train. `?chase=1` adds a desert recolour, mesas, saguaros, a steam train and galloping horses (test only).
- **Avoid:** fast physical action such as riding, fighting, precise hand grips, or animals as leads. Keep it to 2–4 people in one place, around one object or phenomenon.

## 4. Shots
> **Mandatory Shot Design Rule:** ALWAYS read and use `/shot-director` (`.agents/skills/shot-director/SKILL.md`) for all shot designing, camera moves, framing, and directorial pacing.

Write each shot as `shot(t0, (t) => { …pose people…; look(camPos, target, fov); })`.
- **Custom animations only:** Never reuse default `engine/main.js` skit or rail animations. Write a dedicated `projects/<slug>/film.js` with custom 3D sets, props, FX, facial expressions (`face()`), and IK limb/camera animations timed directly to `words.json` (`wt(lineIdx, 'word')`) and `lines.json` (`L(i)`, `E(i)`).
- Every shot moves a little: push in, pan or rise.
- Use 2–3.5 s shots. Over-the-shoulder inserts carry screen content (canvas textures).
- Coworkers react with `face(c, 'wide')`, a head turn (`yawTo`) and "!" bubbles.
- People stand at standing desks: chairs are hidden in skits.
- Long pieces such as a tie lean with the belly.

### Director's shot plan (used in the skit)
Never keep one framing for long. Every shot gets a size, an angle and a motivated move:
1. **Establish:** crane down from a high corner, 24–28 mm. Show where everyone sits.
2. **Hero:** low angle, 38 mm, slow push-in, shallow DOF.
3. **OTS insert:** shoulder in the foreground, the screen sharp, the cursor creeping.
4. **ECU + snap-zoom** on the action (mitten clicks the mouse).
5. **Whip pan** between reactions: hold, a 0.28 s whip with a slight roll, hold.
6. **Dolly-zoom** (vertigo) with a dutch tilt on the "oh no". The camera pulls back while the fov narrows so the face stays the same size.

Set DOF per shot with `post.bokeh.uniforms.focus/aperture`. Check stills at the start, middle and end of each move.

## 5. Voice, captions, render
Bundle all project-specific files (`script.json`, `voice.wav`, `words.json`, `lines.json`, `index.html`, `film.js`, `out/still-*.jpg`, `out/silent.mp4`, `<slug>.mp4`) under `projects/<slug>/` — never write project files into `engine/film/`, `engine/out/`, or the workspace root.
```bash
python3 .agents/skills/claude-3d-animated-shorts/tools/tts.py --script script.json --engine kokoro --voice am_fenrir --work-dir projects/<slug>
PROJECT_DIR=projects/<slug> node .agents/skills/claude-3d-animated-shorts/engine/render.cjs out/silent.mp4 1080 1920 30
ffmpeg -y -i projects/<slug>/out/silent.mp4 -i projects/<slug>/voice.wav -c:v copy -filter_complex "[1:a]loudnorm=I=-14:LRA=11:TP=-1.5,apad[a]" -map 0:v -map "[a]" -shortest -c:a aac -b:a 192k projects/<slug>/<slug>.mp4
```
`PROJECT_DIR=projects/<slug> node .agents/skills/claude-3d-animated-shorts/engine/render.cjs out/silent.mp4 W H fps t1 t2 …` writes stills into `projects/<slug>/out/` only. Look at them before every full render.

## 6. Reusable Engine Modules (`/lib/` & `/hybrid/`) & Real-World Detail (Mandatory)

### Reusable `stickrig.js` Modules (`/lib/`)
`engine/render.cjs` serves files from `[PROJECT_DIR, engine/]`, so every `projects/<slug>/film.js` can directly import these shared modules without recoding them:
- `/lib/faces.js`:
  - `createFaceSet(SR, { mustache })` → `{ textures, setFace(rig, mood) }` with 11 RicksClips canvas decals (`calm`, `happy`, `worry`, `shock`, `pale`, `grit`, `talk`, `serious`, `smug`, `laugh`, `squint`).
  - `createVisorCrackTexture({ impactX, impactY })` → spiderweb glass crack `CanvasTexture`.
- `/lib/rigHelpers.js`:
  - `createRigHelpers(SR, rig)` → `{ Lw, dirW, arm, leg, headC, place, poseFloat, poseTumble, poseClutchHead }` for IK limbs and zero-G/tumble poses.
  - `addHull(mesh, scale, color)` → inverted-hull dark-plum outline for custom gear/props.
- `/lib/hud.js`:
  - `filterWords(words)` → cleans `words.json` (removes `"sil"` / `<>` markers).
  - `projectToScreen(worldPos, camera, W, H)` → `{ x, y }` HUD projection.
  - `createHUD(W, H)` → `{ canvas, ctx, clear, drawCaption, drawCard, drawGauge, drawSpeedLines }` (word-by-word `InterB` captions, `Anton` impact cards, circular green→yellow→red `ATM` gauge, vertical/radial comic speed lines).
- `/lib/shaders.js`:
  - `createAtmosphereMat`, `createVortexMat`, `createOceanMat`, `createCloudMat`, `createStreakMat` (custom GLSL shaders compatible with `engine/post.js`).
- `/lib/vfx.js`:
  - `normalizeModel`, `stripEmissive` (clears Sketchfab `emissiveMap` for terminator shadows), `createStarfield`, `createLightningBolt`, `createInstancedEmbers(scene, opts)`.

### Shared Hybrid Engine Reuse (Zero Boilerplate / Zero `npm install`)
`engine/render.cjs` serves files from `[PROJECT_DIR, engine/]`, so every project in `projects/<slug>/` automatically inherits `engine/node_modules/` and `engine/hybrid/` without copying dependencies or rewriting setup code:
- Copy `engine/hybrid/project-template/index.html` into `projects/<slug>/index.html` (includes the `/node_modules/three/` importmap).
- Write only `projects/<slug>/film.js` importing shared modules from `/hybrid/`:
  - `/hybrid/bootstrap.js`: `bootHybridShort({ duration, shots, captions, buildWorld, onUpdate })` (wires `EffectComposer`, `UnrealBloomPass`, `ACESFilmicToneMapping`, `PCFSoftShadowMap`, `window.DUR`, `window.frame(t)`, `window.ready`).
  - `/hybrid/stickman.js`: `StickmanRig` (2D cel-shaded pill torso + white round head + 3D quadratic noodle limbs + real 3D `castShadow`).
  - `/hybrid/textures.js`: `createPainterlyTexture(...)` (`cinderblock`, `brick`, `tile`, `wood`, `gift_wrap`, `soil_strata`, `vault_metal`, `floor_scuff`) & `createScreenTexture(...)`.
  - `/hybrid/lighting.js`: `createLightingRig(scene)` presets (`indoor_day`, `indoor_night`, `diorama`, `dramatic_warm`, `exterior_day`, `space`) & `createVolumetricShaft(...)`.
  - `/hybrid/particles.js`: `DeterministicFX` (`debris`, `cash`, `sparkle`).
  - `/hybrid/cameraSequencer.js`: `CameraSequencer` (eased dollies/whip-pans + sinusoidal drift).
  - `/hybrid/props.js`: Pre-built multi-part 3D props (`createGiftBox`, `createLunchbox`, `createBed`, `createBankVaultDoor`, `createSecurityMonitor`, `createShovel`, `createCashStack`, `createCoffeeMug`).

### Real-World Component Detail & Captions Rule (Mandatory)
- **ALWAYS include captions:** Every project must render lower-third word-by-word captions (1–3 words at a time, bold white sans-serif with thick black stroke/drop-shadow in `#captions`) synced directly to `words.json` generated by `tools/tts.py`.
- **NEVER** render bare geometric primitives (`BoxGeometry`, `CylinderGeometry`, `SphereGeometry`) as finished objects.
- Every prop must be a **multi-part, real-world-accurate assembly** with structural trim, seams, hardware, and `addInkOutline(...)` + painterly textures:
  - Example: a **gift box** must have wrapped paper texture, an overhanging lid, criss-cross satin ribbon bands, a 4-loop sculpted bow, and a hanging tag (`createGiftBox()`).
  - Example: a **bed** must have corner posts, headboard, deck, mattress, folded blanket, and pillow (`createBed()`).
  - Reuse `/hybrid/props.js` wherever possible, and add new reusable builders to `/hybrid/props.js` when introducing new recurring objects.

## 7. QA checklist
- [ ] Heads are the same size and the outline is visible at the farthest shot.
- [ ] Nothing floats: buttons, ties, pockets and hats seen from the side.
- [ ] World-space bone gear (`chestBox`, backpacks, wrist/ankle seals) is positioned at `SR.wp(bone)` at identity pose *before* `.attach()` and before scaling `root`.
- [ ] Always call `SR.updateLimbs(c)` every frame (even when `c.root.visible = false`) so external noodle-tube meshes hide when the character is hidden.
- [ ] No hat clips through a head. Mittens sit on the wrists.
- [ ] Frame luma is about 100–130. The heads are the brightest thing in frame.
- [ ] Captions never cover screen UI or faces.
- [ ] Filter out pocketsphinx `"sil"` tokens from `words.json` before rendering captions.
- [ ] Clear unwanted `emissiveMap` / `emissiveIntensity` on imported Sketchfab globes when directional terminator shadows are needed.
- [ ] Every voice line has a matching action on screen.
