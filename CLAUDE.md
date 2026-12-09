# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A GitHub Pages portfolio for Nam Nguyen Nhat: a scrollytelling site with a Three.js particle scene, GSAP/ScrollTrigger + Lenis animations, and a printable A4 CV (`/cv`) that is rendered to PDF.

It is a **Next.js 16 App Router** app in **TypeScript (strict)**, built as a **static export** (`out/`) for GitHub Pages. There is no server runtime. Libraries come from npm (`gsap`, `@gsap/react`, `lenis`, `three`). See also `AGENTS.md`: this Next.js version differs from older training data, and its docs are in `node_modules/next/dist/docs/`.

## Commands

```sh
npm run dev          # http://localhost:3000 (React StrictMode: effects mount twice)
npm run build        # static export to out/
npm start            # serve out/ on :8080
npm run check        # validate + format:check + lint + typecheck + test + build (what CI runs)
npm run e2e          # Playwright smoke tests against out/ (run `npm run build` first)
npm run pdf          # render out/cv.html → public/assets/cv/Nam_Nguyen_Nhat_CV.pdf (needs a build)
npm run pdf -- --out dist/cv.pdf
npm run format       # prettier --write .
npm run lint         # eslint, zero warnings allowed
npm run validate     # validate the CV source of truth (src/gateways/profile-data.ts)
```

Run a single unit test file, or filter by name:

```sh
npx vitest run tests/career.test.ts
npx vitest run -t "dates must"
```

`npm run pdf` and `npm run e2e` need Chromium: set `CHROMIUM_PATH` to a Chrome/Chromium binary, or run `npx playwright install chromium`.

## Architecture

Uncle Bob's **Clean Architecture** on Next.js. **Use cases** coordinate an outbound **gateway** (where the CV comes from) and an outbound **presenter** (how the result is shown) through ports the use cases own. **Source dependencies point inward; control flows outward.**

```
FLOW OF CONTROL (runtime):
  app route ──► use case ──► gateway (load) ──► use case (domain rules) ──► presenter (render)

SOURCE DEPENDENCIES (imports):
  app ────────► usecases ◄──── presenters      (implement the present port; type-only imports)
   │               ▲   ▲
   │               │   └────── gateways        (implement the LoadProfile port; type-only imports)
   │               ▼
   │            domain
   └──► wires gateways + presenters into the use case (composition root)
```

| Role | Here | Notes |
|---|---|---|
| Entities | `src/domain/` | Pure types and rules (`toRoles`, `careerStats`, `rolesUsing`, `validateProfile`). Imports nothing |
| Use cases + ports | `src/usecases/` | Each function *is* the input port. `ports.ts` holds the output ports: `LoadProfile = () => Promise<Profile>` and `Present<Output, R> = (output) => R` (generic `R`, so the core never sees React) |
| Gateway | `src/gateways/` | `load-profile.ts` implements `LoadProfile`; `profile-data.ts` is the embedded CV |
| Presenters + views | `src/presenters/` | `portfolio/present-portfolio.tsx` and `cv/present-cv.tsx` implement `Present`; the UI is grouped by feature |
| Controllers + composition root | `src/app/` routes, `scripts/validate-profile.ts` | Call the use case and pass in the gateway and presenter |

Functional TypeScript throughout: ports are function types, implementations are plain functions passed as arguments. No classes, no DI container.

**The three use cases:**

| Use case | Controller | Presenter | Output |
|---|---|---|---|
| `viewPortfolio` | `app/(portfolio)/page.tsx` | `presentPortfolio` (the page) | `PortfolioView { profile, roles, stats, now }` |
| `viewCv` | `app/(print)/cv/page.tsx` | `presentCv` (the A4 sheet) | `CvView { profile }` |
| `validateCv` | `scripts/validate-profile.ts` | `report` in the same script (terminal + CI annotations, returns the exit code) | `CvValidation { profile, errors }` |

Downloading the PDF is a UI action (a static file plus a toast), and `scripts/build-pdf.ts` is a build tool that prints `/cv.html`; neither is a use case.

