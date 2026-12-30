import type { Puzzle } from './puzzle.ts';
export function nextHint(level: number) {
  return level === 0 ? 1 : level === 1 ? 2 : 0;
}
export function clue(p: Puzzle, detail: boolean) {
  const t = p.time;
  if (p.stage === 5 && p.open)
    return t.held > 9
      ? 'Press T to retry. Leave space for 1 s in the reservoir.'
      : 'Aim at the right flywheel. Press C to return at least 1 unused second.';
  if (p.open)
    return p.stage === 3
      ? 'Follow the rising bridge to the clock.'
      : 'Walk through the raised gate.';
  if (p.exploring)
    return p.stage === 2
      ? 'Follow the brass inlay past the white shrine.'
      : p.stage === 3
        ? 'Cross the bridge. The relic is just inside on your left.'
        : 'Follow the lanterns up the ramp.';
  if (p.stage === 1) {
    if (t.available)
      return detail
        ? 'Walk closer. Center the amber relic in the reticle, then press E to store its 8 s.'
        : 'Follow the amber light. Aim at the relic and press E.';
    if (!t.demand) return 'The lift has enough time. Wait for the gate to rise.';
    return detail
      ? 'Aim at the right wheel. Press ' +
          t.demand +
          ' then Q to allocate the remaining ' +
          t.demand +
          ' s.'
      : 'Scroll to set a duration. Q gives that much time to the wheel. Partial turns count.';
  }
  if (p.stage === 2 && p.latched) return 'The latch has caught. Wait for the gate.';
  if (!t.available && t.held < 0.25 && !p.turning && !t.recoverable)
    return 'No usable time remains. Press T to retry this chapter with its original supply.';
  if (!t.available && t.held < 0.25 && !p.turning)
    return 'Aim at an active object and press C to reclaim unused time. T retries this area.';
  if (p.stage === 2) {
    if (p.outerCount === 1)
      return detail
        ? 'Give the other outer stone 0.75 s. Its plate must register the impact.'
        : 'One outer plate is latched. Follow the matching mark to the other stone.';
    return detail
      ? 'Try 0.75 s on each outer stone, or 1 s on the crown with the stop frozen.'
      : 'The iron stop can deflect the crown. Match the marks on the stones and plates.';
  }
  if (
    !detail &&
    t.available &&
    t.held < 9 &&
    !p.hit &&
    !p.released &&
    !t.used('pendulum') &&
    !t.used('hammer')
  )
    return 'Face the amber relic on your left. Press E to refill the reservoir.';
  if (p.stage === 3) {
    if (!p.released)
      return detail
        ? 'Transfer 1 s to the suspended brake weight above the right plate.'
        : 'The right brake releases on impact. Follow its cable.';
    return detail
      ? 'Give the water 5 s. While it flows, give the small clutch 3 s.'
      : 'Water powers the wheel. The clutch must run at the same time.';
  }
  if (p.stage === 4) {
    if (!detail)
      return 'The pendulum must be inside the fork while the right wheel turns. C takes back unused time.';
    if (p.mechanism.aligned(t))
      return t.left('pendulum')
        ? 'Press C on the moving pendulum to hold alignment. Give the right wheel 1 s.'
        : 'The fork is aligned. Give the right wheel 1 s.';
    return t.used('pendulum')
      ? 'Let the pendulum swing. Press C as it enters the fork, then power the right wheel.'
      : p.mechanism.hint(4, false);
  }
  return detail
    ? p.mechanism.hint(5, p.hit)
    : !p.hit
      ? 'A moving hammer can strike the floor seal. Keep its path clear.'
      : 'Power both gears together. Leave at least 1 s on the right wheel for C.';
}
