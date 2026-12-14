# Refinement E — Home Page Quality Pass

Date: 2026-12-03
Status: Approved in conversation (owner chose Approach A for the accent color)
Size: Small change — short design.

## Intent

Improve the quality of the home page: keep navigation reachable while scrolling,
give every button a consistent premium hover language, enrich the project cards,
and replace text-only chrome (tech stack, contact links, motion control) with
icons — without changing the site's monochrome identity or its motion policy.

## Goals

1. **Sticky header** — `.site-header` becomes `position: sticky; top: 0` so
   Projects / Approach / Contact stay clickable at any scroll position.
   Anchor targets (`#projects`, `#approach`, `#contact`) get
   `scroll-margin-top: calc(var(--header-chrome) + 16px)` so headings land
   below the bar instead of under it.
2. **Button hover (all pill-style buttons)** — an inner accent layer slides
   from bottom to top (`translateY(100%)` → `translateY(0)`, ~250ms ease-out)
   while the button zooms toward the viewer (`scale(1.04)`). Applies to the
   hero CTAs (`.button-primary`, `.button-secondary`), the mobile nav toggle,
   and the motion toggle. Carousel dots keep their existing treatment.
3. **Nav links** — hover no longer underlines; the background/color change
   becomes a smooth transition (~200ms ease).
4. **Project cards** — hover/focus-within no longer changes `border-color`;
   it gains an outer glow (`box-shadow: 0 0 24px rgba(244,244,244,0.14)`-style,
   monochrome). The existing −3px lift, 180ms ease-out transition, and glass
   inset ring are unchanged. The card headline link replaces its underline
   hover with a center-out double-half underline (two pseudo-elements anchored
   at the center, each growing 0 → 50% width on hover/focus), matching the
   owner's Tailwind sample.
5. **Project overviews** — each of the four `content/projects/*.json`
   `summary` fields grows from a one-liner to 2–3 sentences. Same text feeds
   the card and the project detail page.
6. **Tech stack section** — the label `Built for this portfolio` becomes
   `My Tech Stack`; the text chips become icon chips for the owner's list:
   React, Tailwind CSS, Flutter, Javascript, Typescript, Firebase, Git,
   Github, Vite, Vercel, Python, HTML5, CSS3, Node JS, Claude, ChatGPT,
   Gemini, Angular.
7. **Footer contact** — the visible email address and `GitHub profile` text
   become Gmail and GitHub icon links.
8. **Motion toggle** — the text button becomes a pause icon while animations
   play and a play icon while paused. The `Ambient motion is on/paused` status
   line below it stays.
9. **Assistant note** — `Project assistant planned for a later phase.` is
   removed, along with its `.approach-note` rule.

## Non-goals / anti-goals

- No new accent hue (Approach B rejected — the palette stays monochrome).
- No change to the card lift (−3px), glass surfaces, reveal cascade, mobile
  menu behavior, or motion policy semantics (reduced/paused behavior preserved
  exactly: no geometric movement, instant state, feedback still visible).
- No whole-package import of `tech-stack-icons`.
- No change to the nav's mobile disclosure animation.

## Constraints

- **Bundle budget** (`scripts/check-bundle-budget.ts`): initial JS ≤ 130,000 B
  gzip (raised from 110,000 B by owner decision 2026-12-08, Refinement E Task 7:
  the gemini icon's package raster adds ~22.85 kB gzip; the owner also accepts
  that colored icon as the monochrome-row exception), initial CSS ≤ 8,000 B,
  largest deferred ≤ 250,000 B, total ≤ 400,000 B.
- **Publication boundary**: `scripts/content/**` and `content/**` must never
  enter the browser graph; only generated `.generated/*` output crosses.
- **Accessible names are contract**: e2e tests query the motion toggle by
  `Pause animations` / `Resume animations` / `Reduced motion on`, and the
  footer links by the raw email address and `GitHub profile`. These become
  `aria-label`s when the visible text is replaced.
- **Tests assert the old behaviors** and must be updated with the change
  (see below).

## Approaches considered

### Icon sourcing (item 6/7)

- **A (chosen): install `tech-stack-icons`, extract at build time.** A
  generator script (same pattern as `content:generate`) reads
  `node_modules/tech-stack-icons/icons.json`, pulls only the ~20 needed
  `light`-variant SVGs, and writes `.generated/stack-icons.ts`. Regenerated
  by the same dev/build hooks that run `generatePublicContent()`. ~10 KB.
- **B: import the package directly.** Rejected — the package is 9 MB raw /
  2.76 MB gzip (all 700+ icons × 3 variants in one map); it alone breaks the
  initial-JS budget.
- **C: hand-copy SVGs into a source file.** Rejected — doesn't honor the
  owner's instruction to install and source from the package, and drifts from
  it silently.

### Accent color (item 2/4)

- **A (chosen): monochrome accent.** White `#ffffff` slide on primary
  buttons, surface gray `#15171b` on secondary/toggles — literally today's
  hover colors, animated as a slide. Glow and headline underline are white
  (`rgba(244,244,244,…)`). No palette change.
- **B: introduce a real hue (e.g. indigo).** Rejected by owner — would change
  the site's look beyond this refinement.

## Test updates required by the design

- `tests/e2e/homepage.spec.ts` — drop the assistant-note assertion; replace
  the `Built for this portfolio` and exact-text `React`/`TypeScript`
  assertions with `My Tech Stack` and icon-label assertions.
- `tests/e2e/motion.spec.ts` — card hover: expect no border-color change
  (base `#343840`), expect the glow `box-shadow`, and expect the transition
  list to include the new property (timing function string changes from
  `ease-out, ease-out` to three entries). Reduced-motion and paused variants
  keep `transform: none` and zero/none transitions, minus the border
  assertion.
- `tests/e2e/navigation.spec.ts`, `heading-spacing-stability.spec.ts` —
  unchanged if accessible names are preserved via `aria-label`; verify.
- Motion-toggle consumers (`motion.spec`, `constellation.spec`,
  `lanyard3d.spec`, `reveal-*.spec`, `initial-viewport.spec`,
  `heading-spacing-stability.spec`) — unchanged if `aria-label`s match the
  old text exactly; verify.

## What's left to the builder

Implementation plan: install the package, add the extraction script and its
dev/build hooks, apply the TSX/CSS edits for items 1–9, update the coupled
test assertions, then run typecheck, lint, unit tests, build (bundle budget),
and the Playwright suite.
