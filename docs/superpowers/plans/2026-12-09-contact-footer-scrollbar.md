# Refinement E Phase 2 — Contact, Email, Footer, Scrollbar (+ Tasks 9–10) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish Refinement E — first the two remaining original tasks (motion-toggle glyphs, approach-note removal), then the owner-approved package: draggable scrollbar, Web3Forms-backed contact section, identity footer, and the consolidated report.

**Architecture:** Static React 19 + Vite site, no backend. Email delivery = browser `fetch` to Web3Forms with the access key inlined at build time from gitignored `.env`. Scrollbar = existing decorative overlay upgraded with pointer-capture drag handlers (native bar stays hidden). Contact section moves `id="contact"` off the footer onto a new homepage section; footer becomes an identity bar.

**Tech Stack:** React 19, Vite, Tailwind v4 (tokens in `src/styles/global.css`), Playwright e2e, Vitest, plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-09-contact-footer-scrollbar-design.md` (approved 2026-12-09, builder-check decisions included). Task 9b: `docs/superpowers/specs/2026-12-09-motion-toggle-switch-design.md` (approved 2026-12-09). Original plan (Tasks 1–8b history): `docs/superpowers/plans/2026-12-03-refinement-e.md`.

**Execution order (owner decision 2026-12-09):** Task 9 → **Task 9b** (toggle-switch redesign — Task 9 rejected at the owner acceptance gate) → Task 10 → Task 12 → Task 13 → Task 14 → Task 15. (Old Task 11 is absorbed into Task 15.)

## Global Constraints

- **NO GIT COMMITS EVER.** HEAD stays `a5b8987`; `git diff --cached` stays empty. (Replaces the skill's commit steps: every task ends with a HEAD-verify step.)
- Monochrome black/gray only — no new hues, gradients, glass, glows, or decorative illustrations.
- **No new npm dependencies** — no Web3Forms SDK, no form libraries, no icon libraries. Icons: reuse `GmailGlyph` and `StackIcon` only, 16px, `flex: none`.
- Exact copy — eyebrow `HAVE A PROJECT IN MIND?`; headline `Let's build something meaningful.`; supporting text `Have an idea, an opportunity, or a problem worth solving? I'd be glad to hear about it. Send me a message and let's start a conversation.`; footer `Denver Axel Marbida` / `Agentic Full-Stack Software Developer` / `© 2026 Denver.dev`; submit label `Send Message`.
- Email: `denver0504.marbida@gmail.com`. Key policy (owner answer): real key only in gitignored `.env` as `VITE_WEB3FORMS_ACCESS_KEY`; **every automated test mocks `api.web3forms.com` via `page.route` — no test ever sends real mail**; one guarded env-absent run proves the config-error state; the owner's manual send is the only real submission.
- Budgets: initial JS ≤130,000 B gzip; initial CSS ≤**10,000** B (owner raise from 8,000, applied in Task 13); deferred ≤250,000 B; total ≤400,000 B.
- Reveal cadence: 100 ms per group stays; groups/indices regroup freely; pinned specs updated as needed, including `motion.spec.ts:2662` contact-wave.
- Do not chase the 2 pre-existing deterministic reveal failures (`progressive-block-reveals:204`, `reveal-visibility:185` — A/B-proven before Task 8, ledgered in progress.md).
- Prettier only on touched files (18 pre-existing `format:check` failures repo-wide).
- Never restore the native OS scrollbar (its 8px gutter clipped the glass nav — documented reason the overlay exists).
- WCAG 2.5.3: every CTA's accessible name contains its visible label. Footer GitHub: `target="_blank"` + `rel="noopener noreferrer"`.
- Gates after every task: `npm run typecheck`, `npm run lint` (0 warnings), `npm run build` (vs budgets), targeted e2e files, `npm test` (vitest 247), prettier on touched files, HEAD check. `npm run build` before any `npm run test:e2e`.

## Review Focus

1. **Duplicate `id="contact"`** — Task 13 adds the id to the new homepage section while the footer still carries it. *Expected:* exactly one `#contact` element after the task, and the nav's `Contact` link lands on the new section. Pinned by Task 13's navigation test.
2. **A test sending real mail** — a submission test without a route mock would hit Web3Forms with the real inlined key. *Expected:* every submission test installs `page.route('**/api.web3forms.com/**')` before clicking, and asserts the intercepted request's payload. Pinned by Task 13's payload test.
3. **Invisible overlay strip swallowing clicks at rest** — enabling pointer events on the full-height track could intercept clicks when the bar is faded out. *Expected:* pointer events active only while `data-visible='true'`; the CSS text of the rest-state rule stays `pointer-events: none`. Pinned by Task 12's CSS assertion.
4. **Reveal/motion contract drift** — new contact-section waves and the footer re-key can silently change what `reveal-*` and `motion.spec` measure. *Expected:* mappings updated, cadence assertions still pass, no wave-count regressions. Pinned by Tasks 13 and 14 covering lists (all reveal specs + `motion.spec.ts`).
5. **Footer geometry re-baseline hiding a real layout regression** — removing the footer's `h2`/links forces `heading-spacing-stability.spec.ts` to new selectors, which could paper over a spacing bug. *Expected:* the rewritten test keeps the spec's gap-stability intent (block-to-block gaps stable across widths) with explicit assertions, plus owner visual acceptance at 320/768/1440px. Pinned by Task 14.
6. **State-semantics inversion (Task 9b)** — the toggle switch flips the state contract (`aria-pressed` true = paused → `aria-checked` true = playing) and re-keys 9 spec files + `lanyard3d.ts`'s comment. *Expected:* every touched spec asserts the NEW inversion (not a mechanical rename that keeps old truth values — the three explicit inversion pairs in Task 9b's table must flip), and the grep gate for `Pause animations|Resume animations|Reduced motion on|aria-pressed|motion-status|motion-toggle|data-glyph|PAUSE_BUTTON|Ambient motion` over `src/` + `tests/` returns zero matches. Pinned by this task's sweep + grep gate.

