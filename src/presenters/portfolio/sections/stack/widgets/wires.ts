// SVG wires between diagram boxes, re-measured on layout changes, with
// packets riding them via <animateMotion>. Negative `begin` offsets mean
// every packet is already in flight (none parks at the SVG origin). On top,
// "couriers" are the larger packets of the scroll-driven request.
import { $req, $$ } from '@/presenters/shared/dom';
import { isDesktop } from '@/presenters/shared/env';
import type { NodeId, WireKind } from '../content';

const PACKETS_PER_WIRE = 3;
const COURIERS = 2;

/** A box measured relative to the board: left, top, right, bottom. */
export interface Rect {
  l: number;
  t: number;
  r: number;
  b: number;
}

type WireDef = readonly [id: string, from: NodeId, to: NodeId, kind: WireKind];

/** Path from box A to box B: straight down if B sits under A, down-and-across
 *  if B is below but to the side, otherwise a horizontal S-curve. */
export function route(A: Rect, B: Rect): string {
  if (B.t >= A.b) {
    const l = Math.max(A.l, B.l),
      r = Math.min(A.r, B.r);
    if (r > l) {
      const x = (l + r) / 2;
      return `M ${x} ${A.b} L ${x} ${B.t}`;
    }
    const x = (A.l + A.r) / 2,
      y = (B.t + B.b) / 2;
    return `M ${x} ${A.b} C ${x} ${y}, ${x} ${y}, ${B.l} ${y}`;
  }
  const y1 = (A.t + A.b) / 2,
    y2 = (B.t + B.b) / 2,
    mx = (A.r + B.l) / 2;
  return `M ${A.r} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${B.l} ${y2}`;
}

export interface Wires {
  /** (re)measure the boxes and route every wire */
  layout(): void;
  /** the request's packets, hidden until `is-on` (call after the first layout) */
  couriers(): SVGGElement[];
  /** the point `t` (0‥1) of the way along a wire */
  pointAt(id: string, t: number): { x: number; y: number };
  play(): void;
  pause(): void;
}

export function createWires(board: HTMLElement, svg: SVGSVGElement, wires: readonly WireDef[]): Wires {
  const boxEl = (id: NodeId) => $req(`[data-box="${id}"]`, board);
  /** routed wires with their measured length */
  const routed = new Map<string, { path: SVGPathElement; length: number }>();
  let built = false;

  const build = () => {
    svg.innerHTML = `
      <path class="wire-drop js-drops" d=""/>
      ${wires.map(([id, , , kind]) => `<path id="${id}" class="wire wire-${kind}" pathLength="1" d=""/>`).join('')}
      <g class="packets">
        ${wires
          .flatMap(([id, , , kind]) =>
            Array.from(
              { length: PACKETS_PER_WIRE },
              (_, k) => `
          <circle class="pk pk-${kind}" r="${kind === 'flow' ? 3.2 : 2.6}">
            <animateMotion dur="${kind === 'flow' ? 1.8 : 2.6}s" begin="-${(k * (kind === 'flow' ? 0.6 : 0.87)).toFixed(2)}s" repeatCount="indefinite" rotate="auto">
              <mpath href="#${id}"/>
            </animateMotion>
          </circle>`,
            ),
          )
          .join('')}
      </g>
      ${'<g class="courier"><circle r="13"/><circle r="6"/></g>'.repeat(COURIERS)}`;
    svg.pauseAnimations();
    built = true;
  };

  const layout = () => {
    if (!isDesktop()) return;
    if (!built) build();
    const b = board.getBoundingClientRect();
    const scale = b.width / board.offsetWidth || 1; // the board may be scaled to fit
    const rect = (el: HTMLElement): Rect => {
      const r = el.getBoundingClientRect();
      return {
        l: (r.left - b.left) / scale,
        t: (r.top - b.top) / scale,
        r: (r.right - b.left) / scale,
        b: (r.bottom - b.top) / scale,
      };
    };
    svg.setAttribute('viewBox', `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
    wires.forEach(([id, from, to]) => {
      const path = $req<SVGPathElement>(`#${id}`, svg);
      path.setAttribute('d', route(rect(boxEl(from)), rect(boxEl(to))));
      routed.set(id, { path, length: path.getTotalLength() });
    });
    // "runs on" drops from each box above the platform band
    const P = rect(boxEl('plat'));
    $req('.js-drops', svg).setAttribute(
      'd',
      (['api', 'svc', 'data', 'obs'] as const)
        .map((id) => {
          const X = rect(boxEl(id));
          const x = (X.l + X.r) / 2;
          return x > P.l && x < P.r ? `M ${x} ${X.b} L ${x} ${P.t}` : '';
        })
        .join(' '),
    );
  };

  return {
    layout,
    couriers: () => $$<SVGGElement>('.courier', svg),
    pointAt(id, t) {
      const wire = routed.get(id);
      if (!wire) throw new Error(`Wire "${id}" is not laid out`);
      return wire.path.getPointAtLength(t * wire.length);
    },
    play: () => svg.unpauseAnimations(),
    pause: () => svg.pauseAnimations(),
  };
}
