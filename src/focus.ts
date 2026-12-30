import {
  well,
  millSource,
  doorX,
  gear,
  rotor,
  clutch,
  rocks,
  type Target,
  type Stone,
  type Stage,
} from './layout.ts';
import type { Physics } from './physics.ts';
import type { Puzzle } from './puzzle.ts';
export function locate(stage: Stage, id: Target, physics: Physics) {
  if (rocks[stage].includes(id as Stone)) return physics.state(id as Stone).position;
  switch (id) {
    case 'source':
      return stage === 1 ? well : millSource;
    case 'gear':
      return gear;
    case 'clutch':
      return clutch;
    case 'water':
      return rotor;
    case 'drive':
      return { x: stage === 4 ? 3.25 : 2.65, y: 1.84, z: -1.9 };
    case 'anchor':
      return { x: -2.65, y: 1.72, z: -1.9 };
    case 'pendulum':
      return { x: -2.13, y: 2.17, z: -2.15 };
    default:
      return { x: doorX, y: 1.4, z: -4.32 };
  }
}
// The marker points out a possible next action, never performs it.
export function focus(g: Puzzle, p: Physics): Target | null {
  const t = g.time;
  if (g.stage === 3 && g.open && g.pathZ < -4.3) return null;
  if (g.open) return g.stage === 5 ? 'drive' : 'door';
  if (g.exploring || g.latched) return null;
  if (!t.available && t.held < 0.25 && !t.recoverable) return null;
  if (g.stage === 1) return t.available ? 'source' : t.demand ? 'gear' : null;
  if (g.stage === 2)
    return p.struck.has('east') ? 'west' : p.struck.has('west') ? 'east' : 'center';
  if (g.stage === 3) {
    if (!g.released && t.left('brake')) return 'brake';
    if (t.available && t.held < 10 && !g.released) return 'source';
    return !g.released ? 'brake' : !t.left('water') ? 'water' : !t.left('clutch') ? 'clutch' : null;
  }
  if (t.available && t.held < 9 && !t.used('pendulum') && !g.hit && !t.used('hammer'))
    return 'source';
  if (g.stage === 4) return g.mechanism.aligned(t) ? 'drive' : 'pendulum';
  if (!g.hit) return 'hammer';
  return t.left('drive') < 1 + (90 - g.mechanism.coupled) / 60
    ? 'drive'
    : t.left('anchor')
      ? null
      : 'anchor';
}