---

### Task 9: Pause/play glyphs on the motion control

> **SUPERSEDED at the owner acceptance gate (2026-12-09):** implemented and
> reviewed ALL FINDINGS ADDRESSED, but the owner rejected the glyph visual —
> *"Turn it into a toggle switch design instead"* → **Task 9b** below. History
> only; do not execute. **Task 9's tree state stays in place as Task 9b's
> starting point** (glyph markup/CSS to be replaced; `aria-label` discipline and
> the `min-height: 52px` hit-area fix carry over). Never-chase list grew here:
> deterministic `motion.spec.ts:2050/:2863/:2959` + load flakes `:2182/:2588`
> (ledger: progress.md / NEW-31…NEW-36).

**Files:**
- Modify: `src/app/SiteLayout.tsx` (`MotionControl` :38–67, button text child :62), `src/styles/global.css` (`.motion-toggle` base rule :1534–1546)
- Test: `tests/e2e/motion.spec.ts`

**Interfaces:**
- Produces: `.motion-toggle` button with `aria-label={label}` (name contract preserved: `Pause animations` / `Resume animations` / `Reduced motion on`), exactly one `<svg className="motion-toggle-glyph" data-glyph="pause"|"play" aria-hidden="true">` child, `aria-pressed`/`aria-describedby` and the status `<p>` unchanged; CSS `.motion-toggle-glyph { width: 18px; height: 18px; flex: none; }`.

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
Expected: FAIL — button still holds the text child, no glyph.

- [ ] **Step 3: Implement** in `MotionControl` (`SiteLayout.tsx:52-63`):
  - Keep `label` and `status` exactly as-is. Add `const showPause = reduced || !paused;`.
  - Add `aria-label={label}` to the button (its text child is going away — the accessible name must survive).
  - Replace the text child `{label}` (:62) with `<svg className="motion-toggle-glyph" data-glyph={showPause ? 'pause' : 'play'} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">` — pause: two rounded rects (`x=7` and `x=13.5`, `y=5`, `width=3.5`, `height=14`, `rx=1`); play: `<path d="M8 5.5v13l11-6.5z" />`.
  - `global.css`: add `gap: 8px;` to the `.motion-toggle` base rule (:1534) and a new rule beside it: `.motion-toggle-glyph { width: 18px; height: 18px; flex: none; }`.

- [ ] **Step 4: Run to verify passing + name-contract regressions**

Run: `npm run build && npm run test:e2e -- tests/e2e/motion.spec.ts -g "pause while playing|motion control|Pause animations" && npm run test:e2e -- tests/e2e/heading-spacing-stability.spec.ts -g "pause button"`
Expected: PASS — every existing `getByRole('button', { name: 'Pause animations' | 'Resume animations' })` query resolves through the new `aria-label`.

- [ ] **Step 5: Covering + HEAD check**

Run: `npm run typecheck && npm run lint && npm run test:e2e -- tests/e2e/motion.spec.ts` then prettier on the 2 touched files, `git rev-parse --short HEAD` (`a5b8987`), `git diff --cached` (empty).

---

### Task 9b: Motion control → toggle switch (owner-approved redesign of Task 9)

> Replaces Task 9 (rejected at the owner gate: *"Turn it into a toggle switch design instead"*).
> Spec: `docs/superpowers/specs/2026-12-09-motion-toggle-switch-design.md` (approved 2026-12-09).
> Task 9's tree state (glyph markup, `aria-label`, `min-height: 52px`) is the starting point: glyph/status
> markup and their CSS are replaced; the ≥48px hit-area geometry carries over. The switch does **not** join
> the shared accent-slide/zoom pattern (design: thumb slide is the only animation) — `.motion-toggle` leaves
> every accent list in `global.css`.

**Files:**
- Modify: `src/app/SiteLayout.tsx` (`MotionControl` :38–86), `src/styles/global.css` (accent lists :772–850; control rules :1534–1567), `src/lanyard3d.ts` (:24 comment only)
- Test: `tests/e2e/motion.spec.ts` (glyph test :3284–3297 → two switch tests) + re-key sweep in 8 other spec files (table below)
- Note: this task changes `global.css` numbering after :772 — Tasks 12/13/14 line references in this plan are pre-9b; locate rules by **selector content** (existing content-anchor ruling).

