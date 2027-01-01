// Smoke tests for the portfolio page (/), run at desktop, mobile and with
// reduced motion (see playwright.config.ts). Expectations come from the
// section contract and registry, plus which sections pin by design.
import type { Page } from '@playwright/test';
import { MEDIA, NAV_HEIGHT } from '@/presenters/shared/env';
import { pad2 } from '@/presenters/shared/dom';
import { HOPS, IDLE_CAPTION } from '@/presenters/portfolio/sections/stack/content';
import type { SectionId } from '@/presenters/portfolio/shell/contract';
import { expect, expectedNavLinks, expectedSections, openPortfolio, test, waitForBoot } from './support';

/** The sections that pin on desktop (with reduced motion only the experience timeline pins). */
const PINNED = ['experience', 'stack'] as const satisfies readonly SectionId[];
const PINNED_REDUCED = ['experience'] as const satisfies readonly SectionId[];

const isDesktop = (page: Page): Promise<boolean> => page.evaluate((query) => matchMedia(query).matches, MEDIA.desktop);

test('loads and scrolls to the end without console errors', async ({ page }) => {
  // The auto fixture in support.ts fails the test on any console error or uncaught exception.
  await openPortfolio(page);
  const steps = 8;
  for (let step = 1; step <= steps; step++) {
    await page.evaluate(([i, n]) => scrollTo(0, ((document.scrollingElement?.scrollHeight ?? 0) * i) / n), [
      step,
      steps,
    ] as const);
    await page.waitForTimeout(100); // let scroll-driven code run between steps
  }
  await page.evaluate(() => scrollTo(0, 0));
});

test('renders the registry sections in order with their labels', async ({ page }) => {
  await page.goto('/');
  const rendered = await page
    .locator('#app section.section')
    .evaluateAll((sections) =>
      sections.map((section) => ({ id: section.id, label: section.getAttribute('data-label') })),
    );
  expect(rendered).toEqual(expectedSections.map(({ id, label }) => ({ id, label })));
});

test('every section after the hero shows its kicker number', async ({ page }) => {
  await page.goto('/');
  // The hero has no kicker by design; every other section does.
  for (const { id, index } of expectedSections) {
    const kicker = page.locator(`#${id} .kicker > span`).first();
    if (index === 0 && (await kicker.count()) === 0) continue;
    await expect(kicker, `kicker of #${id}`).toHaveText(pad2(index));
  }
});

test('nav links and HUD total follow the registry', async ({ page }) => {
  await page.goto('/');
  const links = await page
    .locator('.nav-links a')
    .evaluateAll((anchors) =>
      anchors.map((a) => ({ href: a.getAttribute('href'), number: a.querySelector('span')?.textContent })),
    );
  expect(links).toEqual(expectedNavLinks.map(({ id, index }) => ({ href: `#${id}`, number: pad2(index) })));
  await expect(page.locator('.hud-total')).toHaveText(pad2(expectedSections.length - 1));
});

test('the boot screen goes away', async ({ page }) => {
  await page.goto('/');
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Reduced motion skips the boot sequence; otherwise it plays for about two seconds.
  await waitForBoot(page, reduced ? 3_000 : 15_000);
});

test('pinned sections get a pin-spacer on desktop and none on mobile', async ({ page }) => {
  await openPortfolio(page);
  const pinned = await page.locator('.pin-spacer').evaluateAll((spacers) =>
    spacers.map((spacer) => ({
      children: Array.from(spacer.children).map((child) => child.id),
      parent: spacer.parentElement?.id ?? '',
    })),
  );

  if (!(await isDesktop(page))) {
    expect(pinned, 'phones get enter animations, never pins').toEqual([]);
    return;
  }
  // Each spacer wraps exactly one section, and exactly the expected sections pin.
  const ids = pinned.map((spacer) => {
    expect(spacer.children).toHaveLength(1);
    return spacer.children[0];
  });
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  expect(ids, 'pinned sections, in registry order').toEqual([...(reduced ? PINNED_REDUCED : PINNED)]);
  for (const spacer of pinned) expect(spacer.parent).toBe('app');
});

