import { describe, expect, it } from 'vitest';
import { careerStats, toRoles } from '@/domain/career';
import { DAY, LOG_LINES, PROCESSES, readmeTokens, slis } from '@/presenters/portfolio/sections/about/content';
import { fixtureProfile } from '../../../../fixtures/profile';

const NOW = new Date('2026-03-15T00:00:00Z');

function context() {
  const profile = fixtureProfile();
  const roles = toRoles(profile.experience, NOW);
  return { profile, stats: careerStats(profile, roles, NOW) };
}

describe('about slis', () => {
  it('derives the hats and role tiles from the profile', () => {
    const ctx = context();
    const tiles = slis(ctx);
    expect(tiles).toHaveLength(4);
    expect(tiles[0]).toMatchObject({ to: 2, label: 'hats worn', note: 'backend · cloud' });
    expect(tiles[3]).toMatchObject({ to: ctx.stats.roles, label: 'roles shipped' });
    expect(tiles[3]?.note).toBe(`${ctx.stats.employers} companies`);
  });

  it('keeps the static tiles stable', () => {
    const tiles = slis(context());
    expect(tiles[1]).toMatchObject({ to: 4, suffix: '+', label: 'industries' });
    expect(tiles[2]).toMatchObject({ to: 0, label: 'friday deploys' });
  });
});

describe('readmeTokens', () => {
  it('weaves the career years into the text', () => {
    const { stats } = context();
    const text = readmeTokens({ stats })
      .map(([, t]) => t)
      .join('');
    expect(text).toContain(`${stats.years} yrs: C++ SCADA → Go on k8s`);
    expect(text.startsWith('# nam.nguyen\n')).toBe(true);
  });

  it('uses only the readme classes the CSS defines', () => {
    const classes = new Set(readmeTokens(context()).map(([cls]) => cls));
    expect([...classes].sort()).toEqual(['', 'b', 'h', 'm', 'r']);
  });
});

describe('content tables', () => {
  it('has a coffee and bugs reading for every hour of the day', () => {
    expect(DAY.coffee).toHaveLength(13);
    expect(DAY.bugs).toHaveLength(DAY.coffee.length);
    expect(DAY.note.at).toBeLessThan(DAY.bugs.length);
  });

  it('has exactly one process that gets killed, with unique pids', () => {
    expect(PROCESSES.filter((p) => 'killed' in p)).toHaveLength(1);
    expect(new Set(PROCESSES.map((p) => p.pid)).size).toBe(PROCESSES.length);
  });

  it('only uses log levels that have a style', () => {
    const levels = new Set(LOG_LINES.map(([level]) => level));
    expect([...levels].sort()).toEqual(['DEBUG', 'ERROR', 'INFO', 'WARN']);
  });
});
