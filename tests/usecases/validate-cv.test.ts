import { describe, expect, test } from 'vitest';
import type { Profile } from '@/domain/types';
import { validateCv } from '@/usecases/validate-cv';
import { fixtureProfile } from '../fixtures/profile';

const NOW = new Date('2026-09-28T12:00:00+07:00');
const run = (profile: Profile) => validateCv({ loadProfile: async () => profile, present: (v) => v }, NOW);

describe('validateCv', () => {
  test('a valid profile has no errors', async () => {
    const profile = fixtureProfile();
    expect(await run(profile)).toEqual({ profile, errors: [] });
  });

  test('a broken profile reports its errors', async () => {
    const broken = fixtureProfile();
    broken.experience[0].start = 'March 2024';
    const { errors } = await run(broken);
    expect(errors.map((e) => e.path)).toContain('profile.experience[0].start');
  });
});
