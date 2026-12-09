// Use case: view the portfolio. Loads the CV, applies the career rules and
// hands the result to the presenter.
import { careerStats, toRoles } from '@/domain/career';
import type { CareerStats, Profile, Role } from '@/domain/types';
import type { LoadProfile, Present } from './ports';

export interface PortfolioView {
  profile: Profile;
  /** oldest first */
  roles: Role[];
  stats: CareerStats;
  /** the moment "Present" roles and durations are measured at */
  now: Date;
}

export async function viewPortfolio<R>(
  { loadProfile, present }: { loadProfile: LoadProfile; present: Present<PortfolioView, R> },
  now: Date,
): Promise<R> {
  const profile = await loadProfile();
  const roles = toRoles(profile.experience, now);
  return present({ profile, roles, stats: careerStats(profile, roles, now), now });
}
