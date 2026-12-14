import { expect, test, type Page } from '@playwright/test';

/**
 * CP7 Refinement D — glassmorphism (T6) + themed scrollbar.
 *
 * D1: the header and project cards are frosted glass — a translucent
 * charcoal tint (alpha ≥ 0.72 so header text keeps ≥ 6:1 over bright
 * content) over `backdrop-filter` blur + saturate, with the hairline top
 * highlight delivered as an inset box-shadow (zero layout delta; the
 * existing 1px borders stay). Browsers without backdrop-filter fall back
 * to the opaque `--color-card` inside an explicit `@supports not` rule.
 * The ProfileCard keeps its solid surface — glass on the hero card was
 * scoped out of D.
 *
 * D1-refinement (owner, "go with A"): the two approach panels
 * (.approach-overview / .approach-workflow) return to the plain pre-D
 * look — transparent, no tint, no hairline shadow, no backdrop blur —
 * while keeping the accepted 24px radius. Their plainness is asserted
 * directly below; they are no longer GLASS_SURFACES.
 *
 * D2 (revision round 2, owner Option 2): the native themed scrollbar's 8px
 * layout gutter visually cut the full-bleed glass nav bar at the window's
 * right edge, so the native bar is now hidden outright — standard
 * `scrollbar-width: none` plus `::-webkit-scrollbar { display: none }` —
 * and the reference look from `themed scrollbar example.png` (8px pill,
 * fully rounded `#333537` thumb) is drawn by the custom overlay scrollbar
 * component, which occupies zero layout space. The old Firefox-scoped
 * `@-moz-document` `scrollbar-color` pair and the `::-webkit-scrollbar`
 * width/track/thumb geometry are gone with the native bar.
 *
 * Scroll perf: the frost is constant — every glass surface keeps its
 * backdrop blur at rest and mid-scroll alike. The old `is-scrolling`
 * suspension (blur dropped while scrolling, restored at rest) read as a
 * sharp↔blurry flip and is gone; the constellation cadence gate holds
 * without it.
 */

const GLASS_SURFACES = ['.site-header', '.project-card'];

/** The approach panels opted out of glass; they must read as plain. */
const PLAIN_SURFACES = ['.approach-overview', '.approach-workflow'];

interface SurfaceStyle {
  backgroundColor: string;
  backdropFilter: string;
  boxShadow: string;
}

async function styleOf(page: Page, selector: string): Promise<SurfaceStyle> {
  return page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      const own =
        style.backdropFilter ||
        (style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter ||
        '';
      // Cards and panels frost through a ::before carrier (the surface's own
      // reveal animation would otherwise starve the cascade sampler); the
      // header still frosts directly. Read whichever layer carries it.
      if (own && own !== 'none') {
        return {
          backgroundColor: style.backgroundColor,
          backdropFilter: own,
          boxShadow: style.boxShadow,
        };
      }
      const pseudo = getComputedStyle(element, '::before');
      return {
        backgroundColor: style.backgroundColor,
        backdropFilter:
          pseudo.backdropFilter ||
          (pseudo as CSSStyleDeclaration & { webkitBackdropFilter?: string })
            .webkitBackdropFilter ||
          '',
        boxShadow: style.boxShadow,
      };
    });
}

/** Alpha of a computed rgb()/rgba() background; rgb() without alpha → 1. */
function alphaOf(backgroundColor: string): number {
  const match = /rgba?\(([^)]+)\)/.exec(backgroundColor);
  if (!match) return Number.NaN;
  const parts = match[1]!.split(',').map((part) => Number(part.trim()));
  return parts.length === 4 ? parts[3]! : 1;
}

test('D1: header and project cards are frosted glass', async ({ page }) => {
  await page.goto('/');
  for (const selector of GLASS_SURFACES) {
    const style = await styleOf(page, selector);
    const alpha = alphaOf(style.backgroundColor);
    expect(Number.isFinite(alpha), `${selector} background parses`).toBe(true);
    expect(alpha, `${selector} tint stays translucent`).toBeLessThan(1);
    expect(alpha, `${selector} tint alpha >= 0.72 for text contrast`).toBeGreaterThanOrEqual(0.72);
    expect(style.backdropFilter, `${selector} backdrop blur`).toContain('blur(');
    expect(style.boxShadow, `${selector} inset hairline highlight`).toContain('inset');
  }
  // The saturate pass stays on the header only — the large panels drop it
  // to hold the constellation cadence gate with the frost always on.
  const header = await styleOf(page, '.site-header');
  expect(header.backdropFilter, 'the header keeps the saturate pass').toContain('saturate(');
  const card = await styleOf(page, '.project-card');
  expect(card.backdropFilter, 'project cards drop saturate for the cadence gate').not.toContain(
    'saturate(',
  );
});

