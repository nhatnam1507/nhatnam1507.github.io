import { expect, test } from 'vitest';
import { viewCv } from '@/usecases/view-cv';
import { fixtureProfile } from '../fixtures/profile';

test('viewCv presents the loaded profile', async () => {
  const view = await viewCv({ loadProfile: async () => fixtureProfile(), present: (v) => v });
  expect(view).toEqual({ profile: fixtureProfile() });
});
