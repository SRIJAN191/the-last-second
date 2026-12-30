import { clue } from './guide';
import { fmt } from './puzzle';
import { count } from './story';
import { Puzzle } from './puzzle';
import { chapters, type Target } from './layout';
export const el = (name: string) => document.getElementById(name)!;
export type Mode = 'title' | 'play' | 'pause' | 'complete' | 'choice' | 'sequence' | 'intro';
function write(id: string, text: string) {
  const node = el(id);
  if (node.textContent !== text) node.textContent = text;
}
const bars = Array.from({ length: 10 }, () => el('bars').appendChild(document.createElement('i')));
const title = el('heading').innerHTML,
  tagline = el('description').innerHTML;
export function screen(mode: Mode, p: Puzzle, save = false, mask = 0, ticks = 0, retries = 0) {
  el('choice').hidden = mode !== 'choice';
  el('sequence').hidden = mode !== 'sequence' && mode !== 'intro';
  el('continue').hidden = mode !== 'title' || !save;
  el('summary').hidden = mode !== 'complete';
  el('menu').classList.toggle('finished', mode === 'complete');
  el('menu').hidden =
    mode === 'play' || mode === 'choice' || mode === 'sequence' || mode === 'intro';
  el('hud').hidden = mode !== 'play';
  el('menu').classList.toggle('flat', mode !== 'title');
  el('help').hidden = true;
  write('controls', 'Controls');
  el('again').hidden = mode !== 'pause';
  if (mode === 'choice') {
    write(
      'balance',
      fmt(p.time.held + p.time.left('anchor') + p.time.left('drive') + p.time.left('hammer')) +
        ' s in the circuit   ·   One irreversible transfer',
    );
    return;
  }
  if (mode === 'play' || mode === 'sequence' || mode === 'intro') return;
  const live = p.time.outcome === 'restore';
  el('menu').classList.toggle('restored', live);
  const crest = el('menu').querySelector<HTMLElement>('.edition')!;
  crest.textContent =
    mode === 'complete'
      ? live
        ? '12 : 00 : 00   ·   Restored'
        : '11 : 59 : 59   ·   Preserved'
      : 'The Clockmaker’s Paradox';
  const duration = Math.floor(ticks / 60);
  write(
    'summary',
    Math.floor(duration / 60) +
      'm ' +
      (duration % 60) +
      's played   ·   ' +
      count(mask) +
      '/4 echoes   ·   ' +
      retries +
      (retries === 1 ? ' retry' : ' retries'),
  );
  el('heading').innerHTML = {
    title,
    pause: 'Paused',
    complete: live ? 'The First Noon' : 'Still, Together',
  }[mode];
  el('description').innerHTML = {
    title: tagline,
    pause: 'The world is still at 11:59:59.',
    complete:
      (live
        ? 'The anchors hold. Below the ridge, a child lifts a cup of tea. This time, the bell rings.'
        : 'Two cups wait on the table. The tea will never grow cold. You keep the watch.') +
      '<br><small>' +
      fmt(p.time.committed) +
      ' s ' +
      (live
        ? 'spent reconnecting the valley to ordinary time.'
        : 'spent sealing the suspended second.') +
      '</small>',
  }[mode];
  write('start', { title: 'New Game', pause: 'Resume', complete: 'Play again' }[mode]);
}
export function hud(
  p: Puzzle,
  target: Target | null,
  near: boolean,
  message: string,
  guide: boolean,
  locked: boolean,
  hintLevel = 0,
) {
  write('chapter', '11:59:59   ·   0' + p.stage + '   ' + chapters[p.stage]);
  write('task', p.task);
  write('status', p.status(target));
  const active = target && target !== 'door' && target !== 'source' && p.time.left(target) > 0;
  el('status').style.color = active
    ? '#ffce76'
    : target === 'source'
      ? p.time.available
        ? '#ffda98'
        : '#cec5ae'
      : '#dceefa';
  write('dialHint', p.stage === 2 ? 'Scroll or press 1–2' : 'Scroll or press 1–8');
  write('selected', String(p.selected));
  write('amount', fmt(p.time.held));
  bars.forEach((b, i) => {
    const fill = Math.min(1, Math.max(0, p.time.held - i));
    b.classList.toggle('lit', fill === 1);
    b.style.backgroundImage =
      fill > 0 && fill < 1
        ? 'linear-gradient(to right, var(--gold) ' +
          fill * 100 +
          '%,transparent ' +
          fill * 100 +
          '%)'
        : '';
  });
  write('prompt', p.hint(target, near));
  el('cross').classList.toggle('aim', near);
  write('notice', message);
  write(
    'progress',
    !p.exploring && (p.stage !== 1 || !p.time.available || target === 'gear') ? p.liftStatus : '',
  );
  el('guide').hidden = false;
  if (hintLevel) {
    write(
      'guide',
      clue(p, hintLevel === 2) + (hintLevel === 1 ? '    ·    H  More' : '    ·    H  Hide'),
    );
    return;
  }
  if (p.stage !== 1) {
    const reclaim = active && p.time.held < 10 && target !== 'gear';
    write('guide', reclaim ? 'C   Recover unused time    ·    H   Hint    ·    T   Retry' : p.tip);
    return;
  }
  if (!p.time.available) {
    write(
      'guide',
      p.open
        ? 'Walk through the gate'
        : p.time.demand
          ? p.time.elapsed > 0 && !p.time.queued
            ? 'The wheel keeps its progress. Set ' +
              p.time.demand +
              ' s with ' +
              p.time.demand +
              ' and press Q.'
            : 'Scroll to set seconds   ·   Q gives time to the wheel   ·   H Hint'
          : 'The gate will open when the wheel finishes turning.',
    );
    return;
  }
  if (!guide && locked) {
    write('guide', 'E   Extract time    ·    H   Hint and aim guide');
    return;
  }
  if (!locked)
    write('guide', 'WASD Move   ·   Drag or arrows to look   ·   E Extract   ·   H Hint');
  else
    write(
      'guide',
      'WASD Move　 ·　 Mouse Look　 ·　 E Extract　 ·　 Q Transfer　 ·　 H Hint　 ·　 Esc Pause',
    );
}
// Short, directional motes from reticle to reservoir and back.
export function stream(extract: boolean) {
  for (let i = 0; i < 9; i++) {
    const mote = document.createElement('i');
    mote.className = 'mote';
    el('hud').append(mote);
    const curve = Array.from({ length: 13 }, (_, j) => {
      const u = extract ? j / 12 : 1 - j / 12;
      const wave = Math.sin(Math.PI * u);
      const x = -40 * u + wave * (i - 4) * 0.72,
        y = 42 * u * u + wave * Math.sin(i) * 3;
      return {
        opacity: wave,
        transform: 'translate(' + x + 'vw,' + y + 'vh) scale(' + (1 + wave) + ')',
      };
    });
    mote.animate(curve, { duration: 520, delay: i * 21 }).onfinish = () => mote.remove();
  }
}
