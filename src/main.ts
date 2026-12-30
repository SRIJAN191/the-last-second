import { musicPercent } from './score';
import { nextHint } from './guide';
import { Meter } from './metrics';
import { configure, options } from './settings';
import { locate, focus } from './focus';
import { decodeVoices } from './recordings';
import { chapters, memories, subtitle, filmTime, voicePercent } from './dialogue';
import { cut, dissolve, openingLength, endingLength } from './cinema';
import R from '@dimforge/rapier3d-compat';
import './style.css';
import { Journal, echoes, nearby, discover, count, type Checkpoint } from './story';
import type { Ending } from './paradox';
import { newOrigin, entries } from './routes';
import { presets } from './quality';
import { receivers, type Stage } from './layout';
import { Clock, HZ } from './time';
import { Puzzle } from './puzzle';
import { Physics } from './physics';
import { Controller } from './input';
import { AudioBus } from './audio';
import { createView } from './view';
import { screen, el, hud, Mode, stream } from './hud';

async function boot() {
  const gl = document
    .querySelector('canvas')!
    .getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
  if (!gl || typeof WebAssembly === 'undefined') {
    el('loadText').textContent = !gl
      ? 'WebGL 2 is unavailable. Enable graphics acceleration and reopen this file in a current desktop browser.'
      : 'WebAssembly is unavailable. Enable it in your browser and reload.';
    el('boot').classList.add('failed');
    return;
  }
  const meter = new Meter();
  let hintLevel = 0;
  el('loadText').textContent = 'Preparing the village';
  const [view, , clips] = await Promise.all([createView(), R.init(), decodeVoices()]);
  el('loadText').textContent = 'Lighting the chamber';
  await new Promise((resolve) => setTimeout(resolve, 0));
  let physics = new Physics();
  const player = new Controller(),
    audio = new AudioBus(clips.voices, clips.score),
    voice = audio.voice;
  const canvas = document.querySelector('canvas')!;
  let puzzle = new Puzzle(),
    clock = new Clock(),
    mode: Mode = 'title';
  let last = 0,
    elapsed = 0,
    titleTime = 0,
    message = '',
    until = 0;
  const journal = new Journal(),
    prefs = journal.prefs();
  let save = journal.load(),
    mask = 0,
    ticks = 0,
    retries = 0,
    filmPaused = false,
    heardPower = false,
    pendingPower = false,
    film = 0;
  const settings = options(prefs.options);
  const level = el('opt-voice') as HTMLInputElement;
  level.value = String(voicePercent(prefs.voice));
  function syncVoice() {
    el('val-voice').textContent = level.value + '%';
    voice.level(level.valueAsNumber / 100);
  }
  syncVoice();
  level.oninput = () => {
    syncVoice();
    remember();
  };
  const music = el('opt-music') as HTMLInputElement;
  music.value = String(musicPercent(prefs.music));
  function syncMusic() {
    el('val-music').textContent = music.value + '%';
    audio.score.level(music.valueAsNumber / 100);
  }
  syncMusic();
  music.oninput = () => {
    syncMusic();
    remember();
  };
  let configured = false;
  const dialog = configure(settings, (v) => {
    view.fov = v.fov;
    view.reduced = v.reduced;
    audio.level(v.volume / 100);
    el('hud').classList.toggle('large', v.large);
    el('sequence').classList.toggle('large', v.large);
    document.body.classList.toggle('reduced', v.reduced);
    if (configured) remember();
  });
  configured = true;
  function remember() {
    journal.save('prefs', {
      level: view.quality.level,
      muted: audio.muted,
      fps: !el('fps').hidden,
      options: settings,
      voice: level.valueAsNumber,
      music: music.valueAsNumber,
    });
  }
  function checkpoint() {
    save = { stage: puzzle.stage, carry: puzzle.carry, mask, ticks, retries };
    if (!journal.save('entry', save)) {
      message = 'Local save unavailable · Session only';
      until = elapsed + 3;
    }
  }
  function narration() {
    let id = voice.update();
    if (!id && pendingPower) {
      pendingPower = false;
      voice.play('power');
      id = 'power';
    }
    const line = id && subtitle(id, voice.time);
    const echo = nearby(puzzle.stage, physics.position.x, physics.position.z);
    const node = el('story');
    const memory = id === memories[puzzle.stage - 1];
    node.hidden = !id || (!memory && !line);
    if (id) {
      const head = memory
        ? 'Echo · ' +
          echoes[puzzle.stage - 1].name +
          ' · ' +
          count(mask) +
          ' / 4 · ' +
          (line?.speaker ?? 'Memory')
        : 'Clockmaker';
      const next = head + '\n' + (line?.text ?? '');
      if (node.textContent !== next) node.textContent = next;
      node.dataset.cast = memory ? 'echo' : 'clock';
    }
    el('echo').hidden = !echo || !node.hidden;
    if (echo)
      el('echo').textContent =
        '[V]  ' +
        (mask & (1 << (puzzle.stage - 1)) ? 'Recall' : 'Discover') +
        ' echo   ·   ' +
        echo.name;
  }
  function filmControl(paused: boolean) {
    filmPaused = paused;
    el('sequence').classList.toggle('held', paused);
    el('hold').textContent = paused ? 'P　 Resume' : 'P　 Pause';
    el('filmSound').textContent = paused ? 'Paused' : audio.muted ? 'M   Unmute' : 'M   Mute';
    audio.enable(!paused);
    if (paused) {
      voice.pause();
      audio.score.pause();
    } else {
      audio.start();
      voice.resume();
      audio.score.resume();
    }
  }
  el('hold').onclick = () => filmControl(!filmPaused);
  function pose() {
    const pos = physics.position;
    view.pose(pos.x, pos.z, player.pitch, player.yaw, puzzle.stage);
  }
  let previousFrame = 0;
  function change(next: Mode) {
    previousFrame = 0;
    meter.clear();
    if (mode === 'intro' || (mode === 'title' && next === 'play')) clips.voices.delete('intro');
    mode = next;
    if (next === 'pause') {
      voice.pause();
      audio.score.pause();
    }
    if (next === 'choice' || next === 'complete') {
      voice.cancel();
      audio.score.stop();
    }
    if (next === 'play') {
      voice.resume();
      audio.score.resume();
    }
    if (next === 'intro' || next === 'sequence') {
      el('caption').textContent = '';
      el('stamp').style.opacity = '0';
      filmControl(false);
    }
    audio.enable(mode === 'play' || mode === 'sequence' || mode === 'intro');
    player.clear();
    screen(next, puzzle, !!save, mask, ticks, retries);
    if (mode !== 'play' && mode !== 'intro' && document.pointerLockElement === canvas)
      document.exitPointerLock();
    last = performance.now();
  }
  function enter(stage: Stage, carry: number, through?: { x: number; z: number }, retry = false) {
    if (stage !== physics.stage) {
      physics.dispose();
      physics = new Physics(stage);
    }
    const z = through?.z ?? (retry && !puzzle.exploring ? 3.4 : entries[stage]);
    physics.reset(through?.x ?? 0, z);
    hintLevel = 0;
    puzzle = new Puzzle(stage, carry);
    puzzle.pathZ = z;
    if (!through) player.reset();
    audio.reset();
    view.reset();
    until = 0;
    message = '';
    elapsed = film = 0;
    pendingPower = false;
    el('story').hidden = true;
    if (!retry) checkpoint();
    if (!retry && stage > 1 && (through || stage === 5) && mode === 'play') {
      voice.play(chapters[stage - 1]);
      audio.score.play(chapters[stage - 1]);
    }
    if ((!through || stage === 4) && !view.reduced)
      el('shade').animate([{ backgroundColor: '#100e0aff' }, { backgroundColor: '#100e0a00' }], {
        duration: through ? 270 : 490,
      });
  }
  function play(restart: boolean, retry = false, restore?: Checkpoint, intro = false) {
    audio.start();
    if (restart) {
      clock = new Clock();
      if (retry) {
        retries++;
        enter(puzzle.stage, puzzle.carry, undefined, true);
      } else {
        heardPower = false;
        ticks = restore?.ticks ?? 0;
        mask = restore?.mask ?? 0;
        retries = restore?.retries ?? 0;
        enter(restore?.stage ?? 1, restore?.carry ?? 0);
      }
    }
    pose();
    change(intro ? 'intro' : 'play');
    if (intro) {
      audio.cue('echo');
      voice.play('intro');
      audio.score.play('intro');
    }
    if (document.pointerLockElement !== canvas) {
      try {
        canvas.requestPointerLock()?.catch(() => {});
      } catch {
        /* drag look remains available */
      }
    }
  }
  function simulateTo(now: number) {
    if (mode !== 'play' || now <= last) return;
    const dt = (now - last) / 1000;
    last = now;
    elapsed += dt;
    const measure = !el('fps').hidden;
    const begin = measure ? performance.now() : 0,
      previous = ticks;
    clock.advance(dt, step);
    if (measure) meter.simulation(performance.now() - begin, ticks - previous);
  }
  function pause() {
    simulateTo(performance.now());
    if (mode === 'play') change('pause');
  }
  function end(choice: Ending) {
    if (mode !== 'choice' || !puzzle.decide(choice)) return;
    save = null;
    journal.save('entry', null);
    film = 0;
    change('sequence');
    voice.play(choice);
    audio.score.play(choice);
    audio.cue(choice === 'restore' ? 'open' : 'seal');
  }
  el('restore').onclick = () => end('restore');
  el('preserve').onclick = () => end('preserve');
  el('continue').onclick = () => {
    if (save) play(true, false, save);
  };
  el('start').onclick = () => play(mode !== 'pause', false, undefined, mode === 'title');
  function skip() {
    audio.score.stop();
    voice.cancel();
    if (mode === 'intro') {
      pose();
      change('play');
      dirty = true;
    } else if (mode === 'sequence') {
      film = endingLength;
      change('complete');
      dirty = true;
    }
  }
  el('skip').onclick = skip;
  el('again').onclick = () => play(true);
  el('controls').onclick = () => {
    const help = el('help');
    help.hidden = !help.hidden;
    el('controls').textContent = help.hidden ? 'Controls' : 'Close';
  };
  const graphics = () => {
    const level = (view.quality.level + 1) % presets.length;
    view.quality.set(level);
    el('quality').textContent = 'Quality · ' + presets[level].name;
    if (mode === 'play') {
      message = el('quality').textContent!;
      until = elapsed + 1.5;
    }
    remember();
    dirty = true;
  };
  const toggleMeter = () => {
    meter.clear();
    const display = el('fps');
    display.hidden = !display.hidden;
    if (!display.hidden) display.textContent = 'Sampling frames…';
    el('meter').textContent = display.hidden ? 'FPS off' : 'FPS on';
    remember();
  };
  el('quality').onclick = graphics;
  el('meter').onclick = toggleMeter;
  el('sound').onclick = () => {
    audio.muted = !audio.muted;
    remember();
    el('sound').setAttribute('aria-label', audio.muted ? 'Enable sound' : 'Mute sound');
    el('waves').setAttribute(
      'd',
      audio.muted ? 'M16 9L22 15M16 15L22 9' : 'M15 8Q19 12 15 16M18 5Q25 12 18 19',
    );
  };
  // Some browsers report the warp from the menu cursor to the lock origin.
  let firstMotion = false;
  document.addEventListener('pointerlockchange', () => {
    firstMotion = !!document.pointerLockElement;
    if (!firstMotion) pause();
  });
  addEventListener('blur', () => {
    pause();
    if (mode === 'intro' || mode === 'sequence') filmControl(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
      if (mode === 'intro' || mode === 'sequence') filmControl(true);
    }
  });
  addEventListener('mousemove', (e) => {
    if (mode !== 'play' || (!document.pointerLockElement && e.buttons !== 1)) return;
    const magnitude = Math.hypot(e.movementX, e.movementY);
    if (magnitude === 0 || magnitude > 320) return;
    if (firstMotion) {
      firstMotion = false;
      if (magnitude > 100) return;
    }
    player.look(
      (e.movementX * settings.sensitivity) / 100,
      (e.movementY * settings.sensitivity) / 100,
    );
  });
  addEventListener(
    'wheel',
    (e) => {
      if (mode === 'play') {
        e.preventDefault();
        puzzle.adjust(-e.deltaY);
      }
    },
    { passive: false },
  );
  addEventListener('keyup', (e) => {
    simulateTo(performance.now());
    player.keys.delete(e.code);
  });
  addEventListener('keydown', (e) => {
    if (dialog.open) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.code === 'KeyM') {
      el('sound').click();
      if (!filmPaused) el('filmSound').textContent = audio.muted ? 'M   Unmute' : 'M   Mute';
      return;
    }
    if ((mode === 'intro' || mode === 'sequence') && e.code === 'KeyP') {
      filmControl(!filmPaused);
      return;
    }
    if (
      (mode === 'intro' || mode === 'sequence') &&
      (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')
    ) {
      e.preventDefault();
      skip();
      return;
    }
    if (mode === 'intro' && e.code !== 'KeyR') return;
    if ((mode === 'sequence' || mode === 'choice') && e.code !== 'KeyR') return;
    if (e.code === 'KeyF') return toggleMeter();
    if (e.code === 'KeyG') return graphics();
    if (e.code === 'KeyR' && mode !== 'title') {
      play(true);
      return;
    }
    if (e.code === 'KeyT' && (mode === 'play' || mode === 'pause')) {
      play(true, true);
      return;
    }
    if (mode !== 'play') return;
    e.preventDefault();
    if (e.code === 'Escape') {
      pause();
      return;
    }
    simulateTo(performance.now());
    if (mode !== 'play') return;
    if (e.code === 'KeyH') {
      hintLevel = nextHint(hintLevel);
      puzzle.hints = hintLevel > 0;
    }
    if (/^Digit[1-8]$/.test(e.code))
      puzzle.selected = Math.min(puzzle.stage === 2 ? 2 : 8, Number(e.code.slice(-1)));
    player.keys.add(e.code);
    if (e.code === 'KeyV') {
      const echo = nearby(puzzle.stage, physics.position.x, physics.position.z);
      if (echo) {
        mask = discover(mask, puzzle.stage);
        if (save) {
          save.mask = mask;
          journal.save('entry', save);
        }
        const id = memories[puzzle.stage - 1];
        if (voice.update() === id) return;
        voice.play(id);
        audio.cue('echo', echo);
        view.trigger(elapsed);
      } else {
        message = 'Move closer to a blue echo';
        until = elapsed + 1.8;
      }
    }
    if (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'KeyC') {
      pose();
      const { target, near } = view.aim(puzzle, physics);
      const prev = puzzle.time.held;
      message = puzzle.act(e.code, target, near);
      if (e.code === 'KeyC') physics.sync(puzzle.time);
      if (e.code === 'KeyE' && puzzle.stage === 1 && puzzle.time.held > prev && !heardPower) {
        heardPower = true;
        if (voice.update()) pendingPower = true;
        else voice.play('power');
      }
      if (puzzle.ready) {
        change('choice');
        dirty = true;
        return;
      }
      until = elapsed + 1.35;
      if (prev !== puzzle.time.held) {
        view.trigger(elapsed, prev < puzzle.time.held);
        if (!settings.reduced) stream(prev < puzzle.time.held);
      }
      audio.cue(
        prev < puzzle.time.held
          ? e.code === 'KeyC'
            ? 'return'
            : 'extract'
          : prev > puzzle.time.held
            ? 'power'
            : 'deny',
        target ? locate(puzzle.stage, target, physics) : undefined,
      );
    }
  });
  function step() {
    if (mode !== 'play') return;
    ticks++;
    const turning = puzzle.turning,
      tooth = Math.floor(puzzle.fraction * 30),
      hits = physics.struck.size;
    const { dx, dz } = player.movement();
    const before = physics.position;
    const expiry = receivers.find((id) => puzzle.time.left(id) === 1 / HZ);
    puzzle.step(physics, dx, dz);
    const pos = physics.position;
    audio.walk(
      Math.hypot(pos.x - before.x, pos.z - before.z),
      puzzle.stage >= 4 || (puzzle.stage === 3 && Math.abs(pos.z) > 4.5),
    );
    if (expiry) {
      const at = locate(puzzle.stage, expiry, physics);
      audio.cue('freeze', at);
      view.expire(at, elapsed);
    }
    if (puzzle.open && puzzle.stage < 5) until = 0;
    if (turning && !puzzle.turning) audio.cue(puzzle.open ? 'open' : 'stop');
    else if (hits !== physics.struck.size) {
      const id = [...physics.struck].at(-1)!;
      audio.cue('stone', locate(puzzle.stage, id, physics));
    } else if (Math.floor(puzzle.fraction * 30) !== tooth) audio.cue('tooth');
    if (puzzle.complete) {
      if (puzzle.stage === 4) enter(5, puzzle.time.held);
      else {
        const next = puzzle.stage === 1 ? 2 : puzzle.stage === 2 ? 3 : 4;
        enter(next, puzzle.time.held, newOrigin(next, pos.x, pos.z));
      }
    }
  }
  addEventListener('pagehide', (e) => {
    if (!e.persisted) {
      view.dispose();
      physics.dispose();
      audio.dispose();
    }
  });
  let dirty = true,
    lastTitle = -1;
  addEventListener('resize', () => (dirty = true));
  function frame(now: number) {
    // A queued frame can predate a foreground/resume event.
    now = Math.max(now, last);
    const dt = Math.max(0, (now - last) / 1000);
    if ((document.hidden || filmPaused) && (mode === 'intro' || mode === 'sequence')) {
      last = now;
      requestAnimationFrame(frame);
      return;
    }
    const playing = mode === 'play';
    if (mode === 'intro' || mode === 'sequence') {
      last = now;
      const intro = mode === 'intro',
        ending = puzzle.time.outcome;
      const id = ending ?? 'intro';
      const at = voice.time;
      const before = film;
      film = filmTime(id, at);
      const crossed = (t: number) => before < t && film >= t;
      if (ending === 'restore' && crossed(2.25)) audio.cue('bell');
      if (ending === 'restore' && crossed(9.39)) audio.cue('cup', { x: 5.71, z: 8.42 });
      if (intro && before < filmTime('intro', 10.35) && at >= 10.35) audio.cue('stop');
      if (intro && before < filmTime('intro', 18.15) && at >= 18.15) audio.cue('freeze');
      const shot = cut(film, intro);
      audio.listen(3.5, 7.4, -1.31, 2);
      audio.mix(
        intro ? [2, 4, 1][shot] : shot === 0 ? 5 : 2,
        0,
        1,
        ending === 'restore' && shot === 2,
      );
      const line = subtitle(id, at);
      const words = line?.text ?? '';
      const stamp = el('stamp');
      const noon = ending === 'restore' && film >= 2.25;
      const stampText = noon ? '12 : 00 : 00' : '11 : 59 : 59';
      if (stamp.textContent !== stampText) stamp.textContent = stampText;
      stamp.classList.toggle('noon', noon);
      stamp.style.opacity = String(
        (intro ? shot === 1 : shot === 0) ? 1 - dissolve(film, intro) : 0,
      );
      if (el('caption').textContent !== words) el('caption').textContent = words;
      el('sequence').style.setProperty('--fade', String(dissolve(film, intro)));
      view.render(puzzle, physics, elapsed, false, film, intro);
      if (intro && film >= openingLength) skip();
      else if (!intro && film >= endingLength) change('complete');
    } else if (playing) {
      if (previousFrame && !el('fps').hidden) meter.frame((now - previousFrame) / 1000);
      if (previousFrame)
        view.quality.sample((now - previousFrame) / 1000, (fps) => {
          if (!el('fps').hidden)
            el('fps').textContent = meter.summary(fps) + '\n' + view.diagnostics();
        });
      simulateTo(now);
      const listener = physics.position;
      audio.listen(listener.x, listener.z, player.yaw, puzzle.stage);
      audio.mix(
        puzzle.stage,
        puzzle.pathZ,
        puzzle.fraction,
        puzzle.time.left('water') > 0,
        puzzle.turning,
        !!puzzle.time.available,
      );
      pose();
      const { target, near } = view.aim(puzzle, physics);
      narration();
      const wanted =
        puzzle.hints || (settings.guide && puzzle.stage === 1 && elapsed >= 3)
          ? focus(puzzle, physics)
          : null;
      const marker = el('focus');
      marker.hidden = !wanted || target === wanted;
      if (wanted && !marker.hidden) {
        const pt = view.project(locate(puzzle.stage, wanted, physics));
        marker.style.left = pt.x + '%';
        marker.style.top = pt.y + '%';
        marker.classList.toggle('edge', pt.edge);
        marker.style.setProperty('--angle', pt.angle + 'rad');
      }
      hud(
        puzzle,
        target,
        near,
        until > elapsed ? message : '',
        elapsed < 9,
        document.pointerLockElement === canvas,
        hintLevel,
      );
    } else if (mode === 'title') {
      titleTime += dt;
      last = now;
    }
    if (
      playing ||
      (mode === 'title' && !dialog.open && titleTime - lastTitle >= 1 / 24) ||
      (dirty && mode !== 'sequence' && mode !== 'intro')
    ) {
      if (mode === 'title') lastTitle = titleTime;
      view.render(
        puzzle,
        physics,
        mode === 'title' ? titleTime : elapsed,
        mode === 'title',
        mode === 'complete' ? endingLength : 0,
        false,
        mode === 'choice',
      );
      dirty = false;
    }
    previousFrame = playing ? now : 0;
    requestAnimationFrame(frame);
  }
  if (prefs.level !== view.quality.level) view.quality.set(prefs.level);
  el('quality').textContent = 'Quality · ' + presets[prefs.level].name;
  if (prefs.fps) toggleMeter();
  if (prefs.muted) el('sound').click();
  el('loadText').textContent = 'Warming the village lights';
  await view.prepareVillage();
  change('title');
  frame(last);
  el('boot').hidden = true;
  canvas.addEventListener('webglcontextlost', () => {
    pause();
    voice.cancel();
    audio.score.stop();
    audio.enable(false);
    el('menu').hidden = true;
    el('boot').hidden = false;
    el('boot').classList.add('failed');
    el('loadText').textContent =
      'The graphics context was lost. Reload this page and choose Continue if a checkpoint is available.';
  });
}
boot().catch((e) => {
  console.error(e);
  el('menu').hidden = true;
  el('boot').hidden = false;
  el('boot').classList.add('failed');
  el('loadText').textContent =
    'Could not start. Use a desktop browser with WebGL 2 and WebAssembly enabled.';
});
