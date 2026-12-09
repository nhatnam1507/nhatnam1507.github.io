// The scroll-driven request: its route is data and its timing is pure.
import { describe, expect, test } from 'vitest';
import { HOPS, WIRES, toolAt, type Hop, type NodeId } from '@/presenters/portfolio/sections/stack/content';
import { frameAt } from '@/presenters/portfolio/sections/stack/widgets/request';

/** Where a move starts and ends, following the wire's direction. */
function ends(move: Hop['moves'][number]): { from: NodeId; to: NodeId } {
  const wire = WIRES.find(([id]) => id === move.wire);
  if (!wire) throw new Error(`Unknown wire "${move.wire}"`);
  const [, from, to] = wire;
  return move.back ? { from: to, to: from } : { from, to };
}

describe('HOPS', () => {
  const legs = HOPS.map((hop) => hop.moves.map(ends));

  test('is one unbroken round trip from the client', () => {
    let at: NodeId = 'client';
    for (const [leg] of legs) {
      expect(leg?.from).toBe(at);
      at = leg?.to ?? at;
    }
    expect(at).toBe('client');
  });

  test('reaches every layer on the way', () => {
    const visited = new Set(HOPS.flatMap((hop) => hop.boxes));
    expect([...visited].sort()).toEqual(['api', 'client', 'data', 'idp', 'obs', 'plat', 'svc']);
  });

  test('lights every box it arrives at, and only tools of lit boxes', () => {
    HOPS.forEach((hop, i) => {
      for (const { to } of legs[i] ?? []) expect(hop.boxes, hop.caption).toContain(to);
      for (const key of hop.tools) {
        expect(() => toolAt(key), key).not.toThrow();
        expect(hop.boxes, `${hop.caption}: ${key}`).toContain(key.split(':')[0]);
      }
    });
  });

  test('never needs more packets than the diagram draws', () => {
    for (const hop of HOPS) {
      expect(hop.moves.length).toBeGreaterThan(0);
      expect(hop.moves.length).toBeLessThanOrEqual(2);
    }
  });
});

describe('frameAt', () => {
  test('is idle at the start and has arrived at the end', () => {
    expect(frameAt(0, 10)).toEqual({ hop: -1, travel: 0 });
    expect(frameAt(1, 10)).toEqual({ hop: 9, travel: 1 });
  });

  test('visits every hop in order, travel staying within 0‥1', () => {
    const seen: number[] = [];
    let last = -1;
    for (let i = 0; i <= 1000; i++) {
      const { hop, travel } = frameAt(i / 1000, 10);
      expect(hop).toBeGreaterThanOrEqual(last);
      expect(travel).toBeGreaterThanOrEqual(0);
      expect(travel).toBeLessThanOrEqual(1);
      if (hop !== last) seen.push(hop);
      last = hop;
    }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  test('dwells on the box after arriving', () => {
    const frames = Array.from({ length: 1001 }, (_, i) => frameAt(i / 1000, 10)).filter((f) => f.hop === 4);
    expect(frames.some((f) => f.travel < 1)).toBe(true);
    expect(frames.filter((f) => f.travel === 1).length).toBeGreaterThan(10);
  });
});
