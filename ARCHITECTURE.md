# Architecture · v1.0.2

This release extends the tagged v1.0.1 TypeScript project. The ledger, controller, water integrator and contact rules are retained. Three.js renders the chamber, Rapier runs collisions and rigid bodies in WebAssembly, and Vite exports one offline HTML including styles, fonts, shaders, textures, code, WASM and third-party notices.

## Modules

| Responsibility | File |
| --- | --- |
| Boot, input routing, session transitions, disposal | src/main.ts |
| Normalized movement, camera and key state | src/input.ts |
| Static geometry bounds, positions, stage and target identifiers | src/layout.ts |
| Chapter entry transforms, elevation, footprints | src/routes.ts |
| Village, neighboring views and architectural geometry | src/district.ts, src/village.ts, src/landscape.ts |
| Escapement, anchor overlap and spring recovery | src/paradox.ts |
| Echo positions, discovery mask and checkpoint validation | src/story.ts |
| Clock faces, machinery, approach ramp, vault and echo markers | src/tower.ts |
| Graphics presets and resolution control | src/quality.ts |
| Rolling interval and simulation samples | src/metrics.ts |
| Progressive hints from current puzzle state | src/guide.ts |
| Stream surfaces and foam | src/water.ts |
| Fixed clock and per-receiver credit ledger | src/time.ts |
| Rapier capsule, gate and walls, rigid bodies and plate contacts | src/physics.ts |
| Water parcels, impulse, drum inertia and clutch transmission | src/mill.ts |
| Stage objectives, interaction validation, progression | src/puzzle.ts |
| WebGL renderer, camera, volume targeting, shared stage scene | src/view.ts |
| Procedural art, materials and batching | src/art.ts, src/room.ts |
| Original relic and gear lift, new stone and mill assemblies | src/machines.ts, src/assemblies.ts |
| Short GLSL refraction pulse | src/ripple.ts |
| Menu, status, settings and aim guidance | index.html, src/style.css, src/hud.ts, src/settings.ts, src/focus.ts |
| Film timing, spring figure and light shafts | src/cinema.ts, src/child.ts, src/light.ts |
| Shared active-object particle buffer | src/filaments.ts |
| Sound synthesis, panning, attenuation | src/audio.ts, src/stereo.ts |

## One clock, independent allocations

The simulation runs at 60 Hz. Key transitions and animation frames advance the same elapsed-time accumulator. Pause ignores elapsed wall time until resume. Quarter-second selections correspond to 15 ticks. UI formatting does not feed back into the simulation.

Within each stage the invariant is

```text
source + player + sum(queued ticks + spent ticks by receiver) + final commitment
    = entry balance + stage supply
0 <= player <= 600 ticks
0 <= gate motor credit + gate motor spent <= 360 ticks
```

An accepted transfer subtracts from the tank before adding to one receiver. Key auto-repeat is ignored. Repeated explicit presses can extend a receiver only when the selected amount is affordable. A tick moves one credit to spent for every active receiver. Stage entry carries only the previous tank balance and creates exactly one new stage supply. There is no path back to collect an earlier source. Retry reconstructs the stage from its original entry balance, never from the current balance. Full restart rebuilds stage I with zero held time.

## Recovery and commitment

C runs the simulation to the event time before returning the smaller of queued credit and free reservoir capacity. All accounting uses integer ticks. Returning time never rewrites spent ticks. A fully drained body becomes fixed immediately. Overflow stays on its receiver and continues to count down while active. A locked vault spring is mechanically stalled and retains its remaining credit. The first gate is deliberately excluded. Its finite six-second allocation and one-way ratchet remain intact. The player may carry individual ticks after recovery. New Q allocations still use quarter-second increments outside the first chamber. HUD rounding is presentational.

At the final decision, the play loop is stopped. The selected route receives the entire player balance plus any outstanding machine credit in one commit. Unextracted supply stays in the relic and elapsed time stays spent. Neither choice increases the spendable pool. Ordinary time in the restoration sequence is the outside world's clock. No additional activation credit is minted.

## Rigid bodies and release

A frozen weight has a fixed Rapier rigid body and a solid collider. A zero-to-positive credit transition converts the same body to dynamic, restoring linear and angular velocity. The transform stays on the body. Gravity is 9.81 m/s². After the final funded physics step, both velocities are captured before returning to fixed. No global gravity or time scaling is used. A body with zero credit can deflect a live one without moving or banking an impulse. Continuous collision detection is enabled on the temporal bodies.