test('D1: the approach panels are plain — no tint, blur, or hairline (owner: go with A)', async ({
  page,
}) => {
  await page.goto('/');
  for (const selector of PLAIN_SURFACES) {
    const style = await styleOf(page, selector);
    expect(style.backgroundColor, `${selector} has no tint`).toBe('rgba(0, 0, 0, 0)');
    expect(
      style.backdropFilter === '' || style.backdropFilter === 'none',
      `${selector} does not frost what is behind it`,
    ).toBe(true);
    expect(style.boxShadow, `${selector} has no inset hairline`).toBe('none');
    const radius = await page
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).borderRadius);
    expect(radius, `${selector} keeps the accepted 24px radius`).toBe('24px');
  }
  // The carrier ::before itself must be gone — not merely transparent.
  const carrier = await page.evaluate(() => {
    const element = document.querySelector('.approach-overview');
    if (!element) return 'missing';
    return getComputedStyle(element, '::before').content;
  });
  expect(carrier, 'the approach panels carry no ::before frost layer').toBe('none');
});

test('D1: @supports not (backdrop-filter) falls back to the opaque card color', async ({
  page,
}) => {
  await page.goto('/');
  const fallbackRules = await page.evaluate(() => {
    const matches: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        const supports = rule as { conditionText?: string; cssRules?: CSSRuleList };
        if (
          typeof supports.conditionText === 'string' &&
          /^not\b/i.test(supports.conditionText) &&
          /backdrop-filter/i.test(supports.conditionText)
        ) {
          for (const inner of Array.from(supports.cssRules ?? [])) matches.push(inner.cssText);
        }
        if (supports.cssRules) walk(supports.cssRules);
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules);
      } catch {
        // Cross-origin sheets expose no rules; this app ships same-origin CSS.
      }
    }
    return matches;
  });
  expect(fallbackRules.length, 'an @supports not (backdrop-filter…) block exists').toBeGreaterThan(
    0,
  );
  for (const selector of GLASS_SURFACES) {
    const rule = fallbackRules.find((text) => text.includes(selector));
    expect(rule, `fallback rule covering ${selector}`).toBeDefined();
    expect(rule!, `${selector} fallback uses the opaque card color`).toContain('var(--color-card)');
  }
  // Plain panels must not reappear as opaque cards in the fallback either.
  for (const selector of PLAIN_SURFACES) {
    const rule = fallbackRules.find((text) => text.includes(selector));
    expect(rule, `no fallback rule covering plain ${selector}`).toBeUndefined();
  }
});

test('D1: the ProfileCard keeps its solid surface — no glass blur on the hero card', async ({
  page,
}) => {
  await page.goto('/');
  for (const selector of ['.profile-card-shell', '.profile-card']) {
    const style = await styleOf(page, selector);
    expect(
      style.backdropFilter === '' || style.backdropFilter === 'none',
      `${selector} must not blur what is behind it`,
    ).toBe(true);
  }
});

test('D1: frost stays constant through a scroll — no suspension flip', async ({ page }) => {
  await page.goto('/');

  // At rest the full frost is on (paired with the surface test above).
  const atRest = await styleOf(page, '.project-card');
  expect(atRest.backdropFilter, 'at-rest frost').toContain('blur(');

  // One task: dispatch the scroll, then read the class and the computed
  // styles synchronously — the old suspension armed `is-scrolling` and
  // dropped the large panels' blur in this exact window.
  const during = await page.evaluate(() => {
    window.dispatchEvent(new Event('scroll'));
    const pick = (selector: string) => {
      const element = document.querySelector(selector);
      const style = element ? getComputedStyle(element) : null;
      const own = style?.backdropFilter ?? '';
      // Cards/panels frost via their ::before carrier; the header directly.
      const backdrop =
        own && own !== 'none'
          ? own
          : element
            ? (getComputedStyle(element, '::before').backdropFilter ?? '')
            : '';
      return {
        backdrop,
        background: style?.backgroundColor ?? '',
      };
    };
    return {
      armed: document.documentElement.classList.contains('is-scrolling'),
      card: pick('.project-card'),
      approach: pick('.approach-overview'),
      workflow: pick('.approach-workflow'),
      header: pick('.site-header'),
    };
  });

  expect(during.armed, 'no is-scrolling suspension class is ever armed').toBe(false);
  expect(during.card.backdrop, 'project cards frost through the scroll').toContain('blur(');
  expect(during.approach.backdrop, 'the plain approach panel never frosts').toBe('none');
  expect(during.workflow.backdrop, 'the plain workflow panel never frosts').toBe('none');
  expect(during.header.backdrop, 'the header frosts through the scroll').toContain('blur(');
  expect(alphaOf(during.card.background), 'the tint itself stays translucent').toBeLessThan(1);
  expect(during.approach.background, 'the approach panel stays transparent').toBe(
    'rgba(0, 0, 0, 0)',
  );

  // A real scroll + settle: frost still on where glass remains, class still
  // absent — the sharp↔blurry flip is gone in both directions.
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(400);
  const after = await styleOf(page, '.project-card');
  expect(after.backdropFilter, 'frost survives a settled scroll').toContain('blur(');
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('is-scrolling')),
    'the suspension class never appears',
  ).toBe(false);
});

