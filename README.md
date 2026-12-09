# nhatnam1507.github.io

Personal portfolio of **Nam Nguyen Nhat**: a scrollytelling site with a Three.js particle scene, plus a printable CV that exports to PDF.

It is a **Next.js** (App Router) app in **TypeScript**, built as a static export and hosted on GitHub Pages. Animations use GSAP/ScrollTrigger and Lenis; the fonts are self-hosted Geist.

## Architecture

The code follows Uncle Bob's **Clean Architecture** on Next.js. **Use cases** load the CV through a gateway and hand their result to a presenter, through ports the use cases own. **Source dependencies point inward** (`app → presenters / gateways → usecases → domain`), while **control flows outward** (route → use case → gateway → domain rules → presenter).

```
public/                    static files: fonts, the CV PDF (local copy), .nojekyll
src/
  app/                     CONTROLLERS: thin Next.js routes, and the composition root
    (portfolio)/           root layout + page: viewPortfolio({ loadProfile, present: presentPortfolio }, now)
    (print)/cv/            root layout + page: viewCv({ loadProfile, present: presentCv })
    icon.svg               the favicon, linked on both pages
  usecases/                INTERACTORS + PORTS: import only domain/
    ports.ts               LoadProfile, Present<Output, R> (function types)
    view-portfolio.ts      viewPortfolio → PortfolioView { profile, roles, stats, now }
    view-cv.ts             viewCv → CvView { profile }
    validate-cv.ts         validateCv → CvValidation { profile, errors }
  gateways/                OUTBOUND: where the CV comes from
    profile-data.ts        the CV data you edit: single source for the site and the PDF
    load-profile.ts        loadProfile: LoadProfile (the one place to change for an API)
  presenters/              OUTBOUND: the UI, grouped by feature
    portfolio/
      present-portfolio.tsx  presentPortfolio: JSON-LD, chrome, sections, client runtime
      portfolio.css        CSS entry: the ordered @import list (shared → shell → sections)
      shell/               application shell
        contract.ts        the block interface every section implements (PageContext extends PortfolioView)
        registry.ts        ordered list of blocks = the page (nav, HUD, scene all derive from it)
        behaviours.ts      id → behaviour (client half of each block)
        runtime.tsx        the client orchestrator: mounts behaviours in registry order
        SectionFrame.tsx   <section id class data-label> wrapper
        chrome/            Nav, Hud, Boot, Curtain, Cursor, Backdrop, Footer, Toast (+ CSS)
        services/          boot, smooth scroll, nav jumps, tracker, reveals, cursor, export, toast
        scene/             Three.js scene: scene.ts (renderer), shapes.ts, shaders.ts
      sections/<name>/     one folder per feature
        index.ts           defineSection({ id, kind, label, shape, View })
        View.tsx           markup: a Server Component rendered at build time (ships no JS)
        behaviour.ts       defineBehaviour({ mount, onReady }): the animation code
        <name>.css         the section's styles
        content.ts, widgets/  section copy/config and one module per live widget (optional)
    cv/                    present-cv.tsx, CvSheet (server), CvToolbar (the only client island), cv.css
    shared/                UI kernel
      lib.ts               the only importer of gsap / ScrollTrigger / Lenis
      dom.ts env.ts motion.ts text.ts time.ts random.ts abort.ts site.ts metadata.ts
      ui.tsx               JSX partials: Kicker, Icon, ExportButton, cssVars
      styles/              tokens + reset (base.css), UI primitives (ui.css), fonts
  domain/                  ENTITIES: pure types and rules, import nothing
    types.ts               the CV's types (Profile, Experience, Role, …)
    career.ts              months, tenure, roles, stats, rolesUsing
    profile-rules.ts       validation rules for the CV (CI gate)
tests/                     Vitest: domain, use cases, presenters, and the dependency rule (tests/architecture)
e2e/                       Playwright smoke tests against the static export
scripts/                   validate-profile.ts (controller + CLI presenter for validateCv), build-pdf.ts
.github/                   CI (pull requests) and Deploy (main → GitHub Pages) workflows
```

### Why it is shaped this way

- **Use cases own the ports.** `LoadProfile` and `Present<Output, R>` are plain function types in `usecases/ports.ts`. The gateway and the presenters are plain functions that implement them, and the routes pass them in. No classes, no DI container. `Present` is generic in `R`, so a use case returns JSX, a CLI exit code or raw data in tests without importing React.
- **Thin routes.** Each `page.tsx` is a one-line controller that calls its use case. The site is a static export, so `now` is build time.
- **The dependency rule is enforced.** `npm run lint` rejects every forbidden import, whether it is written with `@/` or as a relative path, and `tests/architecture/dependency-rule.test.ts` proves every cell on each CI run. `client-only` makes the build fail if gsap or Three.js reach a Server Component.

  | from ↓ / to → | domain | usecases | gateways | presenters | app |
  |---|---|---|---|---|---|
  | **domain** | ✓ | ✗ | ✗ | ✗ | ✗ |
  | **usecases** | ✓ | ✓ | ✗ | ✗ | ✗ |
  | **gateways** | ✓ | type only | ✓ | ✗ | ✗ |
  | **presenters** | ✓ | type only | ✗ | ✓ | ✗ |
  | **app** | ✓ | ✓ | ✓ | ✓ | ✓ |

  Inside `presenters/`, `shared` depends on no feature, `portfolio` and `cv` never import each other, a section imports only `shell/contract` from the shell and nothing from other sections, and `present-portfolio.tsx` reaches sections only through the registry. `next` is imported only in `app/`, gsap and Lenis only in `presenters/shared/lib.ts`, `@gsap/react` only in `shell/runtime.tsx`, `three` only in `shell/scene/`, and React never in `domain/`, `usecases/` or `gateways/`.