**Interfaces (design §Decided design):**
- Produces: `<button type="button" role="switch" aria-checked={!reduced && !paused} aria-label="Animation toggle" disabled={reduced} className="motion-switch">` containing `.motion-switch-track` → `.motion-switch-thumb` + `.motion-switch-word` (`'On'` iff checked), then sibling `<p className="motion-caption">Animation Toggle</p>`.
- **State inversion:** `aria-checked` true = playing (old `aria-pressed` true = paused). Every state assertion flips its value.
- Retired: `aria-pressed`, `aria-describedby`, `aria-live` status `<p>` + its three sentences, `Pause/Resume/Reduced motion on` names, `.motion-toggle*` classes, `data-glyph`.
- CSS: track 78×24 pill, 1px `var(--color-border-control)` (#717780), radius 999px, filled when checked; thumb 18px circle inset 2px, `translateX(54px)` when checked (76px padding box − 2 − 18 − 2), `transition: transform 200ms ease-out` — the only animation, off `var(--color-muted)` (#aeb4bd) → on `var(--color-foreground)` (#f4f4f4); word 11px/600 `var(--color-muted)` at `right: 8px` (Off) ⇄ `left: 8px` (On), no transition; disabled → border/thumb/word `var(--color-border-subtle)` (#343840), `cursor: not-allowed`, stuck Off; button `padding: 12px 0; min-height: 52px`, no border/background of its own; caption `var(--color-foreground)` 14px/600. Site tokens only.

**Re-key sweep — mapping rules:**
- Locator: `getByRole('button', { name: PAUSE_BUTTON })` (or literal `Pause/Resume/Reduced motion on` names) → `getByRole('switch', { name: 'Animation toggle' })`. Rename the `PAUSE_BUTTON` const → `MOTION_SWITCH = 'Animation toggle'` in the 6 files defining it (motion:5, heading-spacing:24, initial-viewport:12, lanyard3d:13, progressive:20, reveal-visibility:12); inline-regex files (reveal-stagger:31, constellation:120/394/411/418) swap directly.
- **State proofs invert:** any assert encoding state via the name (`Resume animations` visible after pausing, `aria-pressed='true'`) becomes `aria-checked='false'` on the same switch — never downgrade to plain visibility, never keep the old value.
- Clicks: `Pause animations`.click() / `Resume animations`.click() → `switch.click()` (read each site's context; flow unchanged, locator collapses).
- focus+Enter patterns (heading-spacing:276–294, lanyard3d:199–223) keep `focus({ preventScroll }) + Enter`, one locator instead of two; lanyard `aria-pressed` asserts invert (:203 `'true'` → `aria-checked 'false'`; :221 `'false'` → `'true'`).
- Status assert: motion:109 `#motion-status` 'system' → drop; assert `aria-checked='false'` (disabled already asserted :108).
- homepage:267: drop `'.motion-toggle'` from the accent array (switch carries no accent layer) → `['.button-primary', '.button-secondary']`.

| File | Lines to re-key |
|---|---|
| motion.spec.ts | 5, 18, 53–56, 67–71, 78, 86, 106–109, 129, 132, 136, 149, 166–167, 845, 857, 1278, 1293, 1586, 2646, 2682, 2775, 2810, 2842, 3050, 3284–3297 |
| heading-spacing-stability.spec.ts | 24, 36, 276–294 |
| initial-viewport.spec.ts | 12, 15 |
| lanyard3d.spec.ts | 13, 38, 199–223 |
| progressive-block-reveals.spec.ts | 20, 23 |
| reveal-visibility.spec.ts | 12, 20, 457, 479 |
| reveal-stagger.spec.ts | 31 |
| constellation.spec.ts | 120, 394, 411, 418 |
| homepage.spec.ts | 267 |
| src/lanyard3d.ts | 24 comment `(Pause animations)` → `(switch off)` |

- [ ] **Step 1: Write the failing tests** — in `motion.spec.ts`, delete the glyph test (:3284–3297) and add:

```ts
test('the motion control is a switch that reflects and toggles playback state', async ({ page }) => {
  await page.goto('/');
  await waitForHydration(page);
  const toggle = page.getByRole('switch', { name: 'Animation toggle' });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.motion-switch-word')).toHaveText('On');
  await expect(page.locator('.motion-caption')).toHaveText('Animation Toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('.motion-switch-word')).toHaveText('Off');
});

test('the switch is disabled and stuck off under reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await waitForHydration(page);
    const toggle = page.getByRole('switch', { name: 'Animation toggle' });
    await expect(toggle).toBeDisabled();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('.motion-switch-word')).toHaveText('Off');
  } finally {
    await context.close();
  }
});
```

- [ ] **Step 2: Re-key sweep** — apply the mapping table to all 10 files. Grep each edited file for `Pause animations|Resume animations|Reduced motion on|aria-pressed|motion-status|motion-toggle|data-glyph` — zero matches.

- [ ] **Step 3: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/motion.spec.ts -g "switch"`
Expected: FAIL — no `role="switch"` exists yet (glyph button still renders).

- [ ] **Step 4: Implement** — replace `MotionControl`'s body in `SiteLayout.tsx` (:38–86):

```tsx
function MotionControl() {
  const { hydrated, reduced, paused, setPaused } = useMotionPreferences();
  if (!hydrated) return null;

  const checked = !reduced && !paused;

  // CP7 T4 final refinement: the footer motion block is one of the contact
  // reveal waves, so its flex-child wrapper lives in SiteLayout (with the
  // data-reveal-item) and this component renders only the control content.
  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Animation toggle"
        disabled={reduced}
        className="motion-switch"
        onClick={() => setPaused(!paused)}
      >
        <span className="motion-switch-track" aria-hidden="true">
          <span className="motion-switch-thumb" />
          <span className="motion-switch-word">{checked ? 'On' : 'Off'}</span>
        </span>
      </button>
      <p className="motion-caption">Animation Toggle</p>
    </>
  );
}
```

`label` / `status` / `showPause` consts and the `<svg>` glyph + status `<p>` are deleted.

- [ ] **Step 5: CSS surgery** — in `global.css`:
  1. Accent lists: remove every `.motion-toggle` / `.motion-toggle::before` / `.motion-toggle:hover:enabled` entry at :774, :783, :798, :807, :813 (keep `.button` / `.nav-toggle` entries intact).
  2. The two `transition: none` lists (:823/:826 reduced-motion, :839/:842 paused-policy): remove the `.motion-toggle` entries, add `.motion-switch-thumb` (thumb slide must not run under reduced/paused). Remove `.motion-toggle:hover:enabled` from both `transform: none` lists (:832, :848).
  3. Replace the control rules block (:1534–1567 — base `.motion-toggle`, `.motion-toggle-glyph`, `.motion-toggle:disabled`, `.motion-status`) with:

```css
  /* Refinement E Task 9b — motion control is a toggle switch: a 78×24 pill
     track with an 18px thumb and an in-track On/Off word. Padding around the
     pill keeps the ≥48px hit area (Task 9 focus-settle geometry: the footer
     wave snaps 24px on focus, so a short target misses clicks). */
  .motion-switch {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 12px 0;
    min-height: 52px;
    border: 0;
    background: none;
    cursor: pointer;
  }

  .motion-switch-track {
    position: relative;
    width: 78px;
    height: 24px;
    border: 1px solid var(--color-border-control);
    border-radius: 999px;
    background-color: transparent;
  }

  .motion-switch[aria-checked='true'] .motion-switch-track {
    background-color: var(--color-border-control);
  }

  .motion-switch-thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background-color: var(--color-muted);
    transition: transform 200ms ease-out;
  }

  .motion-switch[aria-checked='true'] .motion-switch-thumb {
    transform: translateX(54px);
    background-color: var(--color-foreground);
  }

  .motion-switch-word {
    position: absolute;
    top: 50%;
    right: 8px;
    transform: translateY(-50%);
    color: var(--color-muted);
    font-size: 0.6875rem;
    font-weight: 600;
  }

  .motion-switch[aria-checked='true'] .motion-switch-word {
    right: auto;
    left: 8px;
  }

  .motion-switch:disabled {
    cursor: not-allowed;
  }

  .motion-switch:disabled .motion-switch-track {
    border-color: var(--color-border-subtle);
  }

  .motion-switch:disabled .motion-switch-thumb {
    background-color: var(--color-border-subtle);
  }

  .motion-switch:disabled .motion-switch-word {
    color: var(--color-border-subtle);
  }

  .motion-caption {
    color: var(--color-foreground);
    font-size: 0.875rem;
    font-weight: 600;
  }