**Swapping things:**
- **The data source** (e.g. an API): change only `loadProfile` in `gateways/load-profile.ts`. Nothing in `usecases/` or `domain/` changes.
- **The presentation:** write another function that takes the use case's output and pass it as `present` from the controller.

### The dependency rule

✓ allowed, **T** `import type` only, ✗ lint error.

| from ↓ / to → | domain | usecases | gateways | presenters | app |
|---|---|---|---|---|---|
| **domain** | ✓ | ✗ | ✗ | ✗ | ✗ |
| **usecases** | ✓ | ✓ | ✗ | ✗ | ✗ |
| **gateways** | ✓ | **T** | ✓ | ✗ | ✗ |
| **presenters** | ✓ | **T** | ✗ | ✓ | ✗ |
| **app** | ✓ | ✓ | ✓ | ✓ | ✓ |

Inside `presenters/`:

| from ↓ / to → | shared | portfolio/shell | portfolio/sections | cv |
|---|---|---|---|---|
| **shared** | ✓ | ✗ | ✗ | ✗ |
| **portfolio/shell** | ✓ | ✓ | ✓ (registry and behaviours list the sections) | ✗ |
| **portfolio/sections/X** | ✓ | only `shell/contract` | own folder only | ✗ |
| **portfolio/present-portfolio.tsx** | ✓ | ✓ | ✗ (goes through the registry) | ✗ |
| **cv** | ✓ | ✗ | ✗ | ✓ |

Library fences:

| Library | Allowed only in |
|---|---|
| `next`, `next/*` | `app/` |
| `gsap`, `gsap/*`, `lenis` | `presenters/shared/lib.ts` (import them from there) |
| `@gsap/react` | `presenters/portfolio/shell/runtime.tsx` |
| `three` | `presenters/portfolio/shell/scene/` |
| `react`, `react-dom` | `presenters/`, `app/` |

`scripts/`, `tests/` and `e2e/` are outside the matrix and may import anything.

The dependency rule is enforced by `npm run lint` (`import/no-restricted-paths` zones on resolved paths, so alias and relative imports are judged alike; `@typescript-eslint/no-restricted-imports` for type-only imports and library fences), proved by `tests/architecture/dependency-rule.test.ts`, and backed by `client-only` in `lib.ts` and the scene (the build fails if they reach a Server Component). **Change the matrix in `eslint.config.mjs` and in the test together.**

### Folders

- `src/app/` holds the thin routes and `icon.svg` (the favicon). `(portfolio)` and `(print)` are **separate root layouts**: the CV never loads portfolio CSS, and links between them are plain `<a>` (full page load).
- `src/gateways/profile-data.ts` holds the CV data: the single source of truth for both the site and the PDF, typed by `src/domain/types.ts`.
- `src/presenters/shared/` is the UI kernel: DOM/env helpers, text effects, motion helpers (`whileVisible`, `createLoop`, `fitToViewport`, `scrollRange`), `onAbort`, JSX partials (`Kicker`, `Icon`, `ExportButton`, `cssVars`), site constants, font preloading, base CSS.
- `src/presenters/portfolio/shell/` is the app shell:
  - `contract.ts` holds the section contract: `SectionId`, `ShapeName`, `PageContext` (which `extends PortfolioView` with `index`), `RuntimeContext`, `Behaviour`, `defineSection`, `defineBehaviour`.
  - `registry.ts` and `behaviours.ts` list the blocks.
  - `runtime.tsx` (`PageRuntime`) is the client orchestrator.
  - `chrome/` holds the nav, HUD, boot, curtain, cursor, backdrop, footer and toast components plus their CSS.
  - `services/` holds the imperative shell behaviours.
  - `scene/` holds the Three.js scene.
- `src/presenters/portfolio/sections/<name>/` holds one feature per folder:
  - `index.ts` exports `defineSection({ id, kind, label, shape, View })` (metadata + View; never imports gsap).
  - `View.tsx` is a **Server Component**: markup only, rendered at build time, ships no JS.
  - `behaviour.ts` exports `defineBehaviour({ mount, onReady })`: the imperative animation code, client only.
  - `<name>.css` holds its styles.
  - `content.ts` and `widgets/` are optional.
