// Use case: check the CV against the domain rules.
import { validateProfile, type ValidationError } from '@/domain/profile-rules';
import type { Profile } from '@/domain/types';
import type { LoadProfile, Present } from './ports';

export interface CvValidation {
  profile: Profile;
  /** empty when the CV is valid */
  errors: ValidationError[];
}

export async function validateCv<R>(
  { loadProfile, present }: { loadProfile: LoadProfile; present: Present<CvValidation, R> },
  now: Date,
): Promise<R> {
  const profile = await loadProfile();
  return present({ profile, errors: validateProfile(profile, { now }) });
}
