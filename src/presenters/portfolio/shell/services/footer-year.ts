// Keeps the footer's copyright year live: the markup ships with the build-time
// year (also the no-JS fallback), and this replaces it with the current one.
import { onAbort } from '@/presenters/shared/abort';
import { $req } from '@/presenters/shared/dom';
import { createLoop } from '@/presenters/shared/motion';
import { yearIn } from '@/presenters/shared/time';

/** Show the current Hanoi year now, and roll it over at New Year on a page left open. */
export function startFooterYear(signal: AbortSignal): void {
  const el = $req('.js-year');
  const tick = () => {
    const year = yearIn(new Date());
    if (el.textContent !== year) el.textContent = year;
  };
  tick();
  const loop = createLoop([[tick, 1000]]);
  loop.start();
  onAbort(signal, loop.stop);
}