- `src/presenters/portfolio/portfolio.css` is the portfolio CSS entry: the ordered `@import` list, and cascade order matters.
- `src/presenters/cv/` holds the printable CV.
  - `CvSheet` is a Server Component.
  - `CvToolbar` is the only `'use client'` island. It handles print and sets `body.is-ready` after fonts load.

### The registry drives the page

`src/presenters/portfolio/shell/registry.ts` is the ordered list of blocks, and it determines:
- **Page order** and **mount order**.
- **Nav links and their numbers** (`navSections`, `chrome/Nav.tsx`).
- **The HUD label** (`services/tracker.ts`).
- **The 3D scene shape sequence.** `shape` is typed `ShapeName`, and `SHAPES satisfies Record<ShapeName, Shape>`, so an unknown or missing shape is a type error.
- **The kicker number** in each section heading, from `ctx.index`.

Never hardcode section numbers. `behaviours.ts` maps id → behaviour with `satisfies Record<SectionId, Behaviour>`, so a section missing there is a type error. Order lives only in the registry.

A block with `kind: 'strip'` (e.g. `marquee`) is decorative. It isn't wrapped in a `<section>` and isn't numbered or tracked. `SectionFrame.tsx` wraps each section's View in `<section id class data-label>`.

**To add a section:**
1. Create `src/presenters/portfolio/sections/<name>/`: `index.ts`, `View.tsx`, `behaviour.ts`, `<name>.css`.
2. Add its id to `SectionId` (and a new shape to `ShapeName` + `SHAPES` if needed).
3. Add it to `registry.ts` in page position and to `behaviours.ts`.
4. Add its CSS to `src/presenters/portfolio/portfolio.css`. That file is the ordered `@import` list, and cascade order matters.

The lint rules cover a new section folder automatically: it may import only its own folder, `shell/contract` and `presenters/shared`.

### How behaviours run

