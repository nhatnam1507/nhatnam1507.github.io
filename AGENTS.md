<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Agent instructions

This is the single source of instructions for AI coding agents. `CLAUDE.md` only imports this file, so put every agent rule here. The human overview, including the architecture diagrams, is in [README.md](README.md). Read it once for the big picture, and keep its explanations out of this file.

**Project:** a Next.js 16 App Router portfolio in strict TypeScript, built as a static export (`out/`) for GitHub Pages. There is no server runtime. It has two pages: the scrollytelling portfolio (`/`) and the printable A4 CV (`/cv`), which is also rendered to PDF.

## Commands

| Task | Command |
| --- | --- |
| Dev server (StrictMode: effects mount twice) | `npm run dev` → http://localhost:3000 |
| Full gate, the same as CI | `npm run check` (validate, format:check, lint, typecheck, test, build) |
| One test file / by name | `npx vitest run tests/career.test.ts` · `npx vitest run -t "dates must"` |
| E2E against `out/` | `npm run build && npm run e2e` |
| PDF from `out/cv.html` | `npm run pdf` (or `npm run pdf -- --out dist/cv.pdf`) |
| Validate the CV only | `npm run validate` |
| Fix formatting | `npm run format` |
| Serve `out/` | `npm start` → :8080 |

`npm run pdf` and `npm run e2e` need Chromium: set `CHROMIUM_PATH`, or run `npx playwright install chromium`.

## Architecture rules

Clean Architecture with functional TypeScript: ports are function types and implementations are plain functions passed as arguments. Never add classes or a DI container.

| Role | Path | Contract |
| --- | --- | --- |
| Entities | `src/domain/` | Pure types and rules (`toRoles`, `careerStats`, `rolesUsing`, `validateProfile`). Imports nothing |
| Use cases + ports | `src/usecases/` | Each function is the input port. `ports.ts`: `LoadProfile = () => Promise<Profile>`, `Present<Output, R> = (output) => R` |
| Gateway | `src/gateways/` | `load-profile.ts` implements `LoadProfile`; `profile-data.ts` is the CV data |
| Presenters | `src/presenters/` | `portfolio/present-portfolio.tsx` and `cv/present-cv.tsx` implement `Present` |
| Controllers | `src/app/` routes, `scripts/validate-profile.ts` | Call the use case, passing in the gateway and presenter |

| Use case | Controller | Presenter | Output |
| --- | --- | --- | --- |
| `viewPortfolio` | `app/(portfolio)/page.tsx` | `presentPortfolio` | `PortfolioView { profile, roles, stats, now }` |
| `viewCv` | `app/(print)/cv/page.tsx` | `presentCv` | `CvView { profile }` |
| `validateCv` | `scripts/validate-profile.ts` | `report` in the same script (returns the exit code) | `CvValidation { profile, errors }` |

- To change the data source, edit only `loadProfile`. To change the presentation, pass another `present` function from the controller. Nothing in `usecases/` or `domain/` changes in either case.
- PDF download is a UI action, and `scripts/build-pdf.ts` is a build tool. Neither is a use case.
- `(portfolio)` and `(print)` are separate root layouts. Link between them with a plain `<a>`, never `next/link`.

### Dependency rule (enforced by lint)

✓ allowed · **T** `import type` only · ✗ lint error.

| from ↓ / to → | domain | usecases | gateways | presenters | app |
| --- | --- | --- | --- | --- | --- |
| **domain** | ✓ | ✗ | ✗ | ✗ | ✗ |
| **usecases** | ✓ | ✓ | ✗ | ✗ | ✗ |
| **gateways** | ✓ | **T** | ✓ | ✗ | ✗ |
| **presenters** | ✓ | **T** | ✗ | ✓ | ✗ |
| **app** | ✓ | ✓ | ✓ | ✓ | ✓ |

Inside `presenters/`:

