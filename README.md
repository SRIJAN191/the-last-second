# THE LAST SECOND · v1.0.2 · Competition launch build

A first-person temporal physics puzzle by Srijan Bisural.

*You cannot create time. You can only decide who deserves it.*

![A child waits by the village spring](screenshots/01a-spring.jpg)

## Play

**[Play THE LAST SECOND in your browser](https://the-last-second.pages.dev/)** · Desktop · WebGL 2 · Keyboard and mouse

For a local build, run `npm ci` and `npm run build` in the repository root using Node 24. To play offline, open it in a desktop browser with hardware acceleration, WebGL 2, JavaScript and WebAssembly enabled. The same build is in **dist/index.html**. Click **New Game** or use **Continue** to resume a saved chapter. You can play offline. No installation, account, server or remote assets are required.

New Game opens with a 31-second spoken introduction. Press P to pause or resume a film, M to mute, or Space to skip. Contrary to the clock on the wall, there is no countdown while you explore. Only powered objects spend time. If you lose the trail, press H for a clue, again for a worked hint, and once more to hide it. A gold marker appears when a puzzle target is available. An arrow at the edge means turn that way. Walk closer until the reticle gains a ring.

Aim at the amber relic, move within reach and press E. Look at the wheel to the right of the gate and give it time. Walk through the first gate and follow the brass inlay past the white shrine. The suspended rocks control the gate to the bridge. Cross it to the watermill. Cross the overlook to the clock tower. Inside, watch the pendulum and the gold fork. The final chamber lies beyond the tower gate. Each new area starts with the time you carried through the previous exit.

| Control | Action |
| --- | --- |
| WASD | Walk and strafe |
| Mouse | Look and aim with pointer lock |
| Drag with the left button or use arrow keys | Look when pointer lock is unavailable |
| E | Extract from a source |
| Q | Transfer the selected amount to the target |
| Wheel | Adjust in seconds in I and quarter seconds in II–V |
| Number row 1–8 | Choose whole seconds directly, capped at 2 in II |
| V | Read or recall an echo when a blue marker is nearby. Echoes are free |
| C | Reclaim unused time from a targeted weight, water, clutch or tower mechanism |
| H | Show a clue → reveal a worked hint → hide |
| Escape | Pause and release the pointer. Click Resume to continue |
| T | Retry the area with its original supply and carried time |
| R | Restart the full game |
| G or menu quality button | Cycle Medium → High → Low. Try Low if rendering is slow |
| F or menu FPS button | Toggle frame rate, p95 interval, simulation cost and rendering counts |
| M or speaker icon | M toggles all audio. The speaker icon is in the menu |
| Space or Enter during a film | Skip the opening or go to the result of the chosen ending |
| Settings in the footer | Adjust field of view, sensitivity, master, music and voice volume, and accessibility |

The browser may reserve Escape for releasing pointer lock. The game also pauses when lock is lost. If you run out of time, use T. Your supply, objects, plate latches and gate are restored together. On the lane or approach bridge, retry returns you to the chapter entrance. In the puzzle space it places you closer to the mechanism. Chapter gates close behind you. Click your choice after you return the final spring charge. Both endings have a Play again button.

## Progress and settings

Choose Low, Medium or High with G or the quality button in the footer. The frame-rate meter appears during play. The renderer changes its internal resolution under sustained load. For stutter, try Low and a smaller window. Changing the field of view affects gameplay only. Reducing motion fixes the camera in each movie shot and suppresses lens distortion, directional motes and active-object trails. The actual machinery still moves. Guidance in the first chamber appears automatically after three seconds unless disabled. H remains available.

## Hearing the story

The Clockmaker speaks during the opening, on first extraction, when you cross each chapter threshold and during both endings. V recalls a nearby memory. The cup, mill letter and watch bell include speech. The falling jar remains a written echo. All speech is original AI-generated English dialogue, embedded in the game. No microphone, speech service or browser speech synthesizer is used.

**Voice volume** adjusts speech and its reflections. **Master volume** and **M** affect the whole mix. **Music volume** controls Borrowed Noon independently. Set both music and voice to zero for captions and game effects only. The game remembers all levels when browser storage is available. During a film, use P after changing windows. During exploration, use Escape and Resume. Retry and restart cancel current speech.

The game needs Web Audio and MP3 decoding to play the recordings. The timed text remains available without them. The music plays in short passages under the introduction, chapter reveals and endings. Ordinary puzzle work is left quiet. The second memory remains written. The complete script, timings and spoiler warnings are in DIALOGUE.md.


The browser keeps a single local chapter checkpoint, including the carried time and echo discoveries. Preferences are stored separately. A reload resumes from the chapter entrance after you select Continue. You lose current puzzle progress since that entrance. Starting a new run replaces the checkpoint. Choosing an ending clears it.

Use the same browser profile and file location. Local HTML storage varies by browser and can be blocked in private mode. If you see “Session only”, the game remains playable but progress may disappear when you close it. A stable local origin from Vite is another option. There is no network save or telemetry.

The game targets 10–15 minutes for a first play. The duration is a design estimate. For puzzle solutions, see GAME_DESIGN.md. To avoid spoilers, leave the ending screenshots and design notes until after you play.

## Develop

Use Node.js 24 and npm. From the extracted project folder, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. A first dependency install needs internet access. The playable file requires no build tools. The prepared assets are included. To build, test and preview the production file, run

```sh
npm run build
npm test
node tests/benchmark.mjs
npm run preview
```

The visual walkthrough drives a controlled clock. The separate real-time check uses the browser clock and the audio test measures rendered PCM samples. Browser checks use an installed Chromium executable. The walkthrough serves dist/index.html on a temporary localhost subpath. The real-time test opens the file directly. Captures replace matching files in evidence/. On Linux or macOS, set CHROMIUM to the executable path.

```sh
export CHROMIUM=/path/to/chromium
npm run test:browser
node tests/realtime.mjs
node tests/audio.mjs
node tests/mix.mjs
node tests/voice-browser.mjs
node tests/score-mix.mjs
node tests/bank.mjs
node tests/ending-skip.mjs
node tests/recovery.mjs
```

On Windows PowerShell, adjust the path if needed.

```powershell
$env:CHROMIUM = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run test:browser
node tests/realtime.mjs
node tests/audio.mjs
node tests/mix.mjs
node tests/voice-browser.mjs
node tests/score-mix.mjs
node tests/bank.mjs
node tests/ending-skip.mjs
node tests/recovery.mjs
```

## Other release checks

Run `node tests/profile.mjs` for a separate instrumented scene build. Run `node tests/matrix.mjs` for a local desktop and compatibility sweep. The matrix requires Playwright browser binaries. Use `npx playwright-core install firefox webkit chromium` on a supported development machine and install the operating system libraries required by those browsers. Set ONLY to chromium, webkit or firefox to run one family. GAME_HTML can point to an extracted deployment index.html. These downloads are for developers only. The play build is self-contained.

Run the following in a POSIX shell after setting CHROMIUM. The reveal test uses a test-only bundle and synchronizes draws. Keep other rendering tests closed while measuring. The walkthrough controls simulation timestamps while speech uses the real browser audio clock. The harness suspends the audio context during cinematic screenshot readback. The optional capture mode records the actual browser frame on every third simulation tick during the crown solution.

```sh
node tests/reveal.mjs
ENGINE=webkit node tests/browser.mjs
CAPTURE=./evidence/crown node tests/browser.mjs
ffmpeg -framerate 20 -i evidence/crown/%04d.jpg -an -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart interrupted-fall.mp4
```


## Validation

73 automated tests passed on the release build. The Chromium 141 walkthrough covered all five chapters, both endings and both village solutions. Browser tests used software rendering. Hardware frame rates, Firefox and Safari remain unverified for this release.

## Gameplay

![Entering the village](screenshots/04-reveal.jpg)
![Crown stone suspended mid-fall](screenshots/06-suspended.jpg)
![Watermill clutch](screenshots/08-drive.jpg)
![Tower escapement](screenshots/11-escapement.jpg)

## Project notes

- [Development prompts and design decisions](DEVELOPMENT.md)
- [Architecture](ARCHITECTURE.md)
- [Dialogue timing, including spoilers](DIALOGUE.md)
- [Game design and puzzle solutions](GAME_DESIGN.md)
- [Credits](CREDITS.md)
- [Third-party notices](THIRD_PARTY.txt)
- [Changelog](CHANGELOG.md)