test('D1: the approach panels use 24px corners', async ({ page }) => {
  await page.goto('/');
  const radii = await page.evaluate(() => {
    const radiusOf = (selector: string) => {
      const element = document.querySelector(selector);
      return element ? getComputedStyle(element).borderRadius : null;
    };
    return {
      overview: radiusOf('.approach-overview'),
      workflow: radiusOf('.approach-workflow'),
      card: radiusOf('.project-card'),
    };
  });
  expect(radii.overview, 'approach overview radius').toBe('24px');
  expect(radii.workflow, 'approach workflow radius').toBe('24px');
  expect(radii.card, 'project cards keep their accepted 12px').toBe('12px');
});

test('D2: the native scrollbar is hidden and the reference pill renders as an overlay', async ({
  page,
}) => {
  await page.goto('/');
  // Owner Option 2 (2026-12-03): the native themed scrollbar kept an 8px
  // layout gutter at the window's right edge that visually clipped the
  // full-bleed glass bar — no page content could paint under it. The
  // reference look from `themed scrollbar example.png` (an 8px pill with a
  // fully rounded #333537 thumb) is now drawn by the custom overlay
  // scrollbar; the native bar itself must be gone.
  const scrollbarWidth = await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollbarWidth,
  );
  expect(scrollbarWidth, 'the standard property hides the native bar').toBe('none');

  // Classic pseudo-element rules never surface in computed styles; walk the
  // CSSOM for the WebKit hide rule (same technique as the old D2 test).
  const webkit = await page.evaluate(() => {
    const entries: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        const styleRule = rule as { selectorText?: string; style?: CSSStyleDeclaration };
        if (
          typeof styleRule.selectorText === 'string' &&
          styleRule.style &&
          styleRule.selectorText.includes('::-webkit-scrollbar')
        ) {
          entries.push(
            `${styleRule.selectorText.trim()} => ${styleRule.style.getPropertyValue('display')}`,
          );
        }
        const nested = (rule as { cssRules?: CSSRuleList }).cssRules;
        if (nested) walk(nested);
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules);
      } catch {
        // Same-origin app CSS only.
      }
    }
    return entries;
  });
  expect(
    webkit.some((entry) => entry === '::-webkit-scrollbar => none'),
    `a ::-webkit-scrollbar { display: none } rule exists (saw: ${webkit.join(' ;; ') || 'none'})`,
  ).toBe(true);

  // The removed native geometry must not linger in the source either: no
  // Firefox @-moz-document color scope, no 8px ::-webkit-scrollbar width.
  const cssText = await page.evaluate(async () => {
    const hrefs = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(
      (link) => (link as HTMLLinkElement).href,
    );
    const texts = await Promise.all(
      hrefs.map(async (href) => {
        try {
          return await (await fetch(href)).text();
        } catch {
          return '';
        }
      }),
    );
    return texts.join('\n');
  });
  expect(cssText, 'no @-moz-document scope remains').not.toContain('@-moz-document');
  expect(cssText, 'no native ::-webkit-scrollbar width rule remains').not.toMatch(
    /::-webkit-scrollbar[^{]*\{\s*width/,
  );

  // The overlay carries the reference colors: a #333537 thumb on a
  // transparent track, decorative (aria-hidden) because the native bar —
  // and its accessible scroll affordance — is gone; keyboard scrolling
  // still works on the document itself.
  const overlay = page.locator('.overlay-scrollbar');
  await expect(overlay).toHaveCount(1);
  await expect(overlay).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.overlay-scrollbar-thumb'), 'the overlay thumb exists').toHaveCount(1);
  await expect(
    page.locator('.overlay-scrollbar-thumb'),
    'the thumb is the reference #333537',
  ).toHaveCSS('background-color', 'rgb(51, 53, 55)');
  const trackBackground = await overlay.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(
    ['rgba(0, 0, 0, 0)', 'transparent'],
    'the track is transparent so the page shows through',
  ).toContain(trackBackground);
});