```

- [ ] **Step 6: Run to verify passing**

Run: `npm run build && npm run test:e2e -- tests/e2e/motion.spec.ts -g "switch" && npm run test:e2e -- tests/e2e/heading-spacing-stability.spec.ts -g "paused session"`
Expected: PASS — new switch tests green; heading-spacing focus+Enter pause/resume works through `role="switch"`.

- [ ] **Step 7: Covering + gates**

Run:
```
npm run typecheck && npm run lint && npm run content:check && npm run build
npm run test:e2e -- tests/e2e/motion.spec.ts tests/e2e/heading-spacing-stability.spec.ts tests/e2e/initial-viewport.spec.ts tests/e2e/lanyard3d.spec.ts tests/e2e/progressive-block-reveals.spec.ts tests/e2e/reveal-visibility.spec.ts tests/e2e/reveal-stagger.spec.ts tests/e2e/constellation.spec.ts tests/e2e/homepage.spec.ts
npm test
grep -rn "Pause animations\|Resume animations\|Reduced motion on\|aria-pressed\|motion-status\|motion-toggle\|data-glyph\|PAUSE_BUTTON\|Ambient motion" src tests
```
Expected: lint 0 warnings; build within budgets (JS ≤130,000 B, CSS ≤8,000 B); e2e green except the never-chase list (`motion.spec:2050/:2863/:2959` deterministic + `:2182/:2588` load flakes — re-run flakes isolated, do not chase); vitest **247**; grep returns **zero matches**. Then prettier on the touched files only, `git rev-parse --short HEAD` (`a5b8987`), `git diff --cached` (empty).

---

### Task 10: Remove the planned-assistant note

**Files:**
- Modify: `src/pages/HomePage.tsx` (`<p className="approach-note">` :189), `src/styles/global.css` (`.approach-note` rule :1381)
- Test: `tests/e2e/homepage.spec.ts` (:182)

**Interfaces:**
- Produces: the string `Project assistant planned for a later phase.` gone from `src/`; `.approach-note` CSS gone.

- [ ] **Step 1: Invert the assertion first** — in `homepage.spec.ts:182` replace `toBeVisible()` with `toHaveCount(0)`:

```ts
await expect(page.getByText('Project assistant planned for a later phase.')).toHaveCount(0);
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts -g "non-motion composition"`
Expected: FAIL — the note still renders (count 1).

- [ ] **Step 3: Implement** — delete the `<p className="approach-note">…</p>` line from `HomePage.tsx:189` and the `.approach-note` rule from `global.css:1381`.

- [ ] **Step 4: Run to verify passing + sweep**

Run: `npm run build && npm run test:e2e -- tests/e2e/homepage.spec.ts && grep -rn "Built for this portfolio\|Project assistant" src/ || echo clean`
Expected: PASS, then `clean`.

- [ ] **Step 5: Covering + HEAD check**

Run: `npm run typecheck && npm run lint && npm test` (vitest 247), prettier on touched files, HEAD `a5b8987`, staged empty.

---

### Task 12: Scrollbar thumb drag + track click

**Files:**
- Modify: `src/components/scrollbar/OverlayScrollbar.tsx` (whole component, 140 lines), `src/styles/global.css` (:1640–1715 scrollbar block)
- Test: `tests/e2e/navigation.spec.ts` (constants `OVERLAY`/`OVERLAY_THUMB` already defined at :300–301)

**Interfaces:**
- Consumes: existing thumb geometry path (rAF, `data-visible`, `IDLE_MS = 800` fade).
- Produces: pointer handlers on the overlay — thumb `pointerdown` → `setPointerCapture` drag mapping vertical delta to `window.scrollTo`; track `pointerdown` (outside thumb) → proportional jump; bar stays `data-visible='true'` during drag; CSS pointer-events active only while visible. No visual changes.

- [ ] **Step 1: Write the failing test** — append to `navigation.spec.ts` (reuse the existing scroll-to-show pattern from the test at :332):

```ts
test('the overlay scrollbar thumb can be dragged and the track clicked', async ({ page }) => {
  await page.goto('/');
  // show the bar: any scroll sets data-visible=true
  await page.mouse.wheel(0, 400);
  const thumb = page.locator('.overlay-scrollbar-thumb');
  await expect(thumb).toBeVisible();
  const start = await page.evaluate(() => window.scrollY);
  const box = (await thumb.boundingBox())!;
  // drag down
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 300, { steps: 12 });
  const midVisible = await page.locator('.overlay-scrollbar').getAttribute('data-visible');
  expect(midVisible, 'bar stays visible while dragging').toBe('true');
  await page.mouse.up();
  const afterDown = await page.evaluate(() => window.scrollY);
  expect(afterDown, 'dragging down scrolls down').toBeGreaterThan(start);
  // drag back to the top
  const box2 = (await thumb.boundingBox())!;
  await page.mouse.move(box2.x + box2.width / 2, box2.y + box2.height / 2);
  await page.mouse.down();
  await page.mouse.move(box2.x + box2.width / 2, 4, { steps: 12 });
  await page.mouse.up();
  const afterUp = await page.evaluate(() => window.scrollY);
  expect(afterUp, 'dragging up scrolls back toward the top').toBeLessThan(afterDown);
  expect(afterUp, 'near the top after upward drag').toBeLessThan(50);
  // track click jumps proportionally (click well below the thumb)
  const track = await page.locator('.overlay-scrollbar').boundingBox()!;
  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.9);
  const afterClick = await page.evaluate(() => window.scrollY);
  expect(afterClick, 'track click jumps down the page').toBeGreaterThan(afterUp);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts -g "thumb can be dragged"`
Expected: FAIL — no pointer handlers; `scrollY` never changes from drag/click.

- [ ] **Step 3: Implement in `OverlayScrollbar.tsx`**
  - Thumb element: `onPointerDown` → `event.preventDefault()`, `(event.target as Element).setPointerCapture(event.pointerId)`, record `startY = clientY` and `startScroll = window.scrollY`; cancel the idle fade timer and force `data-visible='true'` for the drag duration.
  - `onPointerMove` (while captured): `ratio = maxScroll / (trackRect.height - thumbRect.height)` where `trackRect` = overlay track bounding rect, `thumbRect` = thumb bounding rect; `window.scrollTo(0, startScroll + (clientY - startY) * ratio)` — the inverse of the existing position mapping. Use `maxScroll = document.documentElement.scrollHeight - window.innerHeight`.
  - `onPointerUp`/`onPointerCancel`: release capture, resume the normal idle-fade path.
  - Track element: `onPointerDown` **only when `event.target` is the track itself** (not the thumb) → proportional jump: `fraction = (clientY - trackRect.top - thumbHeight/2) / (trackRect.height - thumbHeight)` clamped to [0,1], then `window.scrollTo(0, fraction * maxScroll)` (immediate — native convention).
  - Do not touch the existing rAF geometry path, fade logic, or scroll listener.

- [ ] **Step 4: Implement CSS in `global.css` scrollbar block**
  - Keep `.overlay-scrollbar { pointer-events: none; }` at rest (:1676).
  - Under `[data-visible='true']` (or the thumb/track children scoped by it): `.overlay-scrollbar[data-visible='true'] { pointer-events: auto; }` — so the faded-out strip never intercepts clicks (Review Focus #3).
  - Thumb: `cursor: grab;` → `cursor: grabbing` while dragging (via a `data-dragging` attribute or `:active`), `touch-action: none;` on the thumb only.
  - No changes to dimensions, colors, radii, or fade timing.

- [ ] **Step 5: Run to verify passing + regressions**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts tests/e2e/glassmorphism.spec.ts tests/e2e/parallax.spec.ts`
Expected: PASS — new drag test green; the D2 native-hidden/overlay tests (:271+) unchanged; overlay-appear/fade/collapse/coarse tests (:332/:381/:424) unchanged; parallax no-hijack green. Add one CSS-text assertion to the new test if not covered: the rest-state rule still contains `pointer-events: none`.

