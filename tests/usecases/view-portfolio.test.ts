import { describe, expect, test } from 'vitest';
import { careerStats, toRoles } from '@/domain/career';
import { viewPortfolio } from '@/usecases/view-portfolio';
import { fixtureProfile } from '../fixtures/profile';

const NOW = new Date('2026-09-28T12:00:00+07:00');
const run = (now = NOW) => viewPortfolio({ loadProfile: async () => fixtureProfile(), present: (v) => v }, now);

describe('viewPortfolio', () => {
  test('presents the loaded profile with oldest-first roles and their stats', async () => {
    const view = await run();
    const roles = toRoles(fixtureProfile().experience, NOW);
    expect(view.profile).toEqual(fixtureProfile());
    expect(view.roles).toEqual(roles);
    expect(view.roles[0].company).not.toBe(fixtureProfile().experience[0].company); // newest-first input, oldest-first output
    expect(view.stats).toEqual(careerStats(fixtureProfile(), roles, NOW));
    expect(view.now).toBe(NOW);
  });

  test('is deterministic for a fixed now', async () => {
    expect(await run()).toEqual(await run());
  });

  test('returns whatever the presenter returns', async () => {
    const out = await viewPortfolio({ loadProfile: async () => fixtureProfile(), present: (v) => v.roles.length }, NOW);
    expect(out).toBe(fixtureProfile().experience.length);
  });
});