test('nav jumps land on their section', async ({ page }) => {
  test.setTimeout(90_000); // each jump runs a ~1.5s curtain wipe
  await openPortfolio(page);

  const jumpTo = async (id: SectionId) => {
    // A real click where the link is visible; phones collapse the nav links, so dispatch the click there.
    const link = page.locator(`[data-scroll-to][href="#${id}"]`).first();
    if (await link.isVisible()) await link.click();
    else await link.dispatchEvent('click');

    await expect
      .poll(
        () =>
          page.evaluate(
            ([sectionId, navHeight]) => {
              const top = document.getElementById(sectionId)?.getBoundingClientRect().top ?? Infinity;
              const scroller = document.scrollingElement;
              const atEnd = !!scroller && scrollY >= scroller.scrollHeight - innerHeight - 2;
              // The section's top edge sits at the viewport top (or just under the fixed nav), or,
              // for the last section, the page can't scroll any further and it fills the screen.
              return (top >= -4 && top <= navHeight + 4) || (atEnd && top > 0 && top < innerHeight);
            },
            [id, NAV_HEIGHT] as const,
          ),
        { message: `#${id} reached after the nav jump`, timeout: 10_000 },
      )
      .toBe(true);
    // The curtain ignores clicks while it is wiping, so let it finish before the next jump.
    await expect(page.locator('.curtain')).toBeHidden();
  };

  const targets = expectedNavLinks.map((link) => link.id);
  for (const id of targets) await jumpTo(id); // down the page...
  for (const id of [...targets].reverse().slice(1)) await jumpTo(id); // ...and back up
});

test('reduced motion is honoured by the project setup', async ({ page }, testInfo) => {
  await page.goto('/');
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  expect(reduced).toBe(testInfo.project.name === 'reduced-motion');
});

const opacities = (page: Page, selector: string): Promise<string[]> =>
  page.locator(selector).evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));

/** Jump a section's top edge to the top of the screen (its pin start, when pinned). */
const scrollToSection = (page: Page, id: SectionId, extra = 0): Promise<void> =>
  page.evaluate(
    ([sectionId, px]) => {
      const section = document.getElementById(sectionId);
      const range = section?.closest('.pin-spacer') ?? section;
      scrollTo({ top: (range?.getBoundingClientRect().top ?? 0) + scrollY + px, behavior: 'instant' });
    },
    [id, extra] as const,
  );

test('about and stack are complete before any scrolling inside them', async ({ page }) => {
  await openPortfolio(page);
  // Read from the top of the page, so nothing has had a chance to animate in.
  for (const selector of ['#about .panel', '#stack .ab']) {
    const values = await opacities(page, selector);
    expect(values.length, selector).toBeGreaterThan(0);
    expect(new Set(values), selector).toEqual(new Set(['1']));
  }
  await expect(page.locator('#about .readme')).toContainText('debugs with logs, not vibes');
});

test('scrolling through the stack plays a request, and scrolling back rewinds it', async ({ page }) => {
  await openPortfolio(page);
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const lit = page.locator('#stack .ab.is-hit');
  const caption = page.locator('#stack .js-arch-step');

  if (reduced || !(await isDesktop(page))) {
    await expect(caption).toHaveText(HOPS.at(-1)?.caption ?? ''); // no pin: the finished request
    return;
  }
  const screen = page.viewportSize()?.height ?? 0;
  await scrollToSection(page, 'stack');
  await expect(caption).toHaveText(IDLE_CAPTION);
  await expect(lit).toHaveCount(0);

  await scrollToSection(page, 'stack', screen); // halfway through the pin
  await expect(caption).not.toHaveText(IDLE_CAPTION);
  await expect(lit).not.toHaveCount(0);

  await scrollToSection(page, 'stack', screen * 2);
  await expect(caption).toHaveText(HOPS.at(-1)?.caption ?? '');

  await scrollToSection(page, 'stack');
  await expect(caption).toHaveText(IDLE_CAPTION);
  await expect(lit).toHaveCount(0);
});

test('the footer year is live and rolls over at New Year in Hanoi', async ({ page }) => {
  // Years after any build, so the build-time fallback can't pass. Only Date is fixed; timers keep running.
  const year = page.locator('.footer .js-year');
  await page.clock.setFixedTime('2050-12-31T16:59:59Z');
  await page.goto('/');
  await expect(year).toHaveText('2050');
  await page.clock.setFixedTime('2050-12-31T17:00:00Z');
  await expect(year).toHaveText('2051');
});