- [ ] **Step 6: Covering + HEAD check**

Run: `npm run typecheck && npm run lint && npm run test:e2e -- tests/e2e/navigation.spec.ts` (existing 29 + new test), `npm test` (247), prettier on touched files, HEAD `a5b8987`, staged empty. Manual verification note for owner acceptance: drag top→bottom and bottom→top in `npm run dev`.

---

### Task 13: Contact section + Web3Forms form + secondary links + budget raise

**Files:**
- Create: `src/components/contact/ContactForm.tsx`, `.env` (real key, gitignored), `.env.example` (variable name only), `tests/e2e/contact-form.spec.ts`, `tests/e2e/contact-form-unconfigured.spec.ts`
- Modify: `src/pages/HomePage.tsx` (new `#contact` section after the approach section's `</section>` at :218, before `</article>` :219), `src/app/SiteLayout.tsx` (:169 — remove `id="contact"` from the footer **in this task** to avoid a duplicate id), `src/styles/global.css` (contact + form styles), `scripts/check-bundle-budget.ts` (:20 `initialCss: 8_000` → `10_000`), `tests/e2e/navigation.spec.ts` (contact block re-scope)

**Interfaces:**
- Produces: `export function ContactForm(): JSX.Element` (no props; reads `import.meta.env.VITE_WEB3FORMS_ACCESS_KEY` itself). Section markup per design doc: `<section id="contact" className="page-section" aria-labelledby="contact-heading" tabIndex={-1}>` with `contact-eyebrow` / `h2#contact-heading` / `contact-intro` / `<ContactForm />` / `contact-secondary` (GitHub link + raw email, both reusing the existing `.footer-icon-link` class — noted as a deferred rename candidate). Submit = `button button-primary` with `<GmailGlyph />` + `Send Message`. Honeypot input `name="botcheck"` hidden via `display:none`.

- [ ] **Step 1: Write the failing tests** — two files:

**a) `tests/e2e/contact-form.spec.ts`** — every submission path mocks the endpoint first (`await page.route('**/api.web3forms.com/**', …)` installed before `page.goto`). Tests:
  1. **Hierarchy:** exact eyebrow `HAVE A PROJECT IN MIND?`, headline `Let's build something meaningful.`, supporting text, four fields by label (`Name`, `Email Address`, `Subject`, `Message`), `Send Message` button containing exactly 1 svg.
  2. **Validation:** submit empty → inline error messages visible, `aria-invalid="true"` on fields, no network request fired (route handler counts calls = 0). Enter `not-an-email` in Email → email-format error.
  3. **Success (mocked):** fill all fields, route fulfills `{ success: true }` (HTTP 200) → success panel visible, form cleared. **Payload assertion inside the handler:** `postDataJSON()` has non-empty `access_key` (uuid shape `/^[0-9a-f-]{36}$/`), `from_name` = Name value, `email` = Email value, `message` contains Subject and Message values, `botcheck === ''` (Review Focus #2 — proves interception carried the real request shape).
  4. **Error (mocked):** route fulfills `{ success: false }` (or HTTP 500) → error state with retry message; button re-enabled.
  5. **Duplicate prevention:** slow the mocked response (handler waits ~500 ms), click submit twice rapidly → route called exactly once, button disabled + `aria-busy` while in flight.
  6. **Honeypot:** `input[name="botcheck"]` exists and is not focusable/visible.
  7. **Secondary links (scoped `#contact`):** link `name: 'GitHub'` → `profile.github` href; link `name: email` → `mailto:${email}`; each contains 1 svg. (Page-wide `GitHub` queries stay scoped — the footer still has one until Task 14.)
  8. **Single id:** `document.querySelectorAll('#contact').length === 1` and the nav `Contact` link scrolls to the new section.

**b) `tests/e2e/contact-form-unconfigured.spec.ts`** — guarded: first line `test.skip(!process.env.EXPECT_UNCONFIGURED_FORM, 'run only in the env-absent sequence');`. Asserts: with the key absent from the build, submitting shows the explicit configuration-error message (exact copy pinned in brief), no network request attempted, and **no success state ever appears**.

