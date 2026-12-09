import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

// ── The dependency rule ────────────────────────────────────────────────────────
// Source dependencies point inward: app → presenters / gateways → usecases → domain.
// The matrix is documented in CLAUDE.md and specified, cell by cell, in
// tests/architecture/dependency-rule.test.ts: change the two together.
// scripts/, tests/ and e2e/ are deliberately unrestricted (controllers, build tools, tests).

// Paths are relative to this file, so ESLint behaves the same from any working directory.
const ROOT = dirname(fileURLToPath(import.meta.url));
const SECTIONS = 'src/presenters/portfolio/sections';
const sectionNames = readdirSync(join(ROOT, SECTIONS), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

/** One `import/no-restricted-paths` zone: files in `target` may not import files in `from`. */
const zone = (target, from, message, except) => ({ target, from, message, ...(except && { except }) });

// Zones match the resolved file, so alias (`@/…`) and relative (`../…`) imports are judged alike.
// They also flag `import type`, so the type-only cells (gateways/presenters → usecases) are not zones.
const zones = [
  ...['src/usecases', 'src/gateways', 'src/presenters', 'src/app'].map((from) =>
    zone('src/domain', from, 'domain/ is the innermost layer: it imports nothing outside itself.'),
  ),
  ...['src/gateways', 'src/presenters', 'src/app'].map((from) =>
    zone('src/usecases', from, 'usecases/ may import only domain/: outer layers implement its ports.'),
  ),
  ...['src/presenters', 'src/app'].map((from) =>
    zone('src/gateways', from, 'gateways/ may import domain/ and types from usecases/ only.'),
  ),
  ...['src/gateways', 'src/app'].map((from) =>
    zone(
      'src/presenters',
      from,
      'presenters/ may import domain/ and types from usecases/ only; app/ wires gateways in.',
    ),
  ),
  ...['src/presenters/portfolio', 'src/presenters/cv'].map((from) =>
    zone('src/presenters/shared', from, 'presenters/shared is the UI kernel: it depends on no feature.'),
  ),
  zone('src/presenters/cv', 'src/presenters/portfolio', 'The CV and the portfolio are separate features.'),
  zone('src/presenters/portfolio', 'src/presenters/cv', 'The CV and the portfolio are separate features.'),
  zone(
    SECTIONS,
    'src/presenters/portfolio/shell',
    'A section may import only shell/contract from the shell; use ctx.services for the rest.',
    ['./contract.ts'],
  ),
  zone(
    'src/presenters/portfolio/present-portfolio.tsx',
    SECTIONS,
    'The page reaches sections only through shell/registry.ts.',
  ),
  // one zone per section folder, so a new section is covered without editing this file
  ...sectionNames.map((name) =>
    zone(`${SECTIONS}/${name}`, SECTIONS, 'Sections are independent: import only from your own folder.', [`./${name}`]),
  ),
];

// Libraries, and where each one may be imported.
const LIBRARIES = {
  next: { names: ['next'], message: 'Next.js is imported only in src/app/ (the routes).' },
  gsap: {
    names: ['gsap', 'lenis'],
    message: 'Import gsap, ScrollTrigger and Lenis from @/presenters/shared/lib.',
  },
  gsapReact: { names: ['@gsap/react'], message: '@gsap/react is used only by presenters/portfolio/shell/runtime.tsx.' },
  three: { names: ['three'], message: 'three is imported only inside presenters/portfolio/shell/scene/.' },
  react: {
    names: ['react', 'react-dom'],
    message: 'React belongs to presenters/ and app/, never to domain/, usecases/ or gateways/.',
  },
};

const USECASES_TYPE_ONLY = {
  group: ['@/usecases/*', '**/usecases/*'],
  allowTypeImports: true,
  message: 'Implement the use case ports with `import type`; only app/ (the composition root) calls use cases.',
};

/**
 * The complete `@typescript-eslint/no-restricted-imports` options for one group of files.
 * Options of one rule don't merge across flat-config blocks (the last matching block wins),
 * so every block states its full list: all libraries except `allow`, plus the type-only rule.
 */
function restrict({ allow = [], usecasesTypeOnly = false }) {
  const fenced = Object.entries(LIBRARIES).filter(([key]) => !allow.includes(key));
  return {
    'no-restricted-imports': 'off',
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        paths: fenced.flatMap(([, { names, message }]) => names.map((name) => ({ name, message }))),
        patterns: [
          ...fenced.map(([, { names, message }]) => ({ group: names.map((n) => `${n}/*`), message })),
          ...(usecasesTypeOnly ? [USECASES_TYPE_ONLY] : []),
        ],
      },
    ],
  };
}

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // `/` and `/cv` use separate root layouts, so links between them are plain <a> (a full page load).
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
  {
    // Validation tests feed the rules data the type system would reject on purpose.
    files: ['tests/**/*.test.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },

  // Layer and feature boundaries.
  { files: ['src/**'], rules: { 'import/no-restricted-paths': ['error', { basePath: ROOT, zones }] } },

  // Type-only imports and library fences. General blocks first, exceptions last (the last match wins).
  { files: ['src/domain/**', 'src/usecases/**'], rules: restrict({}) },
  { files: ['src/gateways/**'], rules: restrict({ usecasesTypeOnly: true }) },
  { files: ['src/presenters/**'], rules: restrict({ allow: ['react'], usecasesTypeOnly: true }) },
  { files: ['src/presenters/shared/lib.ts'], rules: restrict({ allow: ['react', 'gsap'], usecasesTypeOnly: true }) },
  {
    files: ['src/presenters/portfolio/shell/runtime.tsx'],
    rules: restrict({ allow: ['react', 'gsapReact'], usecasesTypeOnly: true }),
  },
  {
    files: ['src/presenters/portfolio/shell/scene/**'],
    rules: restrict({ allow: ['react', 'three'], usecasesTypeOnly: true }),
  },
  { files: ['src/app/**'], rules: restrict({ allow: ['react', 'next'] }) },

  globalIgnores(['.claude/**', 'out/**', '.next/**', 'dist/**', 'node_modules/**', 'next-env.d.ts']),
]);