- **One folder per section.** Hero, about, experience, stack, marquee, credentials and contact each own their markup, behaviour and styles.
- **Markup and motion are split.** A section's `View.tsx` is a Server Component: pure markup from the page context, rendered at build time, with no JavaScript shipped for it. Its `behaviour.ts` holds the imperative GSAP/ScrollTrigger code.
- **The registry is the page.** `presenters/portfolio/shell/registry.ts` lists the blocks in order. Nav numbers, HUD labels and the 3D shape sequence are all derived from that list, so they can't drift apart. Mount order also follows it, which ScrollTrigger pins require.
- **One orchestrator.** `PageRuntime` receives the use case's output and mounts every behaviour in registry order inside one `useGSAP` effect, and undoes everything on teardown (React StrictMode mounts twice in development).
- **Open/closed.** To add a section, create `presenters/portfolio/sections/<name>/`, list it in `registry.ts` and `behaviours.ts`, and add its CSS to `presenters/portfolio/portfolio.css`. Nothing else needs to change, and the lint rules cover the new folder automatically.
- **Type-checked wiring.** Section ids and 3D shape names are TypeScript unions, so a missing behaviour or an unknown shape fails the build instead of the page.

### Swap the data source

To read the CV from an API instead of the embedded file, change only `loadProfile` in `src/gateways/load-profile.ts` so it fetches and returns a `Profile`. The use cases, the domain rules and the presenters stay as they are. To show the result differently, write another function that takes the use case's output (for example `PortfolioView`) and pass it as `present` from the route.

## Working on it

```sh
npm install        # first time (npx playwright install chromium for the PDF and e2e)
npm run dev        # http://localhost:3000
npm run check      # validate CV + format + lint + typecheck + unit tests + build (what CI runs)
npm run e2e        # Playwright smoke tests against out/ (after npm run build)
npm run pdf        # optional local preview of the PDF (after npm run build; CI builds the published one)
npm start          # serve the static export on http://localhost:8080
```

## Updating the CV

1. Edit `src/gateways/profile-data.ts`. It is the only place CV facts live, and both the site and the PDF read from it.
2. Open a pull request. The **CI** workflow validates the file, runs the checks and renders the PDF. Download the `cv-preview` artifact from the run to review the exact PDF.
3. Merge. The **Deploy** workflow rebuilds the PDF from the merged source and publishes the site. You don't commit a PDF by hand.

The rules in `src/domain/profile-rules.ts` catch:
- unknown or misspelled fields (e.g. `bulets`)
- missing or empty text
- dates that aren't `Mon YYYY` / `Present`
- an end before its start, or a date in the future
- experience that isn't ordered newest first
- duplicate timeline labels
- a `careerStart` that doesn't match the earliest role
- a malformed email or profile link
- limits that would break the layout (badge ≤ 4 chars, ≤ 8 tags, …)

Errors are annotated on the offending line in the PR diff. The CV has no page limit: the PDF runs as long as its content.

## CI/CD

| workflow | runs on | does |
|---|---|---|
| `.github/workflows/ci.yml` | every pull request | validate CV → format → lint (zero warnings, dependency rule) → typecheck → unit tests (incl. dependency-rule coverage) → build → render PDF (`cv-preview`) → e2e |
| `.github/workflows/deploy.yml` | push to `main`, weekly, and manual | same checks → fresh PDF → publish `out/` to GitHub Pages |

Each check is its own step, so a red step names the failure. Both workflows use the shared setup in `.github/actions/setup` (Node 22, `npm ci`, and the runner's Chrome for the PDF and e2e). The weekly deploy keeps build-time dates ("years of experience", "Present" roles) current.

**One-time repository settings:**
1. **Settings → Pages → Build and deployment → Source: GitHub Actions.** The Deploy workflow publishes the site, including the freshly built PDF.
2. **Settings → Branches → Branch protection rule** for `main` (already in place):
   - *Require a pull request before merging*, with 0 required approvals
   - *Require status checks to pass before merging*, with **CV & site checks**
   - *Do not allow bypassing the above settings*, so admins are included

   Without this, CI still reports on PRs but can't block a merge.

## Deploying

Merging to `main` deploys automatically through `deploy.yml`, once Pages is set to the *GitHub Actions* source (see above). `public/assets/cv/Nam_Nguyen_Nhat_CV.pdf` in the repo is only a local copy; the published PDF is always rebuilt from `src/gateways/profile-data.ts`.
