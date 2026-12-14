# Contact Section, Email Integration, Footer & Scrollbar Fix — Design

**Date:** 2026-12-09 · **Status:** awaiting owner approval (builder check done — 3 questions answered, see "Builder-check decisions")
**Owner spec:** delivered 2026-12-09 in-session ("Portfolio Refinement: Contact Section, Email Integration, Footer & Scrollbar Fix").

## Intent

Turn the portfolio's Contact area into a real, working invitation: a content-rich section with an embedded form that actually delivers messages to the owner's Gmail, a clean identity footer, and a scrollbar whose thumb can be dragged again — all inside the established minimalist black-and-gray constellation design system, with no new dependencies.

## Goals

1. Contact section with the exact content hierarchy (eyebrow / headline / supporting text) and a 4-field form (Name, Email Address, Subject, Message) + "Send Message" submit with the existing envelope icon.
2. Real email delivery to `denver0504.marbida@gmail.com` via **Web3Forms** (owner's choice), with validation, loading/success/error states, duplicate-submission prevention, and spam protection.
3. Secondary contact options near the form: existing GitHub icon + "GitHub" → owner's profile; owner's email address as a `mailto:` alternative.
4. Icons on all CTAs per spec: hero GitHub icon (already shipped in Task 8b), envelope on "Send Message", GitHub on the contact "GitHub" link. 16–18px, existing components only.
5. New footer: **Denver Axel Marbida** / **Agentic Full-Stack Software Developer** / **© 2026 Denver.dev** + GitHub link that opens in a new tab (`target="_blank"` + `rel="noopener noreferrer"`) + the existing motion pause/resume control and its status text preserved.
6. Scrollbar thumb drag restored (mouse down/hold/drag vertically, top↔bottom), track clicks work, wheel/trackpad/touch untouched, existing overlay appearance preserved.

## Non-goals / anti-goals

- No new npm dependencies (no Web3Forms SDK — plain `fetch`; no form libraries; no icon libraries).
- No backend, no serverless functions, no deployment-host changes (site stays static `dist/` output).
- No gradients/glass/glow/decorative illustrations; no oversized icons; no new animation systems; ambient stars and motion behavior untouched.
- No changes to unrelated sections (hero copy, projects, approach, nav) beyond the icon/CTA work already specified.
- Do not restore the native OS scrollbar (its 8px gutter clipped the glass nav — the reason the overlay exists).

## Constraints

- Static site: everything the client uses ships in the JS bundle. Web3Forms access keys are documented by Web3Forms as safe for client-side use; regardless, the key lives in `.env` (`VITE_WEB3FORMS_ACCESS_KEY`, already gitignored at `.gitignore:11-13` with `!.env.example` allowed) and is never written into source files. `.env.example` documents the variable without the real key.
- Build/CI honesty: if the env var is missing, the form renders but submission surfaces an explicit configuration error state — never a fake success.
- Contracts: existing e2e suites pin the current footer/contact structure (`navigation.spec.ts` `#contact` link queries, `heading-spacing-stability.spec.ts:179` footer geometry, 3 reveal specs matching `.footer-links`, foundation/homepage). These specs are updated as part of this work; every change is justified in the brief.
- Budgets: initial JS ≤130,000 B gz (now 122.0), CSS **≤10,000 B** (raised from 8,000 by owner decision 2026-12-09 — precedent: JS 110k→130k; current 7.3), deferred ≤250,000, total ≤400,000. Plain-fetch form adds only a few hundred bytes. The raise is applied in `scripts/check-bundle-budget.ts` as part of Task 13.
- Never commit. HEAD stays `a5b8987`; tree intentionally dirty.

## Builder-check decisions (owner answers, 2026-12-09)

The builder check raised three questions; the owner answered all three:

1. **Key & test policy — "Real key in .env, mocked tests":** the real Web3Forms key lives in gitignored `.env` (`VITE_WEB3FORMS_ACCESS_KEY`) for dev and gate builds. **Every automated test intercepts `api.web3forms.com` with `page.route` mocks — no test ever sends real mail.** One dedicated e2e run with the env var unset verifies the honest config-error state. The owner's manual acceptance send is the only real submission.
2. **CSS budget — "Raise to 10,000 B":** owner-decision raise applied to the hard gate in `scripts/check-bundle-budget.ts` (Task 13), keeping styling lean but not failing the build on a legitimate contact section + form + footer.
3. **Reveal structure — "Keep cadence rule, regroup freely":** the 100 ms-per-group cadence rule stays; groups and `data-reveal-item` indices are rewritten to fit the new structure, and **the pinned specs are updated as part of the work — including `motion.spec.ts`'s contact-wave contract (`motion.spec.ts:2662`), which this doc now lists under contracts.**

## Approaches considered

### Email delivery
| Option | Trade-offs | Decision |
|---|---|---|
| FormSubmit | Zero config, but owner already holds a Web3Forms account | Rejected (owner picked Web3Forms) |
| **Web3Forms** | Free tier (250 submissions/mo), account exists, key is client-intended, native honeypot (`botcheck`), no SDK needed | **CHOSEN by owner** — key `<WEB3FORMS_ACCESS_KEY>`, form name "Portfolio" |
| EmailJS | Template/service/key config in client, more moving parts | Rejected |

**Caveat recorded:** the Web3Forms dashboard "Website URL" was set to `localhost`. Treat it as metadata for now; when a real host exists (Phase 5), update it to the production origin. Local/dev submission from localhost matches the recorded URL.

### Scrollbar fix
| Option | Trade-offs | Decision |
|---|---|---|
| Restore native scrollbar | Reintroduces the 8px gutter that clipped the glass nav (the documented reason it was hidden) | Rejected |
| **Add interaction to the existing overlay** | Keeps exact appearance/positioning; adds thumb drag + track click handlers; wheel/touch unaffected because they never depended on the overlay | **CHOSEN** |
| Replace with a library | New dependency, visual drift | Rejected |

Root cause (verified): native bar hidden (`global.css:1650-1653`), overlay is `pointer-events: none` (`:1676`) with zero pointer handlers (`OverlayScrollbar.tsx`) — built decorative-only. Fix = selective `pointer-events: auto` on the thumb + pointer-capture drag mapping vertical delta to `window.scrollTo`, track click scrolls proportionally to click position, visibility/idle-fade logic reused (dragging holds the bar visible).

### Contact / footer structure
- Today `id="contact"` **is** the footer. New structure: a new `<section id="contact" class="page-section">` on the homepage holds the eyebrow/headline/support/form/secondary links (nav's `/#contact` keeps landing correctly); the `<footer>` becomes the identity bar below it and **loses** `id="contact"` (single-element id rule).
- The Task-8b footer CTAs are superseded: "Get in touch" is replaced by the form itself; "GitHub" moves to the form's secondary links and the footer link.
- Footer keeps its `Reveal` wrapper and the `MotionControl` block (pause/resume + status text) — motion behavior preserved.

## The design

### 1. Contact section (`src/pages/HomePage.tsx` + new `src/components/contact/ContactForm.tsx`)

```
<section id="contact" class="page-section" aria-labelledby="contact-heading">
  <Reveal>
    <p class="contact-eyebrow">HAVE A PROJECT IN MIND?</p>
    <h2 id="contact-heading">Let's build something meaningful.</h2>
    <p class="contact-intro">Have an idea, an opportunity, or a problem
       worth solving? I'd be glad to hear about it. Send me a message and
       let's start a conversation.</p>
  </Reveal>
  <Reveal>
    <ContactForm />                      ← name/email/subject/message + submit
    <div class="contact-secondary">      ← below the form
      <a …GitHub icon + "GitHub"…>
      <a href="mailto:…">denver0504.marbida@gmail.com</a>
    </div>
  </Reveal>
</section>
```

**ContactForm behavior**
- Controlled fields; `noValidate` + custom validation on submit (and blur-after-touch): required all four, email format regex, inline per-field error messages, `aria-invalid` + `aria-describedby`.
- States: `idle → submitting → success | error`. Button disabled + `aria-busy` while submitting (duplicate prevention: in-flight guard ref + disabled button). Success clears the form and shows a confirmation panel; error shows a retry message. Missing `VITE_WEB3FORMS_ACCESS_KEY` → explicit configuration-error message (honest, no fake success).
- Delivery: `fetch('https://api.web3forms.com/submit', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ access_key, subject, from_name: Name, email: Email, message: Subject + '\n\n' + Message, botcheck: '' }) })`; success ⇔ `response.ok && json.success`. Web3Forms sets reply-to from the `email` field so replies reach the visitor's address from the owner's Gmail (verify during implementation; document actual behavior).
- Spam: Web3Forms honeypot — hidden `botcheck` input (auto-styled `display:none`, not `aria-hidden`-tabbable), plus Web3Forms' server-side scoring.
- Submit button: `button button-primary` with `<GmailGlyph />` before "Send Message" (16px, gap 8 — same tokens as Task 8b).

### 2. Icons & CTAs
- Reuse only: `GmailGlyph` (envelope), `StackIcon name="github"`. No new components unless a tiny inline reuse proves cleaner — default is reuse.
- Hero "View GitHub" icon: already shipped (Task 8b) — verified, not re-done.
- All icons 16px (within the 16–18px spec), `flex: none`, `currentColor`/foreground inheritance, hover/focus inherited from the existing `.button` / link rules.

### 3. Footer (`src/app/SiteLayout.tsx`)

```
<footer class="site-footer">
  <Reveal class="page-container site-footer-inner">
    <div class="footer-identity">
      <p class="footer-name">Denver Axel Marbida</p>
      <p class="footer-role">Agentic Full-Stack Software Developer</p>
    </div>
    <div class="footer-meta">
      <a href={github} target="_blank" rel="noopener noreferrer"
         aria-label="GitHub profile">[StackIcon github] GitHub</a>
      <p class="footer-copy">© 2026 Denver.dev</p>
    </div>
    <div class="footer-motion" data-reveal-item="…">
      <MotionControl />                   ← preserved exactly
    </div>
  </Reveal>
</footer>
```
- Layout: identity left, meta (GitHub + copyright) and motion control arranged to stay balanced at 320→1440px (flex column on mobile, row on ≥768px — final values decided against the existing `.site-footer` tokens).
- The `footer-links`/`footer-icon-link` CSS from Task 8b is removed or repurposed (its consumers move into the contact section — secondary links reuse `.footer-icon-link`-style tokens via a shared selector if that minimizes CSS churn; builder's call).
- Footer reveal keeps cadence with existing `data-reveal-item` waves.

### 4. Scrollbar (`OverlayScrollbar.tsx` + `global.css`)

- Thumb: `pointer-events: auto; cursor: grab / grabbing`, `touch-action: none` on the thumb only.
- `pointerdown` on thumb → `setPointerCapture`, record start Y + start `scrollY`; `pointermove` → `window.scrollTo(0, startScroll + (clientY − startY) × (maxScroll / (innerHeight − thumbHeight)))` (inverse of the existing geometry mapping); `pointerup/cancel` → release, resume idle fade.
- Track `pointerdown` (not on thumb) → proportional jump: `scrollY` maps click position to document position (overlay-bar convention; native page-step behavior is a reasonable alternative — builder's call, note in report).
- While dragging: cancel idle timer, keep `data-visible="true"`; geometry still follows scroll (existing rAF path).
- Coarse pointers: existing `display:none` rules (`:1701-1709`) already hide the overlay — drag code never engages; wheel/touch paths untouched (they never went through the overlay).
- No visual changes: same track/thumb CSS, colors, dimensions, fade timing.

### 5. Verification

- **New e2e** (`tests/e2e/contact-form.spec.ts`): hierarchy renders (exact eyebrow/headline/support text), field validation errors (empty + bad email), success state via `page.route` interception of `api.web3forms.com` (mock success/failure — tests never send real mail), error state, submit disabled while in flight (duplicate prevention), honeypot present and hidden, Send Message contains envelope svg, secondary links (GitHub + raw email), footer identity/copyright/GitHub `_blank`+`rel`.
- **New e2e** (extend `navigation.spec.ts` or `scrollbar` spec): thumb drag top→bottom and bottom→top changes `window.scrollY` correctly; track click jumps; wheel scrolling still works; footer GitHub `target`/`rel` asserted.
- **Updated contracts:** `navigation.spec.ts` `#contact` queries → new section links; `heading-spacing-stability.spec.ts` → footer geometry re-baselined (structure intentionally changed); reveal specs' `.footer-links` mapping → update selector to whatever the new footer/contact structure uses (cadence rule unchanged, grouping rewritten per owner decision 3); **`motion.spec.ts:2662` contact-wave contract → re-keyed to the new structure**; foundation/homepage mailto + "View GitHub" assertions stay green.
- **Full matrix** per established gates: typecheck, lint 0, build vs budgets, e2e suites, vitest, prettier on touched files, HEAD `a5b8987` / nothing staged.
- **Manual owner acceptance:** real submission path documented — owner sends one test message from the dev server and confirms arrival in Gmail (the only step automation can't honestly claim).

### 6. Sequencing

Executed as SDD tasks in the established loop (brief → TDD implement → review package → scoped review → owner visual acceptance), roughly:
1. **Task 12** — scrollbar drag fix (self-contained, no content contracts).
2. **Task 13** — contact section + form + Web3Forms integration + secondary links + icon CTAs + `.env`/`.env.example` + CSS budget raise to 10,000 B + mocked-endpoint test harness (route interception; no real mail from tests).
3. **Task 14** — footer redesign (identity/copyright/GitHub `_blank`) + contract updates (navigation, heading-spacing, reveal specs, motion.spec contact-wave).
4. **Task 15** — full gates + consolidated Refinement-E report (absorbs old Task 11; surfaces all deferred minors, currently 30).

Plan Tasks 9 (motion-toggle glyphs) and 10 (approach-note removal) remain pending **after** this package, unless the owner re-prioritizes.

## What's left to the builder

Implementation detail: exact CSS values against existing tokens, component file placement, the track-click convention (proportional vs page-step), spec selector updates, Web3Forms reply-to behavior verification, and the full test matrix execution. All are recorded in per-task briefs with STOP conditions.