The floor and gate use the original standing capsule controller. The plate test requires solver contact and a projected center within the plate radius. The crown plate additionally checks mass. The square stop is a deflector and cannot close a latch. The three-dimensional contact solver determines landing position. A successful latch releases a two-second mechanical lift with prescribed travel.

## The mill

The brake weight must physically close its plate. A running stream then integrates 72 recycled parcels under gravity. Momentum at the paddle lip adds angular speed to a damped drum. The 80 smaller splash beads are visual. Clutch engagement raises load and transmits angular displacement to the shaft. The gate fraction is shaft rotation divided by one turn, clamped to one. Without water the stream and rotor retain their state. A running clutch still spends credit if the stream stops. Gear, belt and pulley meshes follow the calculated angles. The mill uses a simplified rotational model, without fluid pressure, rope elasticity or per-tooth collision constraints.

## Crossing the gates

The five chapters each use a local coordinate system. On crossing an open gate at z below −4.29 m, the controller retains its facing, held keys and lateral offset from the gate center. The new coordinates are x − 1.56, z + 26 at the first gate and x − 1.56, z + 16 at the second. The next scene is already drawn beyond the door with the opposite transform. The reverse face closes when the previous world is released. Chapter III continues to z below −10, where the far view is replaced with the playable tower approach at x − 1.56 and z + 23.5. Camera elevation follows the timber ramp. Chapter IV opens an upper vault with a brief fade and a fresh entry pose. Chapter V ends through the relay. The access lanes, platforms, outside rails, drive housings and central plinth have separate collision proxies.

The lane descends 2.2 m over 8 horizontal meters. The eye and paving use the same elevation function. The Rapier walking surface is flat underneath, with tall footprint colliders for walls, houses, shrine, table and railings. The original central floor is preserved to keep contact tolerances and trajectories consistent. Ground movement is planar. Debris, flags and some small props have no collision proxies. The original moving stones remain solid.

## Tower simulation

The pendulum has a four-second period. Its angle in radians is 0.69 × cos(π × funded elapsed seconds / 2). The lock advances a tooth per powered flywheel tick when the angle lies within 0.35 radians of vertical. Sixty teeth lift the door. The bob can be frozen in alignment or allowed to pass through the fork repeatedly. Rotation, dial and gate feedback read these states.

The final hammer has an initial horizontal velocity of 2.85 m/s and a radius of 0.34 m. A Rapier contact with the seal enables the drive. The anchor ratchet advances only on ticks paid for by both the flywheel and anchor gear. It needs 90 coupled ticks. The last tooth requires at least 60 unspent flywheel ticks after that step. The pawl then holds the spring while the anchors run down. Recovering at least 60 of those captured ticks enables the choice. A partial attempt can be topped up. T resets the whole attempt if resources run out.

## Persistence and presentation states

The journal stores one chapter entry with an integer discovery bitmask, carried balance, prior play ticks and retry count. An echo updates the bitmask without copying the current physical state. A retry rebuilds the encounter from its original entry balance. Local preferences include quality, mute, FPS visibility, master volume, sensitivity, gameplay field of view, text size, first chamber guidance and motion reduction. Settings apply at boot. Invalid records fall back to defaults. Storage exceptions are caught and the game remains playable. The save has no multiplayer concurrency control.

Gameplay ticks measure foreground simulation time, including exploration and failed attempts during the current run. The timer excludes title, pause, choice and cinematic time. A reload restores the time and retries at the saved entry. The choice stops play and releases pointer lock. The engine renders a 12.5-second sequence across the clock, street and spring. Restore advances mechanical hands, drops leaves, deforms cloth and advances the spring shader with the returning ambience. Preserve keeps the clock, flags and flow still and cools the lighting. Both return to a replay menu.

## Presentation and lifecycle

The chamber modules reuse the same mesh batches, materials, textures and lighting. Only the relevant assemblies are visible. The plate and mill layouts have their own collision worlds. Crossing a gate replaces and frees the old Rapier world. Stage retry removes the previous stone bodies and clears contact history. Scene resources are reused across restarts and disposed on permanent page exit. The shadow map refreshes at stage entry. Moving weights use projected contact shading. Two continuous transparent mesh sections share the water ledger's spent time. GLSL displaces the sheet and shades the ripples, highlights and foam. Instanced droplets follow the water parcels and splash phase. The village spring has no target and its phase is held until restoration. The distortion shader copies the framebuffer during a short activation or refreeze pulse and releases the previous texture when the buffer size changes.

