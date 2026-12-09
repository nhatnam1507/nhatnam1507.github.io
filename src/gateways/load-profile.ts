// Where the CV comes from. Today it is embedded at build time (profile-data.ts).
// To read it from an API instead, change only this function: the use cases and
// the domain stay as they are.
import type { LoadProfile } from '@/usecases/ports';
import { profile } from './profile-data';

export const loadProfile: LoadProfile = async () => profile;
