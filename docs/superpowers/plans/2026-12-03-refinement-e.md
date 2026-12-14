# Refinement E — Home Page Quality Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the nav reachable while scrolling, give every button the slide-and-zoom hover language, enrich project cards and overviews, and replace text-only chrome (tech stack, contact links, motion control) with icons — in the existing monochrome palette.

**Architecture:** Pure CSS hover/sticky work in `global.css` for items 1–4; content edits in `content/projects/*.json` for item 5; a build-time icon extractor (`scripts/generate-stack-icons.ts`) writes only the 18 needed `tech-stack-icons` SVGs into `.generated/stack-icons.ts` (same generated-artifact pattern as `public-content.json`), consumed by a small `StackIcon` component for items 6–8; `SiteLayout` swaps text for glyphs for items 7–8. e2e assertions that pin the old behavior are updated in the same task that changes the behavior.

**Tech Stack:** React 19, Tailwind CSS 4 (custom-property design system in `global.css`), Vite 8, Playwright e2e, Vitest unit, `tech-stack-icons@3.7.10`.

**Spec:** `docs/superpowers/specs/2026-12-03-refinement-e-design.md`

## Global Constraints

- Bundle budgets enforced by `npm run build`: initial JS ≤ 130,000 B gzip (raised from 110,000 B by owner decision 2026-12-08 — Task 7 ships the gemini icon's package raster; owner accepts the colored icon as the monochrome-row exception), initial CSS ≤ 8,000 B gzip, largest deferred chunk ≤ 250,000 B, total JS ≤ 400,000 B.
- `.generated/` is wiped at the start of `generatePublicContent()` — `generateStackIcons()` must be called **after** it at every hook site (prerender build, prerender dev, `content:generate` CLI).
- Browser code may import only `.generated/*`, never `content/**` or `scripts/content/**` (build fails on violation).
- Accessible names are test contracts, preserved via `aria-label`: motion toggle = `Pause animations` / `Resume animations` / `Reduced motion on`; footer links = raw email address / `GitHub profile`.
- Monochrome only (Approach A): primary slide `#ffffff`, secondary/toggle slide `var(--color-surface)`, glow `rgba(244, 244, 244, 0.14)`, underline `var(--color-foreground)`. No new hues.
- Motion policy parity: under `prefers-reduced-motion: reduce` and `html[data-motion-policy='paused']`, hover effects produce no geometric movement (transform stays `none`, transitions off); fill/color feedback still appears.
- **No git commits (owner instruction)** — leave the working tree uncommitted for review. Never run `git commit` / `git add` at any point, including after the final verification pass.
- Commands (Windows bash): `npm run lint` (0 warnings), `npm run typecheck`, `npm run format:check`, `npm test`, `npm run content:check`, `npm run build`, `npm run test:e2e -- <file> [-g "title"]` (webServer serves `dist/`, so build before every e2e run).
- Icon IDs (verified against `tech-stack-icons@3.7.10/icons.json`, 738 keys): React `react`, Tailwind CSS `tailwindcss`, Flutter `flutter`, Javascript `js`, Typescript `typescript`, Firebase `firebase`, Git `git`, Github `github`, Vite `vitejs`, Vercel `vercel`, Python `python`, HTML5 `html5`, CSS3 `css3`, Node JS `nodejs`, Claude `claude`, ChatGPT `openai`, Gemini `gemini`, Angular `angular`. Variant is `dark` (the `light` variant of github/openai/vercel is near-black — invisible on `#080808`).

## Review Focus

1. **Anchor lands under the sticky bar** — Task 1's test clicks a nav link and asserts `#projects-heading` top ≥ `.site-header` bottom.
2. **Icon invisible on the dark background (wrong variant)** — Task 6's unit test asserts `icons.github.svg.dark` contains `#fff` and that `extractStackIcons` pins the `dark` variant.
3. **`.generated` wipe order deletes the icon module** — Task 6 runs `npm run content:generate` and asserts `.generated/stack-icons.ts` exists afterward; Task 7's typecheck/build fails loudly if it doesn't.
4. **Bundle blow-up from icon strings** — Task 11 reads the build's printed bundle-budget line; the build itself fails on violation.
5. **Accessible-name regressions after icon swaps** — Tasks 8 and 9 each run `navigation.spec.ts` / the motion-toggle specs that query the old names.

---

### Task 1: Sticky header + anchor scroll margins

**Files:**
- Modify: `src/styles/global.css` — `.site-header` (components layer, ~line 201), `.page-section` scroll-margin (~line 914), `#contact` scroll-margin (~line 1333)
- Test: `tests/e2e/navigation.spec.ts`

**Interfaces:**
- Produces: sticky `.site-header`; scroll-margin `calc(var(--header-chrome) + 16px)` on `#projects`/`#approach`/`#contact` (via `.page-section`) and `#contact`.

- [ ] **Step 1: Write the failing test** — append to `navigation.spec.ts`:

```ts
test('the header stays pinned and anchor targets land below it', async ({ page }) => {
  await page.goto('/');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
  const header = page.locator('.site-header');
  await expect.poll(() => header.evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Projects' })
    .click();
  await expect(page).toHaveURL(/#projects$/);
  const lands = await page.evaluate(() => ({
    headingTop: document.getElementById('projects-heading')!.getBoundingClientRect().top,
    barBottom: document.querySelector('.site-header')!.getBoundingClientRect().bottom,
  }));
  expect(lands.headingTop).toBeGreaterThanOrEqual(lands.barBottom);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts -g "pinned"`
Expected: FAIL — header `top` is negative at scroll 1200 (it scrolls away).

- [ ] **Step 3: Implement** — in `global.css`:
  - `.site-header` (components layer): add `position: sticky; top: 0;` (keep `z-index: 2` and all glass rules).
  - `.page-section`: `scroll-margin-top: 24px` → `scroll-margin-top: calc(var(--header-chrome) + 16px)`.
  - `#contact`: same replacement.

- [ ] **Step 4: Run to verify passing + regressions**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts tests/e2e/initial-viewport.spec.ts && npm run test:e2e -- tests/e2e/motion.spec.ts -g "anchor navigation scrolls smoothly"`
Expected: PASS (new test + full navigation/initial-viewport files + the anchor/scroll-behavior test).

---

### Task 2: Button accent slide + zoom hover

**Files:**
- Modify: `src/styles/global.css` — `.button` (~line 662), `.button-primary`/`.button-secondary` hover rules (~686–692), `.nav-toggle` (~254), `.motion-toggle` (~1303)
- Test: `tests/e2e/homepage.spec.ts`

**Interfaces:**
- Produces: shared hover pattern for `.button`, `.nav-toggle`, `.motion-toggle` — pseudo-element fill layer + zoom, disabled under reduced/paused policy.

- [ ] **Step 1: Write the failing tests** — append to `homepage.spec.ts`:

```ts
test('buttons slide an accent layer up from the bottom and zoom on hover', async ({ page }) => {
  await page.goto('/');
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const selector of ['.button-primary', '.button-secondary', '.motion-toggle']) {
    const button = page.locator(selector);
    await expect(button).toBeVisible();
    const start = await button.evaluate((el) => getComputedStyle(el, '::before').transform);
    expect(start, `${selector} starts translated down`).not.toBe('matrix(1, 0, 0, 1, 0, 0)');
    await button.hover();
    await expect
      .poll(() => button.evaluate((el) => getComputedStyle(el, '::before').transform))
      .toBe('matrix(1, 0, 0, 1, 0, 0)');
    await expect
      .poll(() => button.evaluate((el) => getComputedStyle(el).transform))
      .toBe('matrix(1.04, 0, 0, 1.04, 0, 0)');
    const duration = await button.evaluate(
      (el) => Number.parseFloat(getComputedStyle(el, '::before').transitionDuration),
    );
    expect(duration, `${selector} slide duration`).toBeCloseTo(0.25, 2);
  }
});