Each building has a detailed batch and a simpler silhouette, with switch distances of 9, 14 and 20 m and a half-meter margin to prevent flicker. Shared procedural plaster, paving and cloth maps combine with seeded color and UV changes. Batching by material, instanced poplar leaves, belt links and spray keep repeated geometry cheap. The same directional light uses a cached shadow map on Medium and High. Contact gradients ground the shrine and props. The sky follows the camera. Hemispheric fill and an environment map approximate bounced light. Amber glows use additive sprites.

| Setting | Pixel ratio cap | Width cap | Minimum scale | Shadow map |
| --- | ---: | ---: | ---: | --- |
| Low | 0.74 | 880 | 48% | Off, diffuse shading on opaque standard materials |
| Medium | 1.12 | 1480 | 62% | 1024 |
| High | 1.60 | 2160 | 75% | 2048 |

Height is capped at 75% of the width budget. The canvas uses the smallest of the caps and the device ratio. Repeating the same dimensions and pixel ratio skips reallocation. A second multiplier steps down by 0.13 after two slow windows under 38 FPS and up after five above 56 FPS. Each window spans at least 900 ms. HUD text remains at display resolution. The F meter reports animation callbacks per elapsed second during play.

## Film, guidance and cost controls

New Game enters an introductory state. Continue and replays go directly into play. The 31-second opening and the 13.00-second Restore and 14.55-second Preserve endings use chapter-local cameras and a separate presentation clock. Film time never touches the ledger. Frames cut at a short dip to black. The first view and the ending use the village scene and the same figure. Its sleeve rotates around a shoulder pivot. The cup follows its arc only after contact. In preservation, the flowing-water clock and shoulder stay at the original pose.

The renderer uses a baked seam tint, hammered brass albedo, shared bump textures, transparent light planes and contact gradients. Tiny rings and cylinders have fewer facets. Active particles occupy one reusable buffer with capacity for 72 vertices per receiver. The renderer submits 54 per active receiver and uploads only the used part. The Low path skips those trails and the extra light planes. The title requests a render at most 24 times per second while idle. Gameplay still renders on animation frames. Single-step drawing-buffer resizing keeps CSS layout independent of the internal pixel count.

The hint selector reads puzzle state. It maps a suggested receiver to the same point for the directional marker and the sound source. The camera projects the marker and clamps off-screen points to a safe region. The aim ray and reach constraints still determine actual interactions.

## Dialogue transport

- src/recordings.ts imports eleven voice files and a single score at build time, uses a three-job decode queue at 24 kHz and retains one mono AudioBuffer per clip. The known duration must match within 100 ms. A decode failure falls back to timed text. No delayed loading callbacks can start an abandoned line.
- src/dialogue.ts maps times in the recordings to lines and speakers. The piecewise filmTime function maps the silent gaps onto the original camera cuts. This keeps the bell, restored water and contact with the cup on their authored animation paths. The old caption function in cinema.ts documents the silent version and its original timing tests. Live captions come from dialogue.ts.
- src/voice.ts measures playback from AudioContext.currentTime. Missing buffers use a monotonic timer. Only one voice source connects to the mix. Pause retains the offset and disconnects both source and room. Resume builds a new source at the offset. Reset, skip, choice and completion discard the transport. No audio time reaches Rapier.
- A separate gain controls centered speech and the return of a short stereo room response. The return is 0.085 for narration or 0.19 for recorded memories. Audible dialogue lowers the effects and ambience bus to 35% with a 40 ms time constant. Release uses 180 ms. The common compressor and master follow both paths. Zero voice gain removes ducking.
- Chapter transitions clear a pending discovery. V has priority and ignores duplicate presses while the same memory is playing. A new game resets first discovery. T preserves its once-per-run flag. Continue restores a chapter entrance, never a mid-sentence playback position.

### Score and memory

src/score.ts schedules seven excerpts of a single 76-second mono buffer. Music uses a dedicated gain before the shared compressor. Each section has an attack, a fade, a start offset and its own trim. Speech sets the music bus to 37% of its selected level with a 45 ms time constant and releases it over 320 ms. Ambience and effects keep their own gain path. Pause remembers the playback offset. A stale source ending cannot clear its successor. A retry or a skip stops the section. Nothing loops during ordinary puzzle solving.

