# Portfolio — Denver.dev (handoff brief)

Personal portfolio for **Denver Axel Marbida**, Agentic Full-Stack Software
Developer. React 19 + Vite 8 + Tailwind CSS v4, prerendered SSR-style via
`scripts/prerender.mjs`. Node `>=24.21.0 <25`, npm `11.19.0`
(`package.json:6-10`). Windows workspace: `D:\VScode codes\portfolio`.

Authority order: this file → plan
`docs/superpowers/plans/2026-12-14-refinement-f.md` (current; the
2026-12-09 contact-footer-scrollbar plan is history, Refinement E closed
and committed as `a0abe26`) → specs in
`docs/superpowers/specs/` → ledgers in `.superpowers/sdd/`. When they
conflict, the ledger's latest entry wins; update it, do not guess.

## Hard rules (non-negotiable)

1. **Never commit.** HEAD is pinned at `a0abe26` (Refinement E commit; was
   `a5b8987` until 2026-12-14); the tree is intentionally
   dirty and `git diff --cached` must stay empty. After every step verify
   `git rev-parse --short HEAD` = `a0abe26` and `git diff --cached --stat`
   is empty. No `git clean`, reset, stash-pop, or clone in transit — the
   dirty tree IS the work product.
2. **Owner acceptance gate per task.** Each task ends with the owner
   manually checking `npm run dev`. The next task does not start until the
   owner explicitly approves. **The owner runs the dev server themselves —
   never start one for them (2026-12-13).** Owner rejections happen at the
   gate; small fixes inline, larger tasks via subagent implement+review loop.
3. **Build before e2e.** Always `npm run build` before any
   `npm run test:e2e -- <file>`. E2E serves `dist/` on `127.0.0.1:4173`.
4. **Prettier on touched files only** (18 pre-existing repo-wide failures —
   never run `format:check` as a gate, never reformat untouched files).
5. **Secrets:** the Web3Forms key lives only in the gitignored env file
   (`.gitignore:11`) as `VITE_WEB3FORMS_ACCESS_KEY`. Never print it, commit
   it, or put it in chat. All automated tests must `page.route`-mock
   `api.web3forms.com`; the owner's manual send is the only real submission.
6. **Strict-mode lesson:** Playwright `toHaveText` on a multi-match locator
   fails immediately (no retry). Use a settle barrier (`toBeHidden()` /
   `toBeVisible()`, which retry) before `:visible` assertions after a click
   that starts a CSS transition.

## Commands

| Command                 | Purpose                                       |
| ----------------------- | --------------------------------------------- |
| `npm run dev`           | Dev server `http://127.0.0.1:5173/`           |
| `npm run build`         | Production build into `dist/` (+ budget gate) |
| `npm run test`          | Vitest unit tests (baseline: **247/247**)     |
| `npm run test:e2e -- X` | Playwright spec X (build first)               |
| `npm run typecheck`     | `tsc --noEmit`                                |
| `npm run lint`          | ESLint, `--max-warnings=0`                    |
| `npm run content:check` | Validates 4 records in `content/`             |

## Refinement F (started 2026-12-14) — current queue

Owner-approved plan: `docs/superpowers/plans/2026-12-14-refinement-f.md`;
ledger `.superpowers/sdd/2026-12-14-refinement-f/progress.md`. Strict order,
owner gate after each: **0** baseline+docs (done) · **1/1b/1c/1d** glass tokens
then glassmorphism; 1b and 1c were owner-rejected, **1d** (original grey
background, no cursor glare, neon edge lighting per the owner's pasted spec:
dim gradient ring, travelling highlights, outer glow, faint diagonal sweep,
hover brightens; glass footer, mobile menu sheet) implemented 2026-12-14,
approved · **2** header+hero layout (scrollspy, hero CTAs; constellation
move rejected and reverted; implemented 2026-12-14, awaiting owner gate) · **3** media-first bento project cards (implemented
2026-12-14; owner rework applied: monochrome theme, no blue accent, button-only card link; awaiting owner gate) ·
**4** content model + drafted case studies (implemented 2026-12-15,
awaiting owner edits + gate; never invent metrics/links/dates) · **5** case-study page [subagent] · **6** approach +
contact polish · **6b** responsive consistency pass at 320/375/768/1024/1440
(owner requirement for every task) · **7** lanyard full-3D physics [subagent] · **8** lanyard
ribbon strap/hardware/badge front+back [subagent] · **9** full gates + final
report. Baseline: vitest 247/247; JS 123.8/130.0, CSS 7.8/10.0, deferred
241.1/250.0 (only ~9 KB headroom — no Rapier/wasm), total 392.8/400.0.
Raising any budget needs owner approval. Owner reference images/videos in
the repo root are untracked owner material — leave them alone.

