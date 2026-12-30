export type Options = {
  volume: number;
  sensitivity: number;
  fov: number;
  reduced: boolean;
  large: boolean;
  guide: boolean;
};
export function options(v?: Partial<Options>): Options {
  const value = (n: unknown, lo: number, hi: number, d: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d;
  return {
    volume: value(v?.volume, 0, 100, 80),
    sensitivity: value(v?.sensitivity, 40, 180, 100),
    fov: value(v?.fov, 55, 85, 67),
    reduced: v?.reduced === true,
    large: v?.large === true,
    guide: v?.guide !== false,
  };
}
export function configure(initial: Options, onChange: (v: Options) => void) {
  const dialog = document.querySelector<HTMLDialogElement>('#preferences')!;
  const open = document.getElementById('settings')!;
  open.onclick = () => dialog.showModal();
  for (const id of ['volume', 'sensitivity', 'fov', 'reduced', 'large', 'guide'] as const) {
    const input = document.getElementById('opt-' + id) as HTMLInputElement;
    const display = document.getElementById('val-' + id);
    const sync = () => {
      if (display) display.textContent = input.value + (id === 'fov' ? '°' : '%');
    };
    if (input.type === 'range') input.value = String(initial[id]);
    else input.checked = !!initial[id];
    sync();
    input.oninput = () => {
      const v = input.type === 'range' ? input.valueAsNumber : input.checked;
      Object.assign(initial, { [id]: v });
      sync();
      onChange(initial);
    };
  }
  onChange(initial);
  return dialog;
}
