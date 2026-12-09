// One request travelling through the diagram, driven by scroll progress: a
// glowing packet rides the wires while the box (and tools) it reaches light up.
// A pure function of progress, so scrolling back simply rewinds it.
import { $$, $req } from '@/presenters/shared/dom';
import { HOPS, IDLE_CAPTION, type Hop } from '../content';
import type { Wires } from './wires';

/** Share of the scroll spent idle before the request, and holding the response. */
const LEAD = 0.08;
const HOLD = 0.1;
/** Share of each hop spent on the wire; the rest dwells on the box it reached. */
const TRAVEL = 0.55;

export interface Frame {
  /** index of the current hop, -1 before the request starts */
  hop: number;
  /** how far the packet is along its wire, 0‥1 (1 = arrived) */
  travel: number;
}

/** Where the request is at a scroll progress of 0‥1. */
export function frameAt(progress: number, hops: number): Frame {
  const p = (progress - LEAD) / (1 - LEAD - HOLD);
  if (p <= 0) return { hop: -1, travel: 0 };
  const x = Math.min(p, 1) * hops;
  const hop = Math.min(hops - 1, Math.floor(x));
  return { hop, travel: Math.min(1, (x - hop) / TRAVEL) };
}

interface RequestParts {
  board: HTMLElement;
  caption: HTMLElement;
  wires: Wires;
}

export function createRequest({ board, caption, wires }: RequestParts) {
  let shown = '';
  const packets = wires.couriers();

  const light = (selector: string, cls: string, isOn: (el: HTMLElement) => boolean) =>
    $$(selector, board).forEach((el) => el.classList.toggle(cls, isOn(el)));

  /** Everything that only changes when the packet leaves or reaches a box. */
  const show = (hop: number, arrived: boolean) => {
    const current: Hop | undefined = HOPS[hop];
    // the sender stays lit until the packet arrives
    const lit: Hop | undefined = arrived ? current : HOPS[hop - 1];
    const boxes: readonly string[] = lit?.boxes ?? [];
    const tools: readonly string[] = lit?.tools ?? [];
    const hot: readonly string[] = current?.moves.map((m) => m.wire) ?? [];
    caption.textContent = current?.caption ?? IDLE_CAPTION;
    light('.ab', 'is-hit', (el) => boxes.includes(el.dataset.box ?? ''));
    light('.an', 'is-hit', (el) => tools.includes(el.dataset.k ?? ''));
    light('.wire', 'is-hot', (el) => hot.includes(el.id));
    // ambient traffic steps back while the request is in flight
    board.classList.toggle('is-tracing', hop >= 0 && !(hop === HOPS.length - 1 && arrived));
  };

  const render = (progress: number) => {
    const { hop, travel } = frameAt(progress, HOPS.length);
    const arrived = travel === 1;
    const key = `${hop}:${arrived}`;
    if (key !== shown) {
      shown = key;
      show(hop, arrived);
    }
    const moves = HOPS[hop]?.moves ?? [];
    packets.forEach((packet, i) => {
      const move = moves[i];
      packet.classList.toggle('is-on', !!move && !arrived);
      if (!move) return;
      const { x, y } = wires.pointAt(move.wire, move.back ? 1 - travel : travel);
      packet.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });
  };

  return { render, reset: () => render(0) };
}

/** The caption once the request has come back (phones and reduced motion). */
export const finalCaption = (): string => HOPS[HOPS.length - 1]?.caption ?? IDLE_CAPTION;

/** The boxes the request passes through, for layouts without wires. */
export const requestBoxes = (board: HTMLElement): HTMLElement[] =>
  [...new Set(HOPS.flatMap((hop) => [...hop.boxes]))]
    .filter((id) => id !== 'client') // hidden on phones
    .map((id) => $req(`[data-box="${id}"]`, board));