Also re-scope `navigation.spec.ts`'s `#contact` block (currently :38–49 and :123–125): heading query → the new `h2` (`Let's build something meaningful.`), link queries → `name: 'GitHub'` / `name: email` inside `#contact`, keep svg counts and `mailto:` href asserts.

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/contact-form.spec.ts tests/e2e/navigation.spec.ts`
Expected: FAIL — no `#contact` section/form yet (navigation contact block red; new spec red).

- [ ] **Step 3: Provision the key**
  - Create `.env`: `VITE_WEB3FORMS_ACCESS_KEY=<WEB3FORMS_ACCESS_KEY>` (gitignored at `.gitignore:11-13` — verify `git check-ignore .env` succeeds).
  - Create `.env.example`: `VITE_WEB3FORMS_ACCESS_KEY=your-web3forms-access-key` plus a one-line comment (Web3Forms → dashboard → Access Keys). Never put the real key in `.env.example`, source, tests, or the report.

- [ ] **Step 4: Implement `ContactForm.tsx`**
  - Controlled fields; `noValidate` + custom validation on submit and blur-after-touch; required all four, email regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`; inline per-field errors with `aria-invalid` + `aria-describedby`.
  - State machine `idle → submitting → success | error` (+ `config` when key missing). In-flight guard ref + disabled button = duplicate prevention. Missing/empty key → configuration-error state before any fetch (honest, no fake success).
  - Submit: `fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access_key: key, subject: \`Portfolio: ${subjectField}\`, from_name: name, email, message: \`${subjectField}\n\n${messageField}\`, botcheck: '' }) })`; success ⇔ `response.ok && json.success === true`. Reset form on success; keep values on error.
  - Button: `button button-primary` with `<GmailGlyph /> Send Message`.

