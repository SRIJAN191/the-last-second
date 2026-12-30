// CPU-only throughput. This excludes rendering, loading, and HUD work.
import R from '@dimforge/rapier3d-compat';
import { Physics } from '../src/physics.ts';
import { Puzzle } from '../src/puzzle.ts';
await R.init();
for (const stage of [1, 2, 3, 4, 5]) {
  const p = new Physics(stage);
  let ms = 0,
    count = 0;
  for (let round = 0; round < 26; round++) {
    p.reset();
    const game = new Puzzle(stage, stage === 1 ? 0 : 2);
    game.time.extract();
    if (stage === 1) game.time.transfer(6);
    if (stage === 2) {
      game.time.transfer(1, 'center');
      game.time.transfer(1, 'west');
    }
    if (stage === 3) game.time.transfer(1, 'brake');
    if (stage === 4) {
      game.time.transfer(4, 'pendulum');
      game.time.transfer(4, 'drive');
    }
    if (stage === 5) game.time.transfer(1, 'hammer');
    const start = performance.now();
    for (let i = 0; i < 360; i++) {
      if (stage === 3 && i === 60) game.time.transfer(5, 'water');
      if (stage === 3 && i === 120) game.time.transfer(3, 'clutch');
      if (stage === 5 && i === 60) game.time.transfer(6, 'drive');
      if (stage === 5 && i === 120) game.time.transfer(2, 'anchor');
      if (stage === 5 && i === 250) game.act('KeyC', 'drive', true);
      game.step(p, 0.024 * Math.sin(i / 20), -0.022 * Math.cos(i / 35));
    }
    if (round >= 6) {
      ms += performance.now() - start;
      count += 360;
    }
  }
  console.log('Stage', stage, count, 'ticks', (ms / count).toFixed(4), 'ms/step average');
  p.dispose();
}