| from ↓ / to → | shared | portfolio/shell | portfolio/sections | cv |
| --- | --- | --- | --- | --- |
| **shared** | ✓ | ✗ | ✗ | ✗ |
| **portfolio/shell** | ✓ | ✓ | ✓ (registry and behaviours list the sections) | ✗ |
| **portfolio/sections/X** | ✓ | only `shell/contract` | own folder only | ✗ |
| **portfolio/present-portfolio.tsx** | ✓ | ✓ | ✗ (goes through the registry) | ✗ |
| **cv** | ✓ | ✗ | ✗ | ✓ |

| Library | Import only in |
| --- | --- |
| `next`, `next/*` | `app/` |
| `gsap`, `gsap/*`, `lenis` | `presenters/shared/lib.ts` (import them from there) |
| `@gsap/react` | `presenters/portfolio/shell/runtime.tsx` |
| `three` | `presenters/portfolio/shell/scene/` |
| `react`, `react-dom` | `presenters/`, `app/` |

- `scripts/`, `tests/` and `e2e/` are outside the matrix and may import anything.
- Enforcement: `import/no-restricted-paths` zones in `eslint.config.mjs` (resolved paths, so alias and relative imports are judged alike), `@typescript-eslint/no-restricted-imports` for type-only imports and library fences, and `tests/architecture/dependency-rule.test.ts`. `client-only` in `lib.ts` and the scene fails the build if they reach a Server Component.
- **If you change the matrix, change `eslint.config.mjs` and the test together.**

## Portfolio sections

- `src/presenters/portfolio/shell/registry.ts` is the only place order lives. It drives page order, mount order, nav links and numbers, the HUD label, the 3D shape sequence and each kicker number (`ctx.index`). **Never hardcode a section number.**
- `behaviours.ts` uses `satisfies Record<SectionId, Behaviour>` and `SHAPES` uses `satisfies Record<ShapeName, Shape>`, so a missing entry is a type error.
- A block with `kind: 'strip'` (e.g. `marquee`) is decorative: it is not wrapped in a `<section>`, not numbered and not tracked.
- Section folder layout (`sections/<name>/`):
  - `index.ts`: `defineSection({ id, kind, label, shape, View })`. Never imports gsap.
  - `View.tsx`: a Server Component, markup only, rendered at build time.
  - `behaviour.ts`: `defineBehaviour({ mount, onReady })`, client only.
  - `<name>.css`, plus optional `content.ts` and `widgets/`.
- **To add a section:** create the folder → add the id to `SectionId` (and a `ShapeName` + `SHAPES` entry if it needs a new shape) → add it to `registry.ts` at its page position and to `behaviours.ts` → `@import` its CSS in `src/presenters/portfolio/portfolio.css` (an ordered list where cascade order matters).
- Sections never call gsap from a React `useEffect` and never reach into shell DOM. Use `ctx.services.navigate(id)`, `.exportCv()`, `.toast(html)` and `ctx.navTargets`.

`PageRuntime` (`shell/runtime.tsx`) runs everything inside one `useGSAP` effect, in this order: build ctx from `view` (`now` arrives as an ISO string) → create the scene (`null` without WebGL) → start Lenis (stopped) → jumps + export (provide `ctx.services`) → `mount` every block in registry order → reveals, cursor, tracker, footer year → boot screen → start Lenis, every `onReady`, `ScrollTrigger.refresh()`. Teardown aborts `ctx.signal`, and the `gsap.context` reverts tweens and triggers.

## React + GSAP rules

- **Behaviours must be idempotent** (StrictMode mounts twice in dev):
  - Pass `{ signal: ctx.signal }` to every `addEventListener`.
  - Undo intervals, ticker callbacks, `ScrollTrigger.addEventListener` and timers with `onAbort(signal, undo)` from `@/shared/abort`.
  - Kill tweens you create later from timers or scroll callbacks yourself; the gsap context does not capture them.