- [ ] **Step 5: Wire the section + move the id**
  - HomePage: new `<section id="contact" className="page-section" aria-labelledby="contact-heading" tabIndex={-1}>` after :218 with two `Reveal` groups (intro group; form + `contact-secondary` group) exactly per design doc; import `ContactForm`.
  - SiteLayout: remove only `id="contact"` from the `<footer>` (:169); footer content otherwise untouched (Task 14 owns it).
  - `contact-secondary`: `<a className="footer-icon-link" href={profile.github}><StackIcon name="github" /> GitHub</a>` + `<a className="footer-icon-link" href={\`mailto:${profile.email}\`}><GmailGlyph /> {profile.email}</a>`.

- [ ] **Step 6: CSS + budget raise**
  - `global.css`: contact section styles (`contact-eyebrow`, headline spacing per existing `.page-section` rhythm, `contact-intro`, `contact-secondary` row with gap) and form styles (label/field/error states, textarea min-height, stacked on mobile / two-column name+email row ≥768px) — lean, token-only (`--color-*`, `--radius-control`), no new hues, no animations beyond the existing `Reveal`. Reuse `.button` for submit (gap/icon rules already exist from Task 8b).
  - `scripts/check-bundle-budget.ts:20`: `initialCss: 8_000` → `initialCss: 10_000` (owner decision, precedent JS 110k→130k).

- [ ] **Step 7: Verify GREEN + contract regressions**

Run: `npm run build` (expect `initial CSS … /10.0 KB` pass, initial JS still ≤130,000) then `npm run test:e2e -- tests/e2e/contact-form.spec.ts tests/e2e/navigation.spec.ts tests/e2e/homepage.spec.ts tests/e2e/heading-spacing-stability.spec.ts tests/e2e/foundation.spec.ts` and the reveal/motion suites: `npm run test:e2e -- tests/e2e/reveal-stagger.spec.ts tests/e2e/progressive-block-reveals.spec.ts tests/e2e/reveal-visibility.spec.ts tests/e2e/motion.spec.ts`.
Expected: all PASS except the 2 known pre-existing failures (progressive:204, visibility:185). **If the new section's waves break a reveal/motion mapping, extend that spec's wave-key mapping to the new section in this task** (cadence rule unchanged; document each mapping edit in the report).

- [ ] **Step 8: Config-error special run (env-absent)**

```bash
mv .env .env.bak && npm run build && EXPECT_UNCONFIGURED_FORM=1 npx playwright test tests/e2e/contact-form-unconfigured.spec.ts; mv .env.bak .env && npm run build
```
Expected: unconfigured spec PASS (config-error UI, no request, no fake success); `.env` restored; final build back on the keyed dist. (If `mv` sequencing fails mid-way, restore `.env` before anything else — never leave the tree without it.)

- [ ] **Step 9: Covering + HEAD check**

`npm run typecheck`, `npm run lint`, `npm run build` (budgets), `npm test` (vitest 247), prettier on touched files, `git check-ignore .env` (ignored), `grep -rn "<KEY_PREFIX>" src/ tests/ docs/ .env.example` → **no matches outside `.env`**, HEAD `a5b8987`, staged empty.

---

### Task 14: Footer identity bar + contract re-keying

**Files:**
- Modify: `src/app/SiteLayout.tsx` (:169–196 footer), `src/styles/global.css` (footer block :1487+, delete `.footer-links`), `tests/e2e/navigation.spec.ts` (footer block), `tests/e2e/heading-spacing-stability.spec.ts` (:172–179), `tests/e2e/progressive-block-reveals.spec.ts` (:66), `tests/e2e/reveal-stagger.spec.ts` (:53), `tests/e2e/reveal-visibility.spec.ts` (:104), `tests/e2e/motion.spec.ts` (:2662 contact-wave — re-verify/re-key)

**Interfaces:**
- Consumes: `MotionControl` (unchanged), `StackIcon`, `.footer-icon-link` (kept — used by contact secondary links and the footer GitHub link).
- Produces: footer structure — `.footer-identity` (`.footer-name` + `.footer-role`), `.footer-meta` (GitHub link with `target="_blank" rel="noopener noreferrer"` + `.footer-copy` © line), `.footer-motion` (MotionControl, preserved); `footer-links`/`footer-icon-link`-wrapper `.footer-links` CSS deleted; reveal mappings re-keyed from `.footer-links` → `.footer-identity`.

- [ ] **Step 1: Write/rewrite the failing tests first**
  - `navigation.spec.ts` footer block → scoped `page.locator('.site-footer')`: visible text `Denver Axel Marbida`, `Agentic Full-Stack Software Developer`, `© 2026 Denver.dev`; GitHub link `name: 'GitHub'` has `target="_blank"` **and** `rel="noopener noreferrer"` (assert both attributes); motion button `name: 'Pause animations'|'Resume animations'` still present. Remove the old `Get in touch` footer queries (the string leaves the codebase entirely in this task).
  - `heading-spacing-stability.spec.ts` footer test → replace `.site-footer h2` / `.footer-links` measurements (:172–179) with the new blocks (`.footer-identity` → `.footer-meta` → `.footer-motion` top edges), keeping the spec's stability intent: gaps asserted equal across the widths the spec already sweeps. Explicit expected relationships, not absolutes.
  - Reveal specs: swap the `.footer-links` target mapping (:66/:53/:104) to `.footer-identity` so the 'contact-content' key still resolves; keep `.site-footer` wave wrappers.
  - `motion.spec.ts:2662`: re-verify `isContactWave` still identifies the footer wave (MotionControl stays there); update any cascade-count assertion to the new item count.
  - Grep sweep step: `grep -rn "Get in touch\|footer-links\|GitHub profile" src/ tests/` → only expected remnants (report any surprise).

