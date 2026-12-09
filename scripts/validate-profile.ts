// Controller for the validateCv use case, with its CLI presenter. Exit code 1 on any error.
// Usage: npm run validate
// In GitHub Actions each error is also emitted as an annotation on the
// offending line of src/gateways/profile-data.ts, so it shows up in the PR diff.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Profile } from '../src/domain/types';
import { loadProfile } from '../src/gateways/load-profile';
import { validateCv, type CvValidation } from '../src/usecases/validate-cv';

const FILE = 'src/gateways/profile-data.ts';
const source = await readFile(fileURLToPath(new URL(`../${FILE}`, import.meta.url)), 'utf8');
const lines = source.split('\n');

// 'profile.experience[2].bullets[1]' → the value at that path
const valueAt = (profile: Profile, path: string): unknown =>
  path
    .replace(/^profile\.?/, '')
    .split(/\.|\[(\d+)\]/)
    .filter(Boolean)
    .reduce<unknown>((v, k) => (v == null ? v : (v as Record<string, unknown>)[k]), profile);

// best-effort line number: where the offending value appears in the source.
// Missing values point at their parent; objects at their first string field.
function lineOf(profile: Profile, path: string): number {
  const v = valueAt(profile, path);
  if (v === undefined) {
    const parent = path.replace(/(\.[A-Za-z]+|\[\d+\])$/, '');
    return parent && parent !== path ? lineOf(profile, parent) : 1;
  }
  const field = v && typeof v === 'object' ? Object.entries(v).find(([, x]) => typeof x === 'string') : null;
  const needle = typeof v === 'string' ? v : field ? `${field[0]}: '${field[1]}'` : String(v);
  const i = needle ? lines.findIndex((l) => l.includes(needle)) : -1;
  return i >= 0 ? i + 1 : 1;
}

/** Prints the result to the terminal (and as CI annotations) and returns the exit code. */
function report({ profile, errors }: CvValidation): number {
  if (!errors.length) {
    console.log(`✓ ${FILE} is valid (${profile.experience.length} roles, ${profile.certificates.length} certificates)`);
    return 0;
  }

  const inCI = process.env.GITHUB_ACTIONS === 'true';
  console.error(`✗ ${FILE} has ${errors.length} problem${errors.length > 1 ? 's' : ''}:\n`);
  for (const { path, message } of errors) {
    const line = lineOf(profile, path);
    console.error(`  ${FILE}:${line}  ${path} ${message}`);
    if (inCI) console.log(`::error file=${FILE},line=${line},title=Invalid CV data::${path} ${message}`);
  }
  return 1;
}

process.exit(await validateCv({ loadProfile, present: report }, new Date()));