The decoder uses native typed-array conversion when available, with a byte-copy fallback. The 31-second opening is discarded on entering play, including Continue. A full page reload restores the introduction. The ordinary retry controls return directly to play. The 24 kHz buffers are rendered at the device context rate. Camera cuts continue to follow speech or the silent timer.

### Editing and export

The separate v1.0.1 voice archive contains raw takes, edited mono WAV masters, game MP3s and WebVTT cue sheets. Run `node --experimental-strip-types tools/script.mjs /tmp/cues` to regenerate DIALOGUE.md and VTTs. To reproduce the masters, copy the raw directory to a new folder and run `python3 tools/master.py /path/to/new-folder` with FFmpeg available. The script refuses to overwrite outputs. The source includes every playback asset in src/voice and src/score.mp3. Treat the falling-jar slot as unrecorded until an authorized original recording exists.

## Audio

Web Audio starts after a gesture. Five filtered noise layers provide air, whistle, running water, relic hiss and loaded machinery. Noise impulses and short decaying resonances produce fifteen cue identifiers, including separate footfalls for boards and stone. Bell partials are inharmonic. The bell and cup occur only on restoration. A pressure impact marks sealing. The current listener position and yaw set stereo pan, distance gain and rear low-pass filtering. Continuous sources follow turns. Short transients use the listener at onset. A generated stereo impulse provides early reflections and decay. A shared compressor precedes the master gain, which ramps on pause and mute. There is no soundtrack or external audio request.

Camera rays test moving spheres and fixed bounds. Interaction is disabled on the approach lanes and past the mill exit. This open environment uses nearest-target selection. New rooms with interior walls will require scenery occlusion checks. Only progress and settings are stored locally.

The original textures are included. Regeneration is optional on Linux with g++ and ImageMagick via `sh tools/maps.sh`. Run `node tools/notices.mjs` when changing dependencies and review the output. Three.js uses MIT, Rapier uses Apache 2.0 and the bundled Cinzel and Manrope fonts use SIL OFL.


## Release rendering and diagnostics

The HTML keeps the loading status visible while checking WebGL 2, building the scene and starting Rapier. A lost WebGL context pauses gameplay and offers reload instructions. Recovery uses the last stored chapter entry.

Parts retains index buffers and adds sequential indices to otherwise unindexed shapes for material merging. Color samples saturate before packing into normalized 8-bit attributes. A mixed batch shares one vertex layout. The sky uses a smaller panorama. Tiny details skip bevels, brass receives shadows without casting, and only metallic materials use the environment reflection. Decorative lamp halos use sprites. The mill remains hidden behind the closed court. The overlook and clock tower use the same approach geometry on either side of the transition.

The refraction pass copies the color buffer only while a visible pulse is running. A scissor rectangle bounds the second draw and the shader skips distortion outside the dial. The copy still covers the full framebuffer. Reduced motion suppresses this effect.

F toggles the local meter. Frame intervals use a 180-element circular array and a sorted snapshot at reporting time. The simulation sample covers the fixed-step callback path on the main thread. Draw and triangle counts come from Three.js for the most recently completed frame, including any extra passes. Shader program count reflects the retained cache. These are separate costs. No GPU timers or uploads are involved in sampling.

## Release candidate changes

The boot path applies the saved quality level, then awaits prepareVillage. A temporary scene with the outdoor hemisphere and directional light lets Three.js compile the street materials against the daylight layout. Referenced maps are initialized before the menu opens. The sun and sky in the live scene remain unchanged. The gear light stays off in chapter II, keeping the same point-light count for the spring and the lane. This removes redundant program variants but cannot eliminate first-use uploads and directional shadow cost.

A background cinematic waits for explicit resume with P. Cinematic caption size follows the large-text preference. Short cue windows lower the procedural wind, water and machinery beds. Fullscreen WebGL context loss displays reload guidance. Entry saves retain the existing schema. Preferences add an optional voice level with a default of 90%. The journal additionally rejects a mill entry with more than the two seconds that can enter the court. A chapter retry remains local to the original checkpoint.

The development host supports plain local HTTP and private test HTTPS, with explicit origin checks in the walkthrough. The capture path in tests/browser.mjs is absent from the production bundle.
