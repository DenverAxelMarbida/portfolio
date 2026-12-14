# Motion Control → Toggle Switch (Task 9 redesign) — Design

**Date:** 2026-12-09 · **Status:** approved 2026-12-09 (owner picked mockup C + caption amendment; "Okay got it. Yes, build it.") · **amended 2026-12-11:** On-state fill `#717780` → `#343840` (`var(--color-border-subtle)`) after the axe WCAG gate caught `#aeb4bd` on `#717780` at 2.16:1 (needs 4.5:1) — word now 5.63:1 · **amended 2026-12-13 (9b-smooth):** owner rejected the instant snap ("Add smooth animation to the animation toggle. Do not change anything else.") → fill fade 200ms ease-out on the track, thumb slide kept at 200ms, word becomes two fixed nodes (`--on` left:8px / `--off` right:8px) crossfading via `opacity`+`visibility` 200ms ease-out — settled states byte-identical to the single-word layout; thumb exempted from the paused-policy `transition: none` list (global.css:835) so the click that pauses still animates; track+word added to the reduced-motion list; regression test `motion.spec:3330` pins fill/thumb/word `transition-property` + `0.2s` after the pause click
**Context:** Task 9 (pause/play glyph button) was rejected at the owner acceptance gate: *"Turn it into a toggle switch design instead."* Mockup session: `.superpowers/brainstorm/1680-1796907363/` (persists).

## Intent

The footer motion control becomes a toggle switch with a static caption **"Animation Toggle"** below it. The dynamic status sentences ("Ambient motion is on/paused…") are removed entirely.

## Approaches considered (mockups)

- **A · Bare pill switch** — no text anywhere. Not chosen.
- **B · Switch + "Animations" label** — visible label beside the switch. Not chosen.
- **C · In-track On/Off word** — **chosen by owner**, plus the owner's amendment: replace the text below with the static caption "Animation Toggle".

## Decided design

**Visual** (site tokens only — monochrome):

- Pill track: 24px tall, 78px wide, radius 999px, 1px `var(--color-border-control)` (#717780).
- Thumb: 18px circle, 2px inset.
- **On:** track filled #343840 (`var(--color-border-subtle)`, owner amendment 2026-12-11 for WCAG AA), thumb #f4f4f4 at right (10.7:1 on fill), word **"On"** at left (#aeb4bd, 11px, weight 600, **5.63:1** on fill).
- **Off:** track transparent, thumb #aeb4bd at left, word **"Off"** at right.
- **Reduced-motion (OS setting active):** border/thumb/word #343840 (`var(--color-border-subtle)`), stuck Off, **not clickable** — the site honors the visitor's OS preference and does not offer an override (existing accepted behavior).
- **Caption below:** `Animation Toggle` — #f4f4f4, 14px, weight 600, identical in every state (replaces the aria-live status line).
- Thumb slide: existing 200ms ease-out transition pattern; no other animation introduced.
- **Hit area:** effective clickable height ≥48px via padding around the 24px pill — carries Task 9's focus-settle geometry fix (the footer wave snaps 24px on focus; a shorter target misses clicks). Visual stays switch-sized.

**Behavior:**

- Click anywhere on the switch toggles ambient motion, through the existing `useMotionPreferences().setPaused` — the motion system itself is untouched.
- Three states: on / off / OS-reduced (disabled, off).

**Accessibility:**

- `role="switch"` with `aria-checked`; accessible name **"Animation toggle"** (matches the visible caption — WCAG 2.5.3 label-in-name).
- **Retired with this redesign:** `aria-label` Pause/Resume/Reduced-motion-on, `aria-pressed`, `aria-describedby="motion-status"`, the `aria-live` status `<p>`, and its three sentences. No live region replaces it — the switch conveys its own state.

**Test contract (owned by the redesign task):**

- Every `getByRole('button', { name: 'Pause animations' | 'Resume animations' | 'Reduced motion on' })` query re-keys to the switch (role + "Animation toggle" name).
- Task 9's glyph test is replaced by switch-state tests (on ⇄ off toggle, disabled under reduced-motion).
- heading-spacing click-geometry test re-verified against the ≥48px hit area.

## Non-goals / anti-goals

- No new dependencies, no icon library, **no glyph** (rejected), no colors outside existing tokens, **no status sentences** (replaced by the static caption).
- No changes to the motion system (`animationControls`, `useMotionPreferences`), footer structure (Task 14 owns the footer), or any other footer content.
- No visible-state word other than On/Off; no label beside the switch (Option B was not chosen).

## Constraints carried from the plan

No git commits (HEAD `a5b8987`); budgets (initial CSS ≤8,000 B until Task 13 raises it to 10,000); prettier on touched files only; monochrome; WCAG 2.5.3.

## Left to the builder (plan step)

Exact padding/transition values, the grep-driven full list of tests to re-key, and the bookkeeping that supersedes the plan's Task 9 section (as Task 9b).
