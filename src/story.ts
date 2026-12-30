import type { Stage } from './layout.ts';
export const echoes = [
  {
    x: -3.68,
    y: 0.77,
    z: 2.38,
    name: 'The cup',
    text: '“Two cups, Ama. You said you’d be home by noon.” The Clockmaker’s tea is still warm.',
  },
  {
    x: -4.17,
    y: 1.49,
    z: 7.82,
    name: 'The falling jar',
    text: '“The ridge is breaking! Ring the bell!” A hand lets go of the jar. The whole street looks up.',
  },
  {
    x: 2.65,
    y: 1.35,
    z: 2.91,
    name: 'A letter from the mill',
    text: '“My child, I rewound the old disaster engine. I borrowed one second from every living thing. The slide stopped. So did you.”',
  },
  {
    x: 2.65,
    y: 1.35,
    z: 2.91,
    name: 'The watch bell',
    text: '“You carry my missing relay. Set the anchors. One returned second can bring us back to the world. I can’t promise the ridge will hold.”',
  },
];
export function nearby(stage: Stage, x: number, z: number) {
  const echo = echoes[stage - 1];
  return echo && Math.hypot(x - echo.x, z - echo.z) < 3.14 ? echo : undefined;
}
export const discover = (mask: number, stage: Stage) =>
  stage <= 4 ? mask | (1 << (stage - 1)) : mask;
export const count = (mask: number) => echoes.filter((_, i) => mask & (1 << i)).length;
export type Checkpoint = {
  stage: Stage;
  carry: number;
  mask: number;
  ticks: number;
  retries: number;
};
export type Preferences = {
  level: number;
  muted: boolean;
  voice?: number;
  music?: number;
  fps: boolean;
  options?: import('./settings.ts').Options;
};
const path = 'tls-paradox-1:';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export class Journal {
  private storage: () => Store;
  constructor(storage: () => Store = () => window.localStorage) {
    this.storage = storage;
  }
  private read(key: string) {
    try {
      return JSON.parse(this.storage().getItem(path + key) ?? 'null');
    } catch {
      return null;
    }
  }
  save(key: 'entry' | 'prefs', data: Checkpoint | Preferences | null) {
    try {
      if (data === null) this.storage().removeItem(path + key);
      else this.storage().setItem(path + key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }
  prefs(): Preferences {
    const v = this.read('prefs');
    return v &&
      [0, 1, 2].includes(v.level) &&
      typeof v.muted === 'boolean' &&
      typeof v.fps === 'boolean'
      ? v
      : { level: 1, muted: false, fps: false };
  }
  load(): Checkpoint | null {
    const c = this.read('entry');
    if (
      !c ||
      ![1, 2, 3, 4, 5].includes(c.stage) ||
      ![c.mask, c.ticks, c.retries].every((n) => Number.isSafeInteger(n) && n >= 0) ||
      c.mask > 15 ||
      typeof c.carry !== 'number' ||
      !(c.carry >= 0 && c.carry <= 10) ||
      Math.abs(c.carry * 60 - Math.round(c.carry * 60)) > 1e-8
    )
      return null;
    if (
      (c.stage === 1 && c.carry !== 0) ||
      (c.stage === 2 && c.carry !== 2) ||
      // The court has no source. It cannot produce more than the two seconds at entry.
      (c.stage === 3 && c.carry > 2) ||
      c.mask >= 2 ** c.stage
    )
      return null;
    return c;
  }
}
