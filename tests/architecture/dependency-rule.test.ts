// The dependency rule, cell by cell. This file is the specification: it keeps its own
// copy of the matrix (written independently of eslint.config.mjs, on purpose) and
// checks that ESLint agrees, for alias and relative imports alike. A missing or
// weakened lint rule fails here. Change the matrix here and in the config together.
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const RULES = new Set(['import/no-restricted-paths', '@typescript-eslint/no-restricted-imports']);
const eslint = new ESLint({ cwd: ROOT });

/** ✓ allowed · T `import type` only · ✗ forbidden */
type Cell = '✓' | 'T' | '✗';

/** A real file of each place: it imports (as the linted file) and is imported (as the target). */
const FILES = {
  domain: 'src/domain/career.ts',
  usecases: 'src/usecases/view-cv.ts',
  gateways: 'src/gateways/load-profile.ts',
  presenters: 'src/presenters/shared/dom.ts',
  app: 'src/app/(print)/cv/page.tsx',
} as const;
const TARGETS = {
  domain: 'src/domain/types.ts',
  usecases: 'src/usecases/ports.ts',
  gateways: 'src/gateways/profile-data.ts',
  presenters: 'src/presenters/shared/site.ts',
  app: 'src/app/(print)/layout.tsx',
} as const;
type Layer = keyof typeof FILES;

const LAYERS: Record<Layer, Record<Layer, Cell>> = {
  domain: { domain: '✓', usecases: '✗', gateways: '✗', presenters: '✗', app: '✗' },
  usecases: { domain: '✓', usecases: '✓', gateways: '✗', presenters: '✗', app: '✗' },
  gateways: { domain: '✓', usecases: 'T', gateways: '✓', presenters: '✗', app: '✗' },
  presenters: { domain: '✓', usecases: 'T', gateways: '✗', presenters: '✓', app: '✗' },
  app: { domain: '✓', usecases: '✓', gateways: '✓', presenters: '✓', app: '✓' },
};

// Inside presenters/.
const P = 'src/presenters';
const PRESENTER_FILES = {
  shared: `${P}/shared/dom.ts`,
  shell: `${P}/portfolio/shell/registry.ts`,
  'section hero': `${P}/portfolio/sections/hero/content.ts`,
  'present-portfolio': `${P}/portfolio/present-portfolio.tsx`,
  cv: `${P}/cv/format.ts`,
} as const;
const PRESENTER_TARGETS = {
  shared: `${P}/shared/site.ts`,
  'shell/contract': `${P}/portfolio/shell/contract.ts`,
  'shell/registry': `${P}/portfolio/shell/registry.ts`,
  'own section folder': `${P}/portfolio/sections/hero/View.tsx`,
  'another section': `${P}/portfolio/sections/about/content.ts`,
  cv: `${P}/cv/CvSheet.tsx`,
} as const;
type PresenterFrom = keyof typeof PRESENTER_FILES;
type PresenterTo = keyof typeof PRESENTER_TARGETS;

const PRESENTERS: Record<PresenterFrom, Partial<Record<PresenterTo, Cell>>> = {
  shared: { shared: '✓', 'shell/contract': '✗', 'shell/registry': '✗', 'another section': '✗', cv: '✗' },
  shell: { shared: '✓', 'shell/contract': '✓', 'shell/registry': '✓', 'another section': '✓', cv: '✗' },
  'section hero': {
    shared: '✓',
    'shell/contract': '✓',
    'shell/registry': '✗',
    'own section folder': '✓',
    'another section': '✗',
    cv: '✗',
  },
  'present-portfolio': {
    shared: '✓',
    'shell/contract': '✓',
    'shell/registry': '✓',
    'another section': '✗',
    cv: '✗',
  },
  cv: { shared: '✓', 'shell/contract': '✗', 'shell/registry': '✗', 'another section': '✗', cv: '✓' },
};