`PageRuntime` (`src/presenters/portfolio/shell/runtime.tsx`) receives the `viewPortfolio` output as `view` (with `now` as an ISO string, since a `Date` can't cross to a client component) and runs everything inside **one `useGSAP` effect**, mirroring a classic `main.js`:

1. build ctx from `view` and its build-time `now` (roles and stats arrive computed; nothing is recomputed)
2. create the scene (or `null` without WebGL)
3. start Lenis (stopped)
4. set up jumps and export, which provide `ctx.services`
5. **`mount` every block in registry order**
6. reveals, cursor, tracker
7. run the boot screen
8. start Lenis, run every `onReady`, then `ScrollTrigger.refresh()`

Teardown aborts `ctx.signal`, and the `gsap.context` reverts every tween and ScrollTrigger.

Sections never call gsap from a React `useEffect`, and never reach into shell DOM. They use `ctx.services.navigate(id)`, `.exportCv()`, `.toast(html)` and `ctx.navTargets` instead.

## React + GSAP rules (learned during the migration)

- **StrictMode mounts twice in dev.** Every behaviour must be idempotent:
  - Pass `{ signal: ctx.signal }` to every `addEventListener`.
  - Undo intervals, ticker callbacks, `ScrollTrigger.addEventListener` and timers on abort (`onAbort(signal, undo)` from `@/shared/abort`).
  - Tweens created later from timers or scroll callbacks are **not** captured by the gsap context; kill them yourself.
- **Never `remove()` a node React rendered.** Hide it with `hidden`, and add a `[hidden] { display: none }` rule when author CSS sets `display`. Write `innerHTML` only into elements the View renders empty and never re-renders.
- **Views are deterministic.** No `window`, `matchMedia`, `Date.now()`, `new Date()` or `Math.random()` in Views or the content builders they call. Use `ctx.now` (build time) and `seededRandom`. Live clocks fill placeholders in behaviours.
- **The page tree above sections is stateless.** ScrollTrigger re-parents pinned sections into `.pin-spacer`, and a re-render would fight it.

## ScrollTrigger / animation gotchas

- **Pins must be created top to bottom.** The runtime mounts in registry order for this reason. A section mounted before an earlier pinned one computes its trigger positions without that pin's spacing (this once put Stack ~3000px off).
- **Pinned sections live inside a `.pin-spacer`.** Use `scrollRange(section)` from `shared/motion.ts` for anything that measures a section's full scroll extent: the tracker, nav jumps, `whileVisible`. Create `whileVisible` triggers *after* the section's pin exists.
- **Don't GSAP-tween `transform`/`opacity` on an element that also has a CSS `transition` on those properties.** The tween gets stuck mid-state. Animate a wrapper instead (see `.cert-wrap` in credentials), or drive the change with a class and the CSS transition (the experience role cards on mobile).
- **Desktop vs mobile** is split with `gsap.matchMedia()` using `MEDIA.desktop` / `MEDIA.mobile` (899/900px). Pinned scrubbed scenes are desktop-only; phones get enter animations.
- **Performance rules:**
  - No `backdrop-filter` over the animating WebGL canvas (only the nav keeps one).
  - Live widgets run through `createLoop` + `whileVisible`, so they only tick on screen.
  - The tracker measures section offsets on `ScrollTrigger` refresh and does no layout reads per frame.
  - Write to the DOM only when a value changes.
- **Nav jumps** (`services/navigation.ts`) intentionally jump instantly behind a curtain and call `scene.snap()`. Smooth-scrolling through several pinned sections stutters.
- **Cursor hover** reacts to `a, button, [data-hover]`. Add `data-hover` to new interactive elements instead of editing `cursor.ts`.

## CV data, validation and CI/CD

- **Editing `src/gateways/profile-data.ts`:**
  - Experience entries must be **newest first**.
  - Dates are `"Mon YYYY"` or `"Present"`.
  - Every role's `tags` must include the programming languages used, alongside the tools (max 8 tags). Confirm them with Nam; never guess.
  - Every role's `bullets` follow `[action] with [tech stack], [result] and [achievement]`, e.g. "Developed Go parsers to decode IoT byte-stream data, improving processing accuracy and scalability." Never invent results or metrics.
  - `careerStart` (ISO date) must fall in the earliest role's month.
  - `label`, `highlight` and `impact` are portfolio-only fields (timeline label, one-line story, headline metric) that the PDF ignores.
- **`profile-rules.ts` rejects unknown keys on purpose.** A typo like `bulets` is an error, not silently dropped content. If you add a field to the profile, add it to `domain/types.ts`, to the allowed list in `profile-rules.ts`, and to the tests.
- **Unit tests use `tests/fixtures/profile.ts`, not the real CV.** Keep it that way so editing the CV can never break unit tests. The only test that touches the real CV is "the real CV source of truth is valid".
- **Dates are build-time.** The page context uses the build's `now`, so "years of experience" and "Present" roles are as of the last deploy. The Deploy workflow also runs weekly to keep them fresh.
- **CI** (`.github/workflows/ci.yml`, job **CV & site checks**) runs on every pull request, one named step per check:
  1. validate CV
  2. format
  3. lint (zero warnings, dependency rule)
  4. typecheck
  5. unit tests
  6. build
  7. render PDF (uploaded as `cv-preview`)
  8. e2e (Playwright report uploaded on failure)
- **Deploy** (`.github/workflows/deploy.yml`) runs on push to `main` and weekly: `npm run check` → a fresh PDF into `out/assets/cv/` → publish `out/` to GitHub Pages (source: GitHub Actions). The PDF committed in `public/assets/cv/` is only a local copy; the published one is always rebuilt.
- `main` is protected: changes land only through a pull request, and the **CV & site checks** job must pass (admins included, no approval required).
- Both workflows use the composite `.github/actions/setup` (Node 22, `npm ci` with the Playwright browser download skipped, the runner's Chrome via `CHROMIUM_PATH`).
- `scripts/build-pdf.ts` serves `out/`, waits for `body.is-ready` (set by `CvToolbar` after fonts load), and reports the page count. The CV has no page limit: it runs as long as its content.
- Never silence the quality gate: no `eslint-disable`, no `@ts-ignore`, no `test.skip`/`.only`.
