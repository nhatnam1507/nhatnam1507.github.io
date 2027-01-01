# nhatnam1507.github.io

[![CI](https://github.com/nhatnam1507/nhatnam1507.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/nhatnam1507/nhatnam1507.github.io/actions/workflows/ci.yml)
[![Deploy](https://github.com/nhatnam1507/nhatnam1507.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/nhatnam1507/nhatnam1507.github.io/actions/workflows/deploy.yml)

The personal portfolio of **Nam Nguyen Nhat**: a scrollytelling site with a Three.js particle scene, plus a printable A4 CV that is rendered to PDF.

**Live:** [nhatnam1507.github.io](https://nhatnam1507.github.io) · **CV:** [/cv](https://nhatnam1507.github.io/cv) · **PDF:** [Nam_Nguyen_Nhat_CV.pdf](https://nhatnam1507.github.io/assets/cv/Nam_Nguyen_Nhat_CV.pdf)

| Layer     | Tools                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| Framework | Next.js 16 (App Router, static export), React 19, TypeScript (strict)         |
| Motion    | GSAP + ScrollTrigger, Lenis smooth scroll, Three.js particle scene            |
| Quality   | ESLint (zero warnings), Prettier, Vitest, Playwright                          |
| Hosting   | GitHub Pages, deployed by GitHub Actions. There is no server runtime.         |

## Quick start

```sh
npm install                       # first time
npx playwright install chromium   # first time, for the PDF and e2e (or set CHROMIUM_PATH)

npm run dev      # http://localhost:3000
npm run check    # everything CI runs: validate CV, format, lint, typecheck, unit tests, build
npm run e2e      # Playwright smoke tests against out/ (after npm run build)
npm run pdf      # local PDF preview (after npm run build)
npm start        # serve the static export on http://localhost:8080
```

## Architecture

The code follows Uncle Bob's **Clean Architecture**. Use cases own small ports. A gateway supplies the CV and a presenter renders the result, and the routes wire them together.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/architecture.dark.svg">
  <img alt="Source dependencies: app routes wire presenters and gateways into use cases; presenters and gateways import use-case ports as types only; use cases import the domain; the domain imports nothing." src=".github/assets/diagrams/architecture.light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/control-flow.dark.svg">
  <img alt="Control flow at build time: next build renders the route, the route calls viewPortfolio, which loads the profile, applies domain rules and hands PortfolioView to presentPortfolio." src=".github/assets/diagrams/control-flow.light.svg">
</picture>

- **Ports are function types.** `LoadProfile` and `Present<Output, R>` live in `src/usecases/ports.ts`. There are no classes and no DI container. `Present` is generic in `R`, so the same use case can return JSX, a CLI exit code, or plain data in tests.
- **The rule is enforced.** `npm run lint` rejects any import that points the wrong way, and `tests/architecture/` proves that every folder is covered.
- **Swap the data source** by changing only `src/gateways/load-profile.ts`, for example to fetch from an API. **Swap the presentation** by passing a different `present` function from the route.

### Where things live

```
src/
  app/          routes + composition root  ·  (portfolio) and (print)/cv are separate root layouts
  usecases/     viewPortfolio · viewCv · validateCv · ports.ts
  domain/       types, career rules, profile validation (imports nothing)
  gateways/     profile-data.ts  ← the CV you edit  ·  load-profile.ts
  presenters/
    shared/     UI kernel: motion helpers, text effects, JSX partials, base CSS
    portfolio/  shell/ (registry, runtime, chrome, services, scene/)  ·  sections/<name>/
    cv/         the printable A4 sheet
scripts/        validate-profile.ts (CI gate) · build-pdf.ts
tests/  e2e/    Vitest unit + architecture tests · Playwright smoke tests
```

## How the page is built

<table>
  <tr>
    <td valign="top" width="30%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/page-order.dark.svg">
        <img alt="Page order from registry.ts: 01 hero, 02 about, 03 experience, 04 stack, the marquee strip, 05 credentials, 06 contact." src=".github/assets/diagrams/page-order.light.svg">
      </picture>
    </td>
    <td valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/registry-derives.dark.svg">
        <img alt="registry.ts feeds nav links and numbers, the HUD label, kicker numbers, the 3D shape sequence and mount order, which together make the portfolio page." src=".github/assets/diagrams/registry-derives.light.svg">
      </picture>
    </td>
  </tr>
</table>

Each section is one folder. Its markup is rendered at build time and ships no JavaScript. Only its behaviour runs in the browser.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/section-anatomy.dark.svg">
  <img alt="A section folder holds index.ts, View.tsx (a Server Component), behaviour.ts (client animation) and its CSS; the shell lists them in registry.ts, behaviours.ts and portfolio.css." src=".github/assets/diagrams/section-anatomy.light.svg">
</picture>

**Adding a section** touches four places. The type checker flags a missed step and the lint rules cover the new folder automatically:

1. Create `src/presenters/portfolio/sections/<name>/` with `index.ts`, `View.tsx`, `behaviour.ts` and `<name>.css`.
2. Add its id to `SectionId` in `shell/contract.ts`, plus a new `ShapeName` if it needs a new 3D shape.
3. List it in `shell/registry.ts` at its page position, and in `shell/behaviours.ts`.
4. Import its CSS in `src/presenters/portfolio/portfolio.css`.

In the browser, a single orchestrator boots everything in a fixed order:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/runtime-boot.dark.svg">
  <img alt="PageRuntime boot order: build ctx, create the 3D scene or null, start Lenis stopped, set up jumps and export; mount every block, then reveals, cursor and tracker; boot screen, onReady for every block, then start Lenis and refresh ScrollTrigger." src=".github/assets/diagrams/runtime-boot.light.svg">
</picture>

## Updating the CV

`src/gateways/profile-data.ts` is the only place CV facts live. The site and the PDF both read from it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/cv-update.dark.svg">
  <img alt="Updating the CV: open a PR editing profile-data.ts; CI validates and runs all checks, reports a red step or uploads a cv-preview PDF; merge to main; Deploy runs the checks, builds a fresh PDF and publishes out/ to GitHub Pages." src=".github/assets/diagrams/cv-update.light.svg">
</picture>

The validator (`src/domain/profile-rules.ts`) annotates errors on the offending line of the PR diff. It catches:

| Category  | Rejected                                                                         |
| --------- | -------------------------------------------------------------------------------- |
| Shape     | Unknown or misspelled fields (`bulets`), missing or empty text                   |
| Dates     | Not `Mon YYYY` / `Present`, an end before its start, a date in the future        |
| Order     | Experience not newest first, `careerStart` outside the earliest role's month     |
| Integrity | Duplicate timeline labels, a malformed email or profile link                     |
| Layout    | Limits that would break the design (badge ≤ 4 chars, ≤ 8 tags, …)                |

The CV has no page limit: the PDF runs as long as its content.

## CI/CD

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagrams/ci-pipeline.dark.svg">
  <img alt="CV and site checks in order: validate CV, Prettier, ESLint with the dependency rule, typecheck, Vitest; static export; render the PDF (cv-preview) and Playwright e2e." src=".github/assets/diagrams/ci-pipeline.light.svg">
</picture>

| Workflow                       | Trigger                                | Result                                               |
| ------------------------------ | -------------------------------------- | ---------------------------------------------------- |
| `.github/workflows/ci.yml`     | Every pull request                     | The **CV & site checks** job (required to merge)     |
| `.github/workflows/deploy.yml` | Push to `main`, every Monday, manually | Same checks, a fresh PDF, and `out/` on GitHub Pages |

The weekly deploy keeps build-time dates ("years of experience", "Present" roles) current. The footer year is live in the browser. `public/assets/cv/` holds only a local copy of the PDF; the published one is always rebuilt.

<details>
<summary><b>One-time repository settings</b></summary>

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Settings → Branches → Branch protection rule** for `main` (already in place):
   - *Require a pull request before merging*, with 0 required approvals.
   - *Require status checks to pass before merging*, with **CV & site checks**.
   - *Do not allow bypassing the above settings*, so admins are included.

Without the branch rule, CI still reports on pull requests but cannot block a merge.

</details>

## Diagrams

The diagrams are compiled from typed JSON sources in [`.github/assets/diagrams/`](.github/assets/diagrams) with the Archify compiler from the `ak:diagram` skill. Edit a `.json` file, then run `.github/assets/diagrams/build.sh` to regenerate the light and dark SVGs.