## Earlier state (2026-12-13, Refinement E — all closed)

- Refinement E Tasks 1–7 closed and owner-accepted. Task 8b closed
  (hero GitHub icon + footer CTAs), superseded in part by Tasks 13/14.
- Task 9 (glyph button) owner-rejected → superseded by Task 9b
  (toggle switch) → owner-rejected for zero animation → **9b-smooth
  implemented, all gates green, OWNER-APPROVED 2026-12-13.**
- 9b-smooth: track fill fades 200ms ease-out, thumb keeps its 200ms slide
  (exempted from the paused-policy `transition: none` list — the root cause
  of the snap was `global.css:835`), On/Off word is two fixed nodes
  crossfading via `opacity`+`visibility`. Settled states identical to the
  single-word layout. Regression test `tests/e2e/motion.spec.ts:3330`
  pins fill/thumb/word transitions after the pause click.
- Gates at 9b-smooth: typecheck ✓ · lint 0 warnings ✓ · content:check ✓ ·
  build JS 121.9/130.0 KB gz, CSS 7.5/8.0 KB · vitest 247/247 ·
  motion.spec 53 passed / 3 known-failed · axe (`accessibility.spec.ts`)
  8/8.

## Queue (strict order, gate after each)

1. ~~**9b-smooth gate**~~ — **APPROVED by owner 2026-12-13** ("task9b is
   approved"). Closed.
2. **Task 10** (inline, small): delete the `.approach-note` element at
   `src/pages/HomePage.tsx:189` + its CSS rule (use content anchors, line
   numbers drift). **IMPLEMENTED 2026-12-13, all gates green, awaiting
   owner gate.**
3. **Task 12** (subagent implement+review): custom scrollbar — thumb-drag
   - track-click fix. See plan Task 12 section and Review Focus in plan.
4. **Task 13** (subagent implement+review): contact section (exact copy in
   plan/spec) + 4-field Web3Forms form → `denver0504.marbida@gmail.com`.
   Create the gitignored env file with the real key (owner supplies),
   raise CSS budget 8,000 → 10,000 B at
   `scripts/check-bundle-budget.ts:20`. Tests mock the API; one guarded
   env-absent run proves the config-error state (plan mandates
   restore-first recovery if that run fails midway).
5. **Task 14** (inline): footer identity bar — "Denver Axel Marbida" /
   "Agentic Full-Stack Software Developer" / "© 2026 Denver.dev", GitHub
   link `target="_blank" rel="noopener noreferrer"`.
6. **Task 15**: full gate suite + consolidated final report (below).

Execution mode (owner-approved): hybrid — subagent loop for Tasks 12/13,
inline for 9b-smooth/10/14; owner gate after every task regardless.

## Budgets (`scripts/check-bundle-budget.ts:17-22`, gzip)

| Budget        | Limit     | Current   | Note                  |
| ------------- | --------- | --------- | --------------------- |
| initialJs     | 130,000 B | ~121.9 KB | —                     |
| initialCss    | 8,000 B   | ~7.5 KB   | → 10,000 B at Task 13 |
| deferredChunk | 250,000 B | ~241.1 KB | lazy 3D lanyard chunk |
| totalJs       | 400,000 B | ~391.0 KB | —                     |

## Known test failures — never chase (match by test title, lines drift)

Deterministic, A/B-proven pre-existing: `motion.spec` reveals/transitions
titles at `:2059`, `:2871`, `:2967`; `progressive-block-reveals` (~:199);
`reveal-visibility` (~:183). Flakes: `reveal-stagger.spec:127`, `navigation.spec` overlay-scrollbar tests, `progressive-block-reveals:162` (all load-sensitive, pass alone, 2026-12-14), `motion.spec:2191` (load-sensitive),
`constellation.spec.ts:307` (A/B-proven flaky both ways). If a full run
fails ONLY these, the run is green. Anything else is a regression.

## Key files

- `src/app/SiteLayout.tsx` — `MotionControl` (:38-66):
  `role="switch"`, `aria-checked` (true = playing), name "Animation
  toggle", static caption "Animation Toggle", two word nodes in the
  `aria-hidden` track. 78×24 pill, 18px thumb, in-track On/Off word,
  hit area ≥52px, reduced-motion = dimmed/disabled. On-fill
  `var(--color-border-subtle)` (#343840) for axe contrast (5.63:1).
- `src/styles/global.css` — switch block ~:1541-1624; reduced-motion list
  ~:816-829 (track+word included); paused kill list ~:831-837 (thumb
  deliberately absent); root paused rule :82 (scroll-behavior only).
- `src/components/motion/MotionPreferences.tsx:62-66` — sets
  `html[data-motion-policy]` = active|paused|reduced.
- `src/components/motion/animationControls.ts` — JS-only pause registry;
  `pauseMotionAnimations()` touches no CSS.
- `tests/e2e/motion.spec.ts:3295-3379` — switch tests (visible-word
  assertions use `.motion-switch-word:visible` + settle barrier).
- `tests/e2e/accessibility.spec.ts` — axe WCAG A/AA gate, must stay 8/8.
- `content/profile.json` — real name/title/email/GitHub source of truth.
- Plan: `docs/superpowers/plans/2026-12-09-contact-footer-scrollbar.md`
  (Global Constraints + Review Focus 6 are binding).
- Specs: `docs/superpowers/specs/2026-12-09-motion-toggle-switch-design.md`
  (Status line carries all amendments), contact/footer/scrollbar spec.
- Ledgers: `.superpowers/sdd/2026-12-09-contact-footer-scrollbar/progress.md`
  (current, append-only) and
  `.superpowers/sdd/2026-12-03-refinement-e/progress.md` (history of record
  for Tasks 1–8b). Append a task-log entry per task; never rewrite history.

## Task 13 contract (summary — plan is authoritative)

- Web3Forms: `POST https://api.web3forms.com/submit`, JSON
  `{access_key, subject: "Portfolio: …", from_name, email, message,
botcheck: ""}` (honeypot). Success ⇔ `response.ok && json.success`.
  Form name "Portfolio"; dashboard Website URL is `localhost` — flag for
  owner at deploy time. Plain `fetch`, no SDK.
- All e2e tests `page.route`-mock the API. One guarded env-absent run
  proves the config-error UI. Owner's manual send = only real submission.
- Owner spec (2026-12-..): contact section exact copy (in plan) + footer
  scrollbar fix are the remaining owner requirements.

## Task 15 final report must include

- All 36 deferred minors (NEW-31…NEW-36 plus priors — recount from both
  ledgers), the `constellation:307` flake record, and the 5 Task-9b
  review NITs.
- Task 7 R7 remediation history and NEW-4 A/B exoneration evidence.
- Web3Forms `localhost` dashboard flag.
- Final gate numbers (vitest count may exceed 247 if tasks add unit tests).

## Lessons baked into the ledgers

- CSS `transition: none` under a `[data-*]` policy attribute silently kills
  transitions on the very click that sets the attribute — exempt the
  control being clicked, or animate via a state the policy doesn't target.
- During a `visibility` transition the outgoing element stays `:visible`
  for the full duration; Playwright strict mode makes this a hard failure
  unless you barrier with `toBeHidden()` first.
- Axe color-contrast catches what automated functional tests miss: run
  `accessibility.spec.ts` after any footer/switch color change.