// Library fences: which places may import each library.
const FENCE_FILES = {
  domain: FILES.domain,
  usecases: FILES.usecases,
  gateways: FILES.gateways,
  presenters: FILES.presenters,
  'presenters/shared/lib.ts': `${P}/shared/lib.ts`,
  'shell/runtime.tsx': `${P}/portfolio/shell/runtime.tsx`,
  'shell/scene': `${P}/portfolio/shell/scene/scene.ts`,
  app: FILES.app,
} as const;
type FencePlace = keyof typeof FENCE_FILES;
const PRESENTER_PLACES: FencePlace[] = ['presenters', 'presenters/shared/lib.ts', 'shell/runtime.tsx', 'shell/scene'];

const FENCES: { modules: string[]; allowedIn: FencePlace[] }[] = [
  { modules: ['next', 'next/link'], allowedIn: ['app'] },
  { modules: ['gsap', 'gsap/ScrollTrigger', 'lenis'], allowedIn: ['presenters/shared/lib.ts'] },
  { modules: ['@gsap/react'], allowedIn: ['shell/runtime.tsx'] },
  { modules: ['three'], allowedIn: ['shell/scene'] },
  { modules: ['react', 'react-dom', 'react-dom/server'], allowedIn: [...PRESENTER_PLACES, 'app'] },
];

// ── cases ──────────────────────────────────────────────────────────────────────

interface Case {
  name: string;
  file: string;
  code: string;
  allowed: boolean;
}

const alias = (target: string) => '@/' + target.replace(/^src\//, '').replace(/\.tsx?$/, '');
function relativeTo(file: string, target: string): string {
  const path = relative(dirname(file), target).replace(/\.tsx?$/, '');
  return path.startsWith('.') ? path : `./${path}`;
}

/** Alias and relative forms; type and value imports, as the cell demands. */
function importCases(label: string, file: string, target: string, cell: Cell): Case[] {
  const specifiers: [string, string][] = [
    ['alias', alias(target)],
    ['relative', relativeTo(file, target)],
  ];
  return specifiers.flatMap(([form, spec]) => [
    {
      name: `${label} (${form}, value) is ${cell === '✓' ? 'allowed' : 'forbidden'}`,
      file,
      code: `import { x } from '${spec}';\n`,
      allowed: cell === '✓',
    },
    {
      name: `${label} (${form}, type) is ${cell === '✗' ? 'forbidden' : 'allowed'}`,
      file,
      code: `import type { X } from '${spec}';\n`,
      allowed: cell !== '✗',
    },
  ]);
}

const cases: Case[] = [
  ...Object.entries(LAYERS)
    .flatMap(([from, row]) => Object.entries(row).map(([to, cell]) => ({ from: from as Layer, to: to as Layer, cell })))
    .flatMap(({ from, to, cell }) => importCases(`${from} → ${to}`, FILES[from], TARGETS[to], cell)),

  ...Object.entries(PRESENTERS).flatMap(([from, row]) =>
    Object.entries(row).flatMap(([to, cell]) =>
      importCases(
        `presenters: ${from} → ${to}`,
        PRESENTER_FILES[from as PresenterFrom],
        PRESENTER_TARGETS[to as PresenterTo],
        cell,
      ),
    ),
  ),

  ...FENCES.flatMap(({ modules, allowedIn }) =>
    modules.flatMap((mod) =>
      Object.entries(FENCE_FILES).map(([place, file]) => {
        const allowed = allowedIn.includes(place as FencePlace);
        return {
          name: `${place} → '${mod}' is ${allowed ? 'allowed' : 'forbidden'}`,
          file,
          code: `import { x } from '${mod}';\n`,
          allowed,
        };
      }),
    ),
  ),
];

async function boundaryErrors({ file, code }: Case): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: resolve(ROOT, file) });
  return result.messages.filter((m) => m.ruleId && RULES.has(m.ruleId)).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('the dependency rule', () => {
  test('covers every layer pair, presenter pair and library fence', () => {
    expect(cases.length).toBeGreaterThan(150);
  });

  test.each(cases)('$name', async (c) => {
    const errors = await boundaryErrors(c);
    if (c.allowed) expect(errors).toEqual([]);
    else expect(errors.length).toBeGreaterThan(0);
  });
});
