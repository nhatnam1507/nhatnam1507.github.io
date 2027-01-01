import { describe, expect, it } from 'vitest';
import { yearIn } from '@/presenters/shared/time';

describe('yearIn', () => {
  it('rolls over at midnight in Hanoi, not UTC', () => {
    expect(yearIn(new Date('2026-12-31T16:59:59Z'))).toBe('2026');
    expect(yearIn(new Date('2026-12-31T17:00:00Z'))).toBe('2027');
  });
});