- [ ] **Step 2: Run to verify failure**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts tests/e2e/heading-spacing-stability.spec.ts`
Expected: FAIL — footer still has the old structure.

- [ ] **Step 3: Implement the footer** (replace `SiteLayout.tsx:169-196` content, keep the `<footer>` element and its `Reveal` wrapper):

```tsx
<footer className="site-footer">
  <Reveal className="page-container site-footer-inner">
    <div className="footer-identity" data-reveal-item="0">
      <p className="footer-name">Denver Axel Marbida</p>
      <p className="footer-role">Agentic Full-Stack Software Developer</p>
    </div>
    <div className="footer-meta" data-reveal-item="1">
      <a className="footer-icon-link" href={manifest.profile.github} target="_blank" rel="noopener noreferrer">
        <StackIcon name="github" />
        GitHub
      </a>
      <p className="footer-copy">© 2026 Denver.dev</p>
    </div>
    <div className="footer-motion" data-reveal-item="2">
      <MotionControl />
    </div>
  </Reveal>
</footer>
```
  - Remove the now-unused comment block (:170–176) and `h2`/old links; keep imports that are still used (`MotionControl`, `StackIcon` — `GmailGlyph` import drops only if no other use remains in the file).
  - `global.css`: add `.footer-identity`/`.footer-name`/`.footer-role`/`.footer-meta`/`.footer-copy` styles from existing footer tokens (flex row ≥768px, stacked mobile, same gaps/rhythm); **delete `.footer-links`**; keep `.footer-icon-link` (contact links + footer GitHub use it). No new hues.

- [ ] **Step 4: Verify GREEN + full regressions**

Run: `npm run build && npm run test:e2e -- tests/e2e/navigation.spec.ts tests/e2e/heading-spacing-stability.spec.ts tests/e2e/reveal-stagger.spec.ts tests/e2e/progressive-block-reveals.spec.ts tests/e2e/reveal-visibility.spec.ts tests/e2e/motion.spec.ts tests/e2e/homepage.spec.ts tests/e2e/contact-form.spec.ts tests/e2e/foundation.spec.ts`
Expected: PASS except the 2 known pre-existing reveal failures. `mailto:` HTML asserts (homepage:32, motion:182) stay green via the contact section's email link.

- [ ] **Step 5: Covering + HEAD check**

`npm run typecheck`, `npm run lint`, `npm run build` (JS ≤130,000 / CSS ≤10,000), `npm test` (247), prettier on touched files, HEAD `a5b8987`, staged empty. Owner visual acceptance: footer at 320/768/1440px, GitHub opens new tab, motion control intact.

---

### Task 15: Full gates + consolidated Refinement-E report (absorbs old Task 11)

**Files:**
- Create: `.superpowers/sdd/2026-12-03-refinement-e/final-report.md`
- No source changes expected (any fix discovered here loops back through review).

- [ ] **Step 1: Static gates**

Run: `npm run lint && npm run typecheck && npm run content:check && npm test`
Expected: all PASS (vitest 247; format check is prettier-on-touched-files only — 18 pre-existing failures are not this phase's).

- [ ] **Step 2: Build with budgets**

Run: `npm run build`
Expected: PASS — read the `Bundle budget:` line: initial JS ≤130,000 B, initial CSS ≤**10,000** B, deferred ≤250,000, total ≤400,000.

- [ ] **Step 3: Full e2e suite**

Run: `npm run test:e2e`
Expected: 100% pass **except** the 2 A/B-proven pre-existing failures (`progressive-block-reveals:204`, `reveal-visibility:185`). Any other failure = regression from Tasks 9–14 → fix via the loop, re-run.

- [ ] **Step 4: Config-error + integrity re-verification**

Re-run the Task 13 env-absent sequence (Step 8 of Task 13) once more against the final tree; confirm `git check-ignore .env`, `grep -rn "<KEY_PREFIX>" src/ tests/ docs/ .env.example` → no matches outside `.env`, `git rev-parse --short HEAD` = `a5b8987`, `git diff --cached` empty.

- [ ] **Step 5: Write the consolidated report**

`.superpowers/sdd/2026-12-03-refinement-e/final-report.md` must include:
  1. What was implemented per task (Tasks 1–8b history + 9, 10, 12, 13, 14, 15), with file anchors.
  2. **All deferred minors** — the running total from progress.md (30 as of Task 8b; re-count after Tasks 9–15), each with file:line and severity.
  3. **Task 7 R7 remediation history** (SVG id namespacing in the generator — the Vite/Python/Gemini black-block fix) and **NEW-4 A/B result** (Task 8 exoneration evidence).
  4. **Web3Forms setup notes:** key lives in `.env` only; form name "Portfolio"; dashboard Website URL currently `localhost` → **update to the real host at deploy time**; config-error evidence; reminder that the owner's manual send is the only verified real delivery.
  5. Full final gate table (commands + counts + budget bytes).
  6. Outstanding items: owner manual send acceptance, plan Tasks 9/10 already done here (note ordering), anything superseded (Task 8 footer icon-only design → 8b → this package).

- [ ] **Step 6: Final HEAD check + report to owner**

HEAD `a5b8987`, staged empty, no commits. Present the report path and the owner checklist (manual email send, footer/scrollbar/contact visual acceptance).
