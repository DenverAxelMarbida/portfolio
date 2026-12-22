# Refinement F — Portfolio design, case studies, full-3D lanyard

## Context

The owner asked for a UI/UX review (via ui-ux-pro-max) and a plan to improve the portfolio's layout and content, the project detail view, and the 3D ID-card lanyard. Owner decisions: **I draft the case-study copy and they edit it**, **full case-study page** at `/projects/<slug>/`, and a lanyard rework covering **strap realism, physics feel, badge design, and true 3D**.

**Revision (2026-12-14, after Task 1 shipped):** the owner switched from subtle glass to **full glassmorphism**:
- **Glow:** blue–violet light behind the glass.
- **Reflection:** a cursor-following glare plus a fixed diagonal sheen.
- **Card edges:** a shimmer that loops slowly and gets brighter and faster on hover/focus.
- **Surfaces:** nav bar, project cards, contact panel, footer, and the mobile nav menu. The Approach panels stay plain.
- **Responsive:** every screen size must stay consistent with the desktop design. This is now a requirement for every task, with its own pass in Task 6b.

**Second revision (2026-12-14, owner rejected 1b at the gate):** three items changed:
1. **Background glow:** bring back the original grey atmosphere. Remove my blue–violet glow.
2. **Hover glow:** remove my cursor-following glare. The cards keep their older soft white halo, lift and fixed sheen.
3. **Shimmer:** replace my single travelling streak with the look in `sample shimmer effect.png`. The owner chose these parts: a crisp light border, sparkle glints on the edge, and a diagonal comet streak. Glints travel the border and the streak sweeps now and then. Both are warm white with an orange tint. The reddish interior tint is **not** wanted.

This is Task **1c** below. The other 1b parts the owner did not object to are kept: the fixed sheen, the glass footer, the denser header tint, the mobile menu sheet, and the lower tints.

Task 1 is re-scoped as **1b** below. What Task 1 already shipped is kept: the accent `#8ab4ff`, the `.glass` class, and the reduced-transparency fallback.

### Review findings (what's wrong today)

| Area | Finding | Evidence |
|---|---|---|
| Project detail | Bare, unstyled list of sections. Every case-study field is empty in all 4 projects (`problem`, `proposedSolution`, `technologies`, `contributions`, links), so the page shows only a title, a summary, a "Preliminary preview · Evidence pending" badge, "Project status: Not established", and a carousel. Claims are prefixed "Intent:" / "Owner-provided:". | `src/app/AppRoutes.tsx:34-151`, `content/projects/*.json` |
| Project cards | Text-first (headline → name → summary → evidence badge → small carousel). The skill flags evidence badges and tiny media as anti-patterns for portfolios. Only the h3 is a link, so the card is not fully clickable. | `src/components/projects/ProjectCard.tsx` |
| Hero | Left-heavy. The constellation crosses the headline zone. The lanyard strap runs from the header, a long thin line. | `id problem.png`, `HomePage.tsx:70-99` |
| Lanyard | The strap is a 6-sided round tube (`TubeGeometry(...,6)`). The card is a zero-thickness quad textured with a snapshot of the DOM card. Dragging is locked to the z=0 plane, so motion is effectively 2D. No back face, no real hardware. | `LanyardScene.tsx:216-305`, `lanyard3dPhysics.ts:210-219,290-299` |
| Links | Hero GitHub link has `target="_blank"` but no `rel`. The contact GitHub link opens in the same tab. | `HomePage.tsx:92`, `:244` |
| Nav | Flat bar. No active-section state. Anchored sections can sit under the sticky header (`clipped nav bar.png`). | `SiteLayout.tsx:119-161` |
| Approach | 18 unlabeled icons in one row. The workflow reads as a long text list. | `HomePage.tsx:169-218` |

### Housekeeping

CLAUDE.md is stale: HEAD is now `a0abe26`, not the pinned `a5b8987`. Refinement E was committed. Task 0 refreshes CLAUDE.md before any other work.

## Ground rules (carry over from CLAUDE.md)

- Never commit. No reset, clean, or stash.
- Owner gate after every task. The owner runs `npm run dev`.
- Build before e2e. Prettier only on touched files. Mock Web3Forms.
- Run axe after any color change.
- Hybrid execution: tasks marked **[SA]** run as a subagent implement+review loop; the rest run inline.
- New ledger: `.superpowers/sdd/2026-12-14-refinement-f/progress.md`. New plan doc: `docs/superpowers/plans/2026-12-14-refinement-f.md`. Both are written in Task 0.
- **Budgets.** `deferredChunk` is at 241.1/250 KB and `initialCss` at ~?/10 KB (re-measure in Task 0). Any task that needs more budget stops and asks the owner before raising it.