test('reduced motion keeps buttons stationary while the fill appears instantly', async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/');
    const button = page.locator('.button-primary');
    await expect(button).toBeVisible();
    await button.hover();
    expect(await button.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
    expect(
      await button.evaluate((el) => Number.parseFloat(getComputedStyle(el).transitionDuration)),
    ).toBe(0);
    await expect
      .poll(() => button.evaluate((el) => getComputedStyle(el, '::before').transform))
      .toBe('matrix(1, 0, 0, 1, 0, 0)');
  } finally {
    await context.close();
  }
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts -g "slide an accent"`
Expected: FAIL — no `::before` layer exists, transform starts as `none`.

- [ ] **Step 3: Implement** in `global.css`:
  - Shared base on `.button, .nav-toggle, .motion-toggle`: `position: relative; overflow: hidden; isolation: isolate; transition: transform 250ms ease-out;`
  - Shared `::before`: `content: ''; position: absolute; inset: 0; z-index: -1; transform: translateY(100%); transition: transform 250ms ease-out;`
  - Fill colors: `.button-primary::before` → `#ffffff`; `.button-secondary::before`, `.nav-toggle::before`, `.motion-toggle::before` → `var(--color-surface)`.
  - Hover (inside `@media (hover: hover) and (pointer: fine)`): `.button:hover`, `.nav-toggle:hover`, `.motion-toggle:hover:enabled` → `transform: scale(1.04)`; same selectors' `::before` → `transform: translateY(0)`.
  - Remove the now-redundant `.button-primary:hover`, `.button-secondary:hover`, `.motion-toggle:hover:enabled` background-color rules.
  - Reduced/paused overrides (mirror the `.project-card` pattern): `transition: none;` on the buttons and their `::before`, and hover `transform: none;` so only the instant fill remains.

- [ ] **Step 4: Run to verify passing**

Run: `npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts -g "button"`
Expected: PASS (both new tests).

---

### Task 3: Nav link hover — smooth, no underline

**Files:**
- Modify: `src/styles/global.css` — `.nav-list a` / `.nav-list a:hover` (~lines 319–332)
- Test: `tests/e2e/navigation.spec.ts`

- [ ] **Step 1: Write the failing test** — append to `navigation.spec.ts`:

```ts
test('nav links transition smoothly and never underline on hover', async ({ page }) => {
  await page.goto('/');
  const link = page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Projects' });
  expect(await link.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
  await link.hover();
  await expect.poll(() => link.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(21, 23, 27)',
  );
  expect(await link.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
  const transition = await link.evaluate((el) => getComputedStyle(el).transitionProperty);
  expect(transition).toContain('background-color');
  expect(transition).toContain('color');
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts -g "never underline"`
Expected: FAIL — current hover adds `text-decoration: underline`.

- [ ] **Step 3: Implement** — `.nav-list a`: add `transition: background-color 200ms ease-out, color 200ms ease-out;`. `.nav-list a:hover`: remove `text-decoration: underline;`, add `color: #ffffff;` (keep `background-color: var(--color-surface)`).

- [ ] **Step 4: Run to verify passing**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts`
Expected: PASS (new test + full file, including mobile-menu and no-JS tests).

---

### Task 4: Project card glow + center-out headline underline

**Files:**
- Modify: `src/styles/global.css` — `.project-card` transition (~942), `:focus-within` (~956), `:hover` (~963), reduced/paused rules (~970–982), `.project-card h3 a:hover` (~989)
- Test: `tests/e2e/motion.spec.ts`

**Interfaces:**
- Produces: hover/focus box-shadow `0 0 24px rgba(244, 244, 244, 0.14)` layered **with** the existing inset pair (a bare glow would drop the glass hairline); headline underline bars on `::before`/`::after`.

- [ ] **Step 1: Update the four existing card-hover assertions + add underline assertions** in `motion.spec.ts`:
  - Test `hovering a project card on a fine pointer lifts it by the approved band` (~line 1390): keep the `-3px` and `ease-out, ease-out` assertions (the transition list stays two entries — `border-color` is swapped for `box-shadow`); replace `borderTopColor === 'rgb(113, 119, 128)'` with `borderTopColor === 'rgb(52, 56, 64)'` (base border, unchanged by hover) plus `boxShadow` containing `'0px 0px 24px rgba(244, 244, 244, 0.14)'`; add underline assertions:

```ts
const headlineLink = card.locator('h3 a');
expect(
  await headlineLink.evaluate((el) => getComputedStyle(el, '::after').width),
).toBe('0px');
await headlineLink.hover();
await expect
  .poll(() => headlineLink.evaluate((el) => getComputedStyle(el, '::after').width))
  .not.toBe('0px');
const growth = await headlineLink.evaluate((el) => ({
  width: Number.parseFloat(getComputedStyle(el, '::after').width),
  right: getComputedStyle(el, '::after').right,
  linkWidth: el.getBoundingClientRect().width,
}));
expect(growth.right).toBe('50%'); // bar anchored at the center, grows outward
expect(Math.abs(growth.width - growth.linkWidth / 2)).toBeLessThanOrEqual(1);
expect(await headlineLink.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
```

  - Keyboard-focus test (~1420): same `borderTopColor` → base color + `boxShadow` glow swap.
  - Reduced-motion test (~1475): `borderTopColor` → `'rgb(52, 56, 64)'`, add `boxShadow` glow assertion (feedback stays, instant), keep `transform: none` and duration 0.
  - Paused test (~1498): same swap.

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/motion.spec.ts -g "lifts it by the approved band"`
Expected: FAIL — hover still changes border color; no glow; no underline bars.

- [ ] **Step 3: Implement** in `global.css`:
  - `.project-card` transition: `transform 180ms ease-out, box-shadow 180ms ease-out` (was `border-color`).
  - `:focus-within` and `@media (hover:hover) and (pointer:fine)` `:hover`: drop `border-color: var(--color-border-control);`, add `box-shadow: 0 0 24px rgba(244, 244, 244, 0.14), inset 0 1px 0 var(--glass-highlight), inset 0 0 0 1px var(--glass-border);` (keep `transform: translateY(-3px)`).
  - Replace `.project-card h3 a:hover { text-decoration: underline; }` with: `.project-card h3 a { position: relative; }`; `::before`/`::after` bars — `content: ''; position: absolute; bottom: -4px; height: 2px; width: 0; background: var(--color-foreground); transition: width 240ms ease-out;` with `::before { left: 50%; }` and `::after { right: 50%; }`; hover **and** `:focus-visible` set `width: 50%` on both; reduced/paused overrides set `transition: none` (bars snap, no motion over time).

- [ ] **Step 4: Run to verify passing**

Run: `npm run build && npm run test:e2e -- tests/e2e/motion.spec.ts -g "project card|headline link|reduced motion keeps cards|paused preference disables the card"`
Expected: PASS (all four updated tests + the new underline assertions inside the first).

---

### Task 5: Expand project card overviews

**Files:**
- Modify: `content/projects/saklolo161.json`, `content/projects/bistrobuddies-app.json`, `content/projects/bistrobuddies-promo.json`, `content/projects/erp-quotation-migrator.json` — `summary` field only
- Test: `tests/e2e/homepage.spec.ts`

**Interfaces:**
- Produces: 2-sentence `summary` per project (feeds card + detail page).

- [ ] **Step 1: Write the failing test** — append to `homepage.spec.ts`:

```ts
test('each project card carries a multi-sentence overview', async ({ page }) => {
  await page.goto('/');
  const summaries = page.locator('.project-card-summary');
  await expect(summaries).toHaveCount(4);
  for (const text of await summaries.allTextContents()) {
    expect(text.split('. ').length, `overview too short: ${text}`).toBeGreaterThanOrEqual(2);
  }
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts -g "multi-sentence"`
Expected: FAIL — current summaries are single sentences.

- [ ] **Step 3: Replace each `summary`** with the exact copy (grounded in the existing headline and screenshot alts; no invented counts or claims):
  - `saklolo161.json`: `An emergency reporting and response coordination platform used by both the public and dispatch teams. Citizens report incidents from a mobile home of emergency tiles while dispatchers work from a live alert map, a dispatch timeline tracker, and a secured login.`
  - `bistrobuddies-app.json`: `A mobile coffee ordering app covering the customer journey from splash screen and Google sign-in through menu browsing and product details with size options, alongside the shop-side operations around it. The preview walks through the home, product detail, login, and splash screens.`
  - `bistrobuddies-promo.json`: `A promotional landing page that helps people discover the BistroBuddies coffee app before downloading it. It presents the app through a hero phone mockup, a browse section, a film section, and a download section in one scrollable page.`
  - `erp-quotation-migrator.json`: `A utility that reads PDF quotations and turns them into structured, editable records so line items no longer have to be retyped by hand. It pairs quotation upload and extraction with an Excel session view that produces a generated workbook.`

- [ ] **Step 4: Run to verify passing**

Run: `npm run content:check && npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts`
Expected: PASS.

---

### Task 6: Build-time tech-stack icon extraction

**Files:**
- Modify: `package.json` (new dependency via npm)
- Create: `scripts/generate-stack-icons.ts`
- Modify: `scripts/prerender.mjs` (call after both `generatePublicContent()` sites), `scripts/content/generate.ts` (CLI `generate` branch)
- Test: `tests/content/stack-icons.test.ts`

**Interfaces:**
- Produces:
  - `STACK_ICON_IDS: readonly string[]` — the 18 verified IDs (Global Constraints list).
  - `extractStackIcons(icons: PackageIcons): Record<StackIconName, string>` — pulls `svg.dark` for each ID, throws naming every missing ID.
  - `generateStackIcons({ outputRoot? }): Promise<...>` — resolves `tech-stack-icons/package.json` via `createRequire(import.meta.url)`, reads sibling `icons.json`, writes `.generated/stack-icons.ts` containing `export const STACK_SVG = {...} as const;` and `export type StackIconName = keyof typeof STACK_SVG;` with a "Generated — do not edit" header.

- [ ] **Step 1: Write the failing unit tests** — create `tests/content/stack-icons.test.ts`:

```ts
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { STACK_ICON_IDS, extractStackIcons } from '../../scripts/generate-stack-icons.ts';

describe('stack icon extraction', () => {
  test('extracts only the dark variant of every required id', () => {
    const fixture = {
      react: { svg: { light: '<svg data-v="light"></svg>', dark: '<svg data-v="dark"></svg>', grayscale: '<svg data-v="gray"></svg>' } },
    };
    const out = extractStackIcons(fixture);
    expect(out.react).toBe('<svg data-v="dark"></svg>');
    expect(Object.keys(out)).toEqual([...STACK_ICON_IDS].filter((id) => id === 'react'));
  });

  test('throws naming every missing id', () => {
    expect(() => extractStackIcons({})).toThrow(/react/);
  });

  test('the installed package provides every id, visible on a dark background', async () => {
    const require = createRequire(import.meta.url);
    const pkg = require.resolve('tech-stack-icons/package.json');
    const icons = JSON.parse(await readFile(join(pkg, '..', 'icons.json'), 'utf8'));
    expect(() => extractStackIcons(icons)).not.toThrow();
    expect(icons.github.svg.dark).toContain('#fff');
    expect(icons.openai.svg.dark).toContain('#fff');
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — module `scripts/generate-stack-icons.ts` does not exist (and package not installed).

- [ ] **Step 3: Install the package**

Run: `npm install tech-stack-icons`
Expected: `tech-stack-icons` added to `dependencies` (package-lock updated).

- [ ] **Step 4: Implement `scripts/generate-stack-icons.ts`** with the three exported interfaces above. `STACK_ICON_IDS` is exactly the 18 verified IDs from Global Constraints, in that order. Extraction reads `svg.dark` only. The generator writes `.generated/stack-icons.ts` (create the directory if absent) and is safe to re-run.

- [ ] **Step 5: Run unit tests**

Run: `npm test`
Expected: PASS (all three).

- [ ] **Step 6: Wire the hooks** — after every `await generatePublicContent();` add `await generateStackIcons();` (and import): `scripts/prerender.mjs` build case (~line 112) and dev case (~line 126), and `scripts/content/generate.ts` CLI `generate` branch (~line 181).

- [ ] **Step 7: Verify wipe-order survival**

Run: `npm run content:generate && test -f .generated/stack-icons.ts && echo OK`
Expected: `OK` (the icons file exists *after* the content generator's clean pass).

---

### Task 7: "My Tech Stack" icon section

**Files:**
- Create: `src/components/icons/StackIcon.tsx`
- Modify: `src/pages/HomePage.tsx` (replace `BUILT_STACK` + label + list), `src/styles/global.css` (`.stack-label`, `.stack-list`, `.stack-list li`)
- Test: `tests/e2e/homepage.spec.ts`

**Interfaces:**
- Consumes: `STACK_SVG`, `StackIconName` from `.generated/stack-icons` (run `npm run content:generate` first if missing).
- Produces: `<StackIcon name label title className />` — renders the SVG via `dangerouslySetInnerHTML` on a `<span>`; with `label` it sets `role="img"` + `aria-label`, otherwise `aria-hidden`.

- [ ] **Step 1: Update the failing assertions** in `homepage.spec.ts`, test `the non-motion composition is semantically ordered and free of fake controls` (~line 172):
  - `Built for this portfolio` → `My Tech Stack` (same `getByText(..., { exact: true })` shape).
  - Replace the `React` / `TypeScript` exact-text assertions with:

```ts
await expect(page.locator('.stack-list [role="img"]')).toHaveCount(18);
await expect(page.getByRole('img', { name: 'React' })).toBeVisible();
await expect(page.getByRole('img', { name: 'Typescript' })).toBeVisible();
```

  (Leave the assistant-note and no-assistant-button lines untouched — Task 10 owns them.)

- [ ] **Step 2: Run to verify failure**

Run: `npm run content:generate && npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts -g "non-motion composition"`
Expected: FAIL — label is still `Built for this portfolio`, no icon roles.

- [ ] **Step 3: Implement**
  - `src/components/icons/StackIcon.tsx` per the Produces contract (single component export; extensionless import `../../../.generated/stack-icons`).
  - `HomePage.tsx`: delete `BUILT_STACK`; add `const TECH_STACK: readonly { icon: StackIconName; label: string }[]` with the 18 pairs from Global Constraints (icon ID → user-facing label: `React`, `Tailwind CSS`, `Flutter`, `Javascript`, `Typescript`, `Firebase`, `Git`, `Github`, `Vite`, `Vercel`, `Python`, `HTML5`, `CSS3`, `Node JS`, `Claude`, `ChatGPT`, `Gemini`, `Angular`); render `<p className="stack-label">My Tech Stack</p>` and `<li key={item.label}><StackIcon name={item.icon} label={item.label} title={item.label} className="stack-icon" /></li>`.
  - `global.css`: `.stack-label` keeps its rule (text change only); `.stack-list li` → `display: inline-flex; align-items: center; justify-content: center; padding: 8px;` (drop the text-chip padding); add `.stack-icon { display: inline-flex; width: 28px; height: 28px; }` and `.stack-icon svg { display: block; width: 100%; height: 100%; }` (package SVGs carry `viewBox` but no width/height).

- [ ] **Step 4: Run to verify passing + typecheck**

Run: `npm run typecheck && npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts`
Expected: PASS (the `StackIconName` annotation fails typecheck immediately if any icon ID is wrong).

---

### Task 8: Gmail + GitHub icon links in the footer

**Files:**
- Create: `src/components/icons/GmailGlyph.tsx`
- Modify: `src/app/SiteLayout.tsx` (footer-links block, ~line 175), `src/styles/global.css` (`.footer-links` area)
- Test: `tests/e2e/navigation.spec.ts`

**Interfaces:**
- Consumes: `StackIcon` from Task 7 (`name="github"`).
- Produces: `<GmailGlyph />` — inline monochrome envelope-M SVG, `viewBox="0 0 24 24"`, `stroke="currentColor"`, `aria-hidden`, sized by CSS.

- [ ] **Step 1: Extend the failing test** — in `navigation.spec.ts`, test `header and footer expose real destinations and verified contacts`, after the existing link assertions add:

```ts
await expect(contact.getByRole('link', { name: email }).locator('svg')).toHaveCount(1);
await expect(contact.getByRole('link', { name: 'GitHub profile' }).locator('svg')).toHaveCount(1);
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts -g "verified contacts"`
Expected: FAIL — the links hold text, no `svg`.

- [ ] **Step 3: Implement**
  - `GmailGlyph.tsx`: rounded-rect envelope with a center-V flap forming the Gmail M — ` <rect x="2.5" y="5" width="19" height="14" rx="2.5"/> <path d="M3 6.5 12 13.5 21 6.5"/> ` plus the two short wall strokes from the flap ends down the sides (`<path d="M3 6.5v11"/> <path d="M21 6.5v11"/>`), `fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"`, width/height 100% (CSS-sized).
  - `SiteLayout.tsx` footer-links: replace the two text links with icon links — `aria-label` and `title` set to the raw email address / `GitHub profile` (accessible names are test contracts); GitHub link wraps `<StackIcon name="github" />` (import from `../../../components/icons/StackIcon` — follow the file's existing import style).
  - `global.css`: `.footer-links` gains `flex-direction: row; gap: 16px;` (was column/gap 4 — icon buttons read side by side; the heading-spacing test measures the block's top edge, which is unchanged); add `.footer-icon-link { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; border-radius: var(--radius-control); color: var(--color-foreground); text-decoration: none; transition: background-color 200ms ease-out; }` with hover `background-color: rgba(244, 244, 244, 0.06);`, and `.footer-icon-link svg { display: block; width: 24px; height: 24px; }`.

- [ ] **Step 4: Run to verify passing + regressions**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts tests/e2e/heading-spacing-stability.spec.ts`
Expected: PASS — existing `name: email` / `name: 'GitHub profile'` queries resolve via `aria-label`; footer heading spacing stays stable.

---

### Task 9: Pause/play glyphs on the motion control

**Files:**
- Modify: `src/app/SiteLayout.tsx` (`MotionControl`, ~line 35), `src/styles/global.css` (`.motion-toggle`)
- Test: `tests/e2e/motion.spec.ts`

**Interfaces:**
- Produces: `.motion-toggle` containing one `<svg data-glyph="pause"|"play" aria-hidden="true">`; `aria-label`/`aria-pressed`/`aria-describedby` and the status `<p>` unchanged.

- [ ] **Step 1: Write the failing test** — append to `motion.spec.ts` (module has `waitForHydration`):

```ts
test('the motion control shows pause while playing and play while paused', async ({ page }) => {
  await page.goto('/');
  await waitForHydration(page);
  const playing = page.getByRole('button', { name: 'Pause animations' });
  await expect(playing.locator('[data-glyph="pause"]')).toHaveCount(1);
  await playing.click();
  const paused = page.getByRole('button', { name: 'Resume animations' });
  await expect(paused.locator('[data-glyph="play"]')).toHaveCount(1);
  await expect(page.getByText('Ambient motion is paused.')).toBeVisible();
  await expect(paused).toHaveAttribute('aria-pressed', 'true');
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/motion.spec.ts -g "pause while playing"`
Expected: FAIL — button still holds text, no glyph.

- [ ] **Step 3: Implement** in `MotionControl`:
  - Keep `label` and `status` exactly as-is. Add `const showPause = reduced || !paused;`.
  - Replace the button's text child with `<svg className="motion-toggle-glyph" data-glyph={showPause ? 'pause' : 'play'} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">` — pause: two rounded `<rect>`s (`x=7/13.5, y=5, width=3.5, height=14, rx=1`); play: `<path d="M8 5.5v13l11-6.5z"/>`.
  - `global.css`: `.motion-toggle { gap: 8px; }` (it becomes icon+ nothing else — keep `justify-content: center`), `.motion-toggle-glyph { width: 18px; height: 18px; flex: none; }`.

- [ ] **Step 4: Run to verify passing + name-contract regressions**

Run: `npm run build && npm run test:e2e -- tests/e2e/motion.spec.ts -g "pause while playing|motion control|Pause animations" && npm run test:e2e -- tests/e2e/heading-spacing-stability.spec.ts -g "pause button"`
Expected: PASS — every existing `getByRole('button', { name: 'Pause animations' | 'Resume animations' })` query resolves through `aria-label`.

---

### Task 10: Remove the planned-assistant note

**Files:**
- Modify: `src/pages/HomePage.tsx` (`.approach-note` paragraph, ~line 170), `src/styles/global.css` (`.approach-note` rule, ~line 1175)
- Test: `tests/e2e/homepage.spec.ts`

- [ ] **Step 1: Invert the assertion first** — in `homepage.spec.ts` (~line 182) replace:

```ts
await expect(page.getByText('Project assistant planned for a later phase.')).toBeVisible();
```

with:

```ts
await expect(page.getByText('Project assistant planned for a later phase.')).toHaveCount(0);
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts -g "non-motion composition"`
Expected: FAIL — the note still renders (count 1).

- [ ] **Step 3: Implement** — delete the `<p className="approach-note">…</p>` from `HomePage.tsx` and the `.approach-note` rule from `global.css`.

- [ ] **Step 4: Run to verify passing**

Run: `npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts`
Expected: PASS.

---

### Task 11: Full verification pass

- [ ] **Step 1: Static gates**

Run: `npm run format:check && npm run lint && npm run typecheck && npm run content:check && npm test`
Expected: all PASS (fix any formatting/lint fallout from earlier tasks and re-run).

- [ ] **Step 2: Build with bundle budget**

Run: `npm run build`
Expected: PASS; read the printed `Bundle budget:` line — initial JS must be ≤ 130,000 B gzip (amended 2026-12-08 owner decision: the 18 extracted SVGs add ~22.85 kB gzip, dominated by the gemini icon's package raster, which the owner accepts as the monochrome-row color exception; a failure above 130,000 means something pulled the full package into the graph — check imports for `tech-stack-icons` outside the generator).

- [ ] **Step 3: Full e2e suite**

Run: `npm run test:e2e`
Expected: 100% pass (Playwright runs the whole `tests/e2e` directory; any failure is a regression from tasks 1–10 — fix and re-run).

- [ ] **Step 4: Content sweep**

Run: `grep -rn "Built for this portfolio\|Project assistant" src/ || echo clean`
Expected: `clean`.