- **Never `remove()` a node React rendered.** Hide it with `hidden`, and add `[hidden] { display: none }` when author CSS sets `display`. Write `innerHTML` only into elements the View renders empty and never re-renders.
- **Views are deterministic.** No `window`, `matchMedia`, `Date.now()`, `new Date()` or `Math.random()` in Views or their content builders. Use `ctx.now` (build time) and `seededRandom`. Live clocks fill placeholders in behaviours.
- **The tree above sections is stateless.** ScrollTrigger re-parents pinned sections into `.pin-spacer`, and a re-render would fight it.

## ScrollTrigger and performance

- **Create pins top to bottom.** That is why mount follows the registry. A section mounted before an earlier pin computes positions without that pin's spacing.
- Use `scrollRange(section)` from `shared/motion.ts` for anything that measures a section's scroll extent (tracker, nav jumps, `whileVisible`). Create `whileVisible` triggers after the section's pin exists.
- Never GSAP-tween `transform`/`opacity` on an element that has a CSS `transition` on the same property. Animate a wrapper (see `.cert-wrap` in credentials), or toggle a class and let CSS transition it.
- Split desktop and mobile with `gsap.matchMedia()` and `MEDIA.desktop` / `MEDIA.mobile` (899/900px). Pinned scrubbed scenes are desktop only; phones get enter animations.
- No `backdrop-filter` over the WebGL canvas (only the nav keeps one).
- Live widgets run through `createLoop` + `whileVisible`. The tracker measures offsets on ScrollTrigger refresh, never per frame. Write to the DOM only when a value changes.
- Nav jumps (`services/navigation.ts`) jump instantly behind a curtain and call `scene.snap()`, on purpose: smooth-scrolling through pins stutters.
- For a new interactive element, add `data-hover` instead of editing `cursor.ts`.

## CV data (`src/gateways/profile-data.ts`)

- Experience is **newest first**. Dates are `"Mon YYYY"` or `"Present"`. `careerStart` (ISO date) falls in the earliest role's month.
- Each role's `tags` include its programming languages alongside its tools (max 8). **Confirm tags with Nam; never guess.**
- Bullets follow `[action] with [tech stack], [result] and [achievement]`, e.g. "Developed Go parsers to decode IoT byte-stream data, improving processing accuracy and scalability." **Never invent results or metrics.**
- `label`, `highlight` and `impact` are portfolio-only; the PDF ignores them.
- `profile-rules.ts` rejects unknown keys on purpose. A new field goes into `domain/types.ts`, the allowed list in `profile-rules.ts`, and the tests.
- Unit tests use `tests/fixtures/profile.ts`, never the real CV. The only test that touches the real CV is "the real CV source of truth is valid".
- Dates are build-time: "Present" and years of experience are as of the last deploy. A weekly deploy keeps them fresh.

## CI/CD and the quality gate

- `main` is protected: changes land only through a pull request, and the **CV & site checks** job (`.github/workflows/ci.yml`) must pass, admins included.
- CI steps, one per check: validate CV → format → lint → typecheck → unit tests → build → render PDF (`cv-preview` artifact) → e2e (report uploaded on failure).
- `deploy.yml` runs on push to `main`, weekly and on demand: `npm run check` → fresh PDF into `out/assets/cv/` → publish `out/`. The PDF in `public/assets/cv/` is only a local copy.
- Both workflows use `.github/actions/setup` (Node 22, `npm ci` without the Playwright download, the runner's Chrome via `CHROMIUM_PATH`).
- `scripts/build-pdf.ts` waits for `body.is-ready`, which `CvToolbar` sets after fonts load. The CV has no page limit.
- **Never silence the gate:** no `eslint-disable`, no `@ts-ignore`, no `test.skip` or `.only`.

## Documentation

- `README.md` is for humans. Update it, and its diagrams, when behaviour, setup, commands or architecture change.
- README diagrams are compiled from `.github/assets/diagrams/*.json` with the `ak:diagram` (Archify) compiler. Edit the JSON and run `.github/assets/diagrams/build.sh`. Never hand-edit the generated SVGs.