## Tasks (strict order, gate after each)

### 0. Baseline + docs (inline)
- Update CLAUDE.md: HEAD, current state, Refinement F queue.
- Write the plan doc and the ledger.
- Record baseline gate numbers and budgets.

### 1. Design tokens: subtle glass (inline) — DONE; superseded by 1b for the visual direction
In `src/styles/global.css`, add tokens:
- `--glass-bg: rgb(255 255 255 / .04)`
- `--glass-border: rgb(255 255 255 / .09)`
- `--glass-blur: 14px`
- `--glass-highlight` (top inner 1px)
- one restrained accent, used only for focus rings, active nav, and links. Verify contrast ≥4.5:1 against `#0a0a0a`.

Also:
- Add a `.glass` utility with `backdrop-filter: blur() saturate(140%)`.
- Add a fallback `@supports not (backdrop-filter)` → solid `#121316`.
- Add `@media (prefers-reduced-transparency)` → solid.

Keep the monochrome palette and the IBM Plex Sans + mono eyebrow typography (the skill's dev-portfolio pairing already matches).

### 1b. Full glassmorphism: glow, reflection, edge shimmer (inline, replaces the rest of Task 1)

Task 1 already shipped `--color-accent`, `--glass-panel-blur`, `.glass` (frost on a `::before` carrier) and the reduced-transparency fallback. Keep the existing perf rule: **never put a backdrop-filter on an element that animates filter**.

1. **Ambient glow layer.** Add one fixed, `aria-hidden` layer behind the content and above the starfield: `body::before`, or a `.ambient-glow` div in `SiteLayout.tsx`.
   - It holds 3 large blue–violet radial gradients (periwinkle `#8ab4ff`, indigo `#6366f1`, violet `#8b5cf6`) at 12–20% alpha, roughly behind the hero right column, the projects grid and the contact section.
   - Gradients only: no `filter: blur`, and no animation, to protect the constellation frame-rate check.
   - Mobile uses smaller, repositioned glows so the composition matches desktop.
2. **Stronger glass.** The header, project cards, `.glass`, footer bar and mobile nav sheet get:
   - a lower tint, about `rgba(20,22,30,.55)`, so the glow shows through;
   - frost blur(16px) saturate(1.5) on the header, and blur(10px) on the card and `.glass` carriers;
   - a brighter top hairline.

   Text contrast must stay ≥4.5:1, which the axe gate verifies.
3. **Reflection.** Each glass surface gets a fixed diagonal sheen on its `::after` layer: a 135° gradient from white .10 to transparent, over the top-left third.
   - A cursor glare is layered on top: a radial-gradient at `var(--glare-x) var(--glare-y)`, with opacity driven by a `data-glare` attribute.
   - New `src/components/motion/glassGlare.ts` sets those values. It is one delegated, rAF-throttled `pointermove` listener on `document` for `[data-glass-glare]` elements (header, cards, contact panel, footer).
   - It only runs on `(hover: hover) and (pointer: fine)`; touch devices keep the fixed sheen.
   - It is started from `entry-client.tsx` and stays out of the SSR markup.
4. **Edge shimmer (project cards).**
   - **Markup:** `ProjectCard.tsx` gets `<span class="glass-edge" aria-hidden="true">`, a 1px ring made with `padding: 1px` and a `mask-composite: exclude` mask.
   - **Animation:** a conic-gradient bright arc in the accent colour, rotated by `@property --edge-angle` over 6s, linear and infinite.
   - **Hover/focus boost:** `glassGlare.ts` sets the card's shimmer `Animation.playbackRate` to 2.5 on `pointerenter`/`focusin` and back to 1 on leave, which keeps the arc's position without a jump. CSS raises the ring's opacity from .45 to 1 at the same time.
   - **Motion policy:** under `html[data-motion-policy='paused'|'reduced']` the animation stops and a faint static edge remains, the same pattern as the existing paused-policy rules.
5. **Mobile nav menu.** The dropdown becomes a glass sheet: `.glass` styling on `.nav-list` at max-width 767px.
6. **Tests.**
   - Update `glassmorphism.spec.ts`: the owner's revision means the old "alpha ≥ 0.72" contract becomes ≤0.6 plus axe contrast.
   - Add tests for: the glow layer present and aria-hidden; the sheen `::after` on each surface; the glare vars moving on pointermove (desktop) and staying inert under touch emulation; the shimmer running when the policy is active, stopping when paused/reduced, and `playbackRate` reaching 2.5 on hover.
   - Run `constellation.spec.ts` cadence tests and `motion.spec.ts` reveal tests to confirm the new layers don't starve frames. Known flakes are listed in CLAUDE.md.

### 1c. Rework after the 1b gate: original glow, no cursor glare, reference shimmer (inline)

Task 1b is built and its tests are green. This task changes it in place. Reference: `sample shimmer effect.png`, which shows cards with a crisp light border, bright warm glints at points on the edge, and a thin diagonal streak that ends at the border.

**1. Restore the original background (remove).**
- Delete the `body::before` glow block in `src/styles/global.css`. The existing grey `.page-starfield` radial (`rgba(184,192,202,.05)`) is the original and stays untouched.
- Keep the lower glass tints; the owner did not object to them.

**2. Remove the cursor glare (remove).**
- Delete in `global.css`:
  - `@property --glare`
  - the radial glare layer in the shared `::after` rule
  - the `[data-glare='on']` rules
  - the `--glare` transitions, including the paused-policy and reduced-motion transition resets
- Keep the fixed `linear-gradient` sheen on `::after`.
- Remove `data-glass-glare` from `SiteLayout.tsx` (header, footer) and `ProjectCard.tsx`.
- Keep the older card hover lift and soft halo (`.project-card:hover` box-shadow). They are pre-1b and the owner chose to keep them.
- Hovering a card no longer brightens the shimmer. Hover only changes its speed (see 4).

**3. New shimmer markup (`ProjectCard.tsx`).** Replace the single `<span class="glass-edge">` with an `aria-hidden` wrapper holding the parts:
```
<span class="glass-edge" aria-hidden="true">
  <i class="glass-glint"></i> ×3
  <i class="glass-comet"></i>
</span>
```
The wrapper is `position:absolute; inset:0; pointer-events:none; border-radius:inherit`.

**4. New shimmer CSS (`global.css`).**
- **Crisp border.** `.project-card { border-color: rgba(226,228,234,.55) }` replaces the accent tint. It is still 1px, so there is no layout shift. This is the light edge in the reference.
- **Glints (3 per card).** Each `.glass-glint` is a 14×2px streak: `linear-gradient(90deg, transparent, #fff4e0 50%, transparent)`. It has a warm glow: `box-shadow: 0 0 7px 1px rgba(255,150,70,.65)`. It travels the border with `offset-path: inset(0 round var(--radius-card)); offset-rotate: auto` and the existing `glass-edge-travel` keyframes.
  - Different durations (9s / 12s / 15s) and negative delays, so the three are never in step.
  - Per-card stagger via `.projects-grid > :nth-child(n)`.
  - `@supports not (offset-path: inset(0))` hides the glints.
- **Comet streak (1 per card).** A 2px-tall, `min(220px, 40%)`-wide streak with a gradient from transparent to warm white (`rgba(255,214,170,.55)` to `#fff`) and a warm head glow. It is anchored at the card's right edge, about 46% down, with `transform-origin: right center`.
  - Keyframes `glass-comet-sweep` (10s loop): invisible for ~58%, then `rotate(35deg) translateX(-130%)` to `translateX(0)` with opacity 0→1, hold, fade out. The head stops exactly on the border, and the tail trails up-left inside the card.
  - It uses transform and opacity only, so it runs on the compositor; add `will-change: transform, opacity`.
  - It sits above card content (`z-index: 1`) but is only 2px tall and mostly transparent, so text contrast is unaffected.
  - Per-card delays so the cards do not sweep together.
- **Policy.** `html[data-motion-policy='paused'] .glass-edge` and `prefers-reduced-motion: reduce` set `display:none`. The crisp border and fixed sheen remain.
- **Hover/focus speed boost.** `glassGlare.ts` becomes `cardShimmer.ts`. It drops all glare code, and keeps one delegated pair of listeners:
  - `pointerover`/`pointerout` with `closest('.project-card')` and a `relatedTarget` containment check;
  - `focusin`/`focusout`.

  It sets `playbackRate = 2.5` on `edge.getAnimations({ subtree: true })` while the card is hovered or focused, and 1 otherwise. There is no brightness change. Update `entry-client.tsx` to import `startCardShimmer`.

**5. Tests.**
- `tests/e2e/glassmorphism.spec.ts`:
  - Replace the glow test with: `body::before` has no content, and `.page-starfield` still has its grey radial.
  - Sheen test: `::after` has a `linear-gradient` and **no** `radial-gradient`.
  - Delete both glare tests (desktop and touch) and add one asserting `data-glare` never appears and `--glare-x` is never set after moving over a card, the header and the footer.
  - Shimmer tests: a `.glass-edge` wrapper exists per card with 3 `.glass-glint` and 1 `.glass-comet`, all aria-hidden. Four running animations at rate 1. Hover and focus raise all four to 2.5 on that card only. Toggle Off and reduced motion leave zero animations and `display:none`. A new border test: the resting card border colour is light (r/g/b > 200) with alpha ≥ 0.4.
- `tests/e2e/motion.spec.ts`:
  - Update the four card border pins from `rgba(138,180,255,.22)` to `rgba(226,228,234,.55)`.
  - Change the underline settle filter to ignore animations whose target is inside `.glass-edge` (`target.closest('.glass-edge')`).
- Keep the mobile-sheet test and the tint windows.

**6. Verify.**
- **Screenshots:** capture the built page at 1440 and 390 px (cards at rest, hover, and a frame with a comet mid-sweep), and compare to the reference image. Check that the glints are visible on the border and the comet ends at the edge.
- **Gates:** typecheck, lint, content:check, build budgets (CSS must stay ≤10 KB), glass + accessibility (axe) + navigation + homepage + heading-spacing + foundation + contact-form specs.
- **Performance:** run the performance suites (constellation, motion, reveal-*, progressive, parallax, initial-viewport, lanyard3d) **alone and never alongside vitest**. Twelve glints now run on the main thread, so compare the constellation cadence test against the known flake. If cadence gets worse, cut to 2 glints per card.
- **Ledger:** append a Task 1c entry and update `CLAUDE.md`.

### 2. Header + hero layout (inline)
- **Header.** Glass sticky nav. Add scrollspy with `aria-current="location"` for the active section, using one IntersectionObserver in `SiteLayout.tsx`. Add `scroll-margin-top: var(--header-h)` on sections to fix the clipping.
- **Hero.** Two-column balance: text left, lanyard column right. ~~Move the constellation out of the headline zone~~ **(owner rejected 2026-12-14: the constellation goes back to its original middle position, between the big headline and the profile card.)** Make "Get in touch" (`#contact`) the secondary CTA beside "Explore My Projects". Keep "View GitHub" as a tertiary icon link with `rel="noopener noreferrer"`.
- Fix the contact GitHub link: add `target` and `rel`.

#### 2-fix. Restore the constellation position (owner rejection at the Task 2 gate)
Context: Task 2 moved `.hero-motif` (wide: `inset: 43px 0 auto 56%`; stacked: bottom of the hero). The owner wants it back in the middle, between the headline and the card. Everything else in Task 2 (scrollspy, hero CTAs, GitHub link fixes) stays.
- `src/styles/global.css`: restore the base `.hero-motif` rule to `inset: 43px 0 auto` (the owner's tuned 43px offset), and delete the `@media (min-width: 1024px) .hero-motif { inset: 43px 0 auto 56%; }` override and its comment. This returns the original full-width placement at every size.
- `tests/e2e/navigation.spec.ts`: delete the test "F2: on wide layouts the constellation stays out of the headline column" (it asserts the rejected behaviour).
- Verify: `git diff src/styles/global.css` shows no `.hero-motif` changes against HEAD; build; run navigation, parallax, initial-viewport, constellation (known flake :307 only) specs; screenshot 1440 and 390 and confirm the constellation sits between the headline and the card; then append a ledger note and update CLAUDE.md ("2 … constellation placement reverted").

### 3. Projects grid → bento, media-first cards (inline)
- `ProjectCard.tsx`:
  - The cover image (first screenshot, static `<img>`) comes first.
  - Then category · year, project name as h3, a one-line outcome, up to 3 tech chips, and "View case study →".
  - Make the whole card clickable with the stretched-link pattern (`a::after { inset:0 }`) and a visible focus ring.
  - Hover: image scale 1.03, glass border brightens, 200ms. Disabled under reduced motion.
- Remove the public "Preliminary preview · Evidence pending" badge. Readiness stays in data only.
- Move the in-card carousel to the case-study page only.
- `HomePage.tsx`:
  - Grid: the featured project spans 2 columns on ≥1024px, the others take 1. Single column on mobile.
  - Rename "Project previews" to "Selected work".

### 4. Content model + drafted case studies (inline, owner edits at gate)
- `scripts/content/schema.ts` `ProjectFields`: add optional, strict fields:
  - `category`
  - `year`
  - `role`
  - `platforms[]`
  - `features[]` (`{title, body, screenshot: assetPath}`)
  - `cardOutcome` (one line)

  Update `PublicProjectSchema` passthrough and `content:check`.
- In all 4 `content/projects/*.json`, draft content from the existing summaries and screenshots:
  - `problem` and `proposedSolution` with `basis: "proposed"`
  - 3–4 `features` mapped to the existing screenshots
  - `technologies`
  - `contributions`
  - real screenshot `caption`s

  Tag every draft in `authorNotes: "DRAFT — owner to verify"`. **Nothing that I can't infer, such as metrics, links, or dates, gets invented.** Those fields stay null and their sections hide.
- Gate deliverable: a side-by-side summary of the drafted copy for the owner to correct.

### 5. Case-study page [SA]
Extract `ProjectDetailPage` from `AppRoutes.tsx` into `src/pages/ProjectPage.tsx`. Layout, top to bottom:
1. "← All projects" back link.
2. Hero: eyebrow (category · year), h1 headline, summary, and a meta row (Role / Platform / Stack / Status). CTAs (Live demo / Repository / APK) render only when the data exists.
3. Large cover image in a glass frame.
4. Overview → Problem → Solution (2-column on desktop).
5. Key features: alternating image/text rows built from `features[]`.
6. Gallery: reuse `ProjectMedia` carousel, plus a lightbox (`<dialog>`, Esc and arrow keys, focus return).
7. Tech chips (reuse `StackIcon` where an icon exists).
8. My role / contributions.
9. Outcomes: "Intended" vs "Results" headings replace the per-line "Intent:" prefixes.
10. Next/previous project navigation.
11. Contact CTA band.

Also:
- Per-page `<title>` and meta description through the prerender (`scripts/prerender.mjs`, check its head handling).
- Use `Reveal` for section entrances.
- Update the e2e specs that assert the old strings ("Project previews", the evidence badge, the claim prefixes). Add a `project-page.spec.ts` covering structure, lightbox keyboard, next/prev, and the no-JS single image.
- Add the project pages to `accessibility.spec.ts`.

### 6. Approach + contact polish (inline)
- Group the stack into 4 labeled clusters (Frontend · Mobile · Backend & Cloud · AI tooling), with icon + visible label chips.
- Render the workflow as a numbered 3×2 card grid (01–06) on desktop and a stacked list on mobile. Copy trimmed about 20%.
- Contact becomes a glass panel (`.glass` + `data-glass-glare`): copy + direct links on the left, form on the right (≥1024px), stacked on mobile.
- The footer identity bar becomes a full-bleed glass bar that matches the header, with the sheen and glare.

### 6b. Responsive consistency pass (inline)
The owner requires the layout to adapt to every size and stay consistent with desktop. Each task also checks its own breakpoints; this pass closes the gaps.
- **Spacing and type.** Fluid type with `clamp()` for h1/h2/body, and fluid spacing for `--gutter` and `--section-space`. Use one breakpoint set (480 / 768 / 1024 / 1280) across all new rules.
- **Hero.** At <1024px, stack text, then the lanyard. The lanyard keeps its badge proportions and is centred. The CTAs go full width at <480px.
- **Projects.** The bento grid goes 2-col featured → 2 equal → 1 col, with the same card anatomy, chips and shimmer at every size.
- **Case-study page.** At <768px, feature rows stack image-first, and the meta row wraps into a 2×2 grid.
- **Touch and safe area.** Targets ≥44px, `env(safe-area-inset-*)` on the header and footer.
- **No horizontal scroll** at any width.
- **New test `responsive.spec.ts`.** At widths 320 / 375 / 768 / 1024 / 1440, on `/` and every `/projects/<slug>/`, assert:
  - `scrollWidth ≤ clientWidth`;
  - no element overflows the viewport;
  - tap targets are ≥44px;
  - the hero, cards and contact render in the expected column count.

  Also take a screenshot set for the owner gate.

### 7. Lanyard: full-3D physics [SA]
Extend the existing deterministic verlet solver in `lanyard3dPhysics.ts`. Do **not** add Rapier: its wasm is far beyond the 9 KB of deferred headroom.
- **True 3D drag.** Grab the actual hit point on the card. Drag on a camera-facing plane at the grab depth. Pointer velocity gets a small z component from the drag direction, so flicks tumble in depth. Remove the z=0 lock in the target clamp (`:290-299`), keeping the radius and anti-wrap caps.
- **Torque and spin.** Off-center grabs and lateral release velocity spin the card about the strap axis, so the back face shows. Use light angular damping so it can do a full turn, then settle front-facing (the rest pose keeps yaw 0).
- **Strap stiffness.** Add bending constraints (i↔i+2) so the strap isn't a noodle. Add a twist parameter carried from card yaw to anchor, used by the ribbon mesh.
- **Feel tuning.** Slightly lower damping for a livelier swing, with the anti-wrap cap kept. Add a subtle idle "breathing" sway, which is off when paused or under reduced motion.
- Keep: fixed substep, determinism, pause/settle bridge, DOM reduced-motion fallback.
- Extend the unit tests for: spin settles to front, no over-the-top wrap, determinism, and bending limits.

### 8. Lanyard: strap, hardware, badge design [SA]
- **Ribbon strap.** Replace `TubeGeometry` with a flat ribbon mesh (about 22 px wide), built from the rope points with parallel-transport frames plus the twist from Task 7. It is double-sided and uses a canvas-generated woven texture repeating "DENVER.DEV ·", with no image asset. The strap root fades into the hero top with a gradient alpha, not the header line.
- **Hardware.** A lobster clasp (simple lathe/torus geometry) and a split ring through a punched slot in the card. Metal material at metalness .9, roughness .3, lit by a tiny `RoomEnvironment` PMREM, if it fits the budget. Otherwise use a baked gradient envmap.
- **Badge.**
  - Rounded PVC slab using `ExtrudeGeometry` with a small bevel (`CARD_THICKNESS_RATIO`).
  - Front: photo, name, title, Denver.dev wordmark, punched slot. Low clearcoat, and a faint holo sheen that shifts with view angle.
  - Back (new): GitHub handle, email, top stack icons, "Agentic Full-Stack Software Developer". Drawn to a second canvas texture.
  - Both faces are generated by extending the existing DOM-to-canvas drawer (`LanyardScene.tsx:384+`).
- **Layout.** Anchor at the top of the hero lanyard column with a shorter strap. Recheck `measureLanyard3dGeometry` padding so swings and spins never clip the canvas edges.
- Update the matching static badge styling for the reduced-motion DOM fallback (`ProfileCard.tsx` / CSS).

### 9. Full gates + final report (inline)
Run all gates, then the consolidated report: drafted-content checklist for the owner, budgets, known failures, and the deferred minors.

## Critical files

- `src/styles/global.css`
- `src/app/SiteLayout.tsx`
- `src/pages/HomePage.tsx`
- `src/components/projects/ProjectCard.tsx`, `ProjectMedia.tsx`
- new `src/pages/ProjectPage.tsx`, `src/app/AppRoutes.tsx`
- `scripts/content/schema.ts`, `content/projects/*.json`, `scripts/prerender.mjs`
- `src/components/motion/lanyard3dPhysics.ts`, `LanyardScene.tsx`, `cardGeometry.ts`, `cardMaterials.ts`, `cardLighting.ts`, `lanyard3dProjection.ts`
- `src/components/hero/ProfileCard.tsx`
- `scripts/check-bundle-budget.ts` (only with owner approval)

Reuse:
- `Reveal`, `ParallaxHeading`, `StackIcon`
- `ProjectMedia` carousel runtime
- `useMotionPreferences` / `registerMotionAnimationControl`
- `getProjectBySlug` / `getPublishedProjects`
- the existing DOM-to-canvas texture drawer

## Verification (every task)

1. `npm run typecheck`, `npm run lint`, `npm run content:check`, `npm run test` (vitest, count ≥ 247).
2. `npm run build`. Budget gate must pass.
3. Run the touched e2e specs, then `accessibility.spec.ts`, which must stay all-pass and now includes the project pages. Known failures per CLAUDE.md are ignored.
4. Visual check of built `dist/` screenshots at 320 / 375 / 768 / 1024 / 1440. Every task must look consistent with desktop at each width. Lanyard checks: drag, flick, spin to the back face, pause toggle, reduced motion (DOM fallback), `?lanyard=3d|dom`.
5. `git rev-parse --short HEAD` is unchanged and `git diff --cached` is empty. Append a ledger entry.
6. Owner gate on `npm run dev` (owner-run). The next task starts only on explicit approval.
