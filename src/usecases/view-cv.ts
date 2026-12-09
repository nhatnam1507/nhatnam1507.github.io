// Use case: view the printable CV.
import type { Profile } from '@/domain/types';
import type { LoadProfile, Present } from './ports';

export interface CvView {
  profile: Profile;
}

export async function viewCv<R>({
  loadProfile,
  present,
}: {
  loadProfile: LoadProfile;
  present: Present<CvView, R>;
}): Promise<R> {
  return present({ profile: await loadProfile() });
}
