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

const GLASS_SURFACES = ['.site-header', '.project-card', '.site-footer'];

/**
 * Refinement F, Task 1b (owner: full glassmorphism). The tint is lower so the
 * blue–violet glow behind the glass shows through. The header keeps a denser
 * tint because bright screenshots scroll underneath it: at 0.66 the worst
 * case (pure white behind) still gives the near-white nav text >= 5:1.
 */
const TINT_WINDOW: Record<string, [number, number]> = {
  '.site-header': [0.5, 0.75],
  '.project-card': [0.35, 0.6],
  '.site-footer': [0.35, 0.6],
  '.glass': [0.35, 0.6],
};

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
    const [min, max] = TINT_WINDOW[selector]!;
    expect(alpha, `${selector} tint lets the glow through`).toBeLessThanOrEqual(max);
    expect(alpha, `${selector} tint keeps text readable`).toBeGreaterThanOrEqual(min);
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

/**
 * Refinement F, Task 1 — the reusable `.glass` panel for the new surfaces
 * (case-study frame, contact panel, chips). It must frost through a
 * `::before` carrier (never on the element itself, so a reveal animation on
 * the same element cannot starve the cadence sampler), stay translucent
 * enough to read, and fall back to the opaque card under
 * `prefers-reduced-transparency`.
 */
test('F1: .glass frosts through a ::before carrier and has a reduced-transparency fallback', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const element = document.createElement('div');
    element.className = 'glass';
    document.body.appendChild(element);
    const own = getComputedStyle(element);
    const carrier = getComputedStyle(element, '::before');
    const collected = {
      alpha: own.backgroundColor,
      ownFilter: own.backdropFilter || 'none',
      carrierFilter: carrier.backdropFilter || 'none',
      boxShadow: own.boxShadow,
      radius: own.borderRadius,
      position: own.position,
      reducedTransparencyRule: false,
    };
    const visit = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSMediaRule) {
          if (rule.conditionText.includes('prefers-reduced-transparency')) {
            collected.reducedTransparencyRule = true;
          }
          visit(rule.cssRules);
        } else if ('cssRules' in rule) {
          visit((rule as CSSGroupingRule).cssRules);
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) visit(sheet.cssRules);
    element.remove();
    return collected;
  });
  const alpha = alphaOf(result.alpha);
  expect(alpha, '.glass tint lets the glow through').toBeLessThanOrEqual(TINT_WINDOW['.glass']![1]);
  expect(alpha, '.glass tint keeps text readable').toBeGreaterThanOrEqual(
    TINT_WINDOW['.glass']![0],
  );
  expect(result.ownFilter, '.glass never frosts on its own element').toBe('none');
  expect(result.carrierFilter, '.glass frosts through the ::before carrier').toContain('blur(');
  expect(result.carrierFilter, '.glass drops saturate for the cadence gate').not.toContain(
    'saturate(',
  );
  expect(result.boxShadow, '.glass has the inset hairline highlight').toContain('inset');
  expect(result.radius, '.glass uses the card radius').toBe('12px');
  expect(result.position, '.glass anchors its carrier').toBe('relative');
  expect(result.reducedTransparencyRule, 'a prefers-reduced-transparency rule exists').toBe(true);
});

test('F3-fix: no blue accent remains; the current nav link sits on a soft grey pill', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: MOTION_SWITCH })).toBeVisible();
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim(),
    ),
    'the accent token is gone',
  ).toBe('');
  await page.evaluate(() => document.getElementById('projects')!.scrollIntoView());
  const current = page
    .getByRole('navigation', { name: 'Primary' })
    .locator('a[aria-current="location"]');
  await expect(current).toHaveCSS('background-color', 'rgba(244, 244, 244, 0.12)');
  await expect(current).toHaveCSS('color', 'rgb(244, 244, 244)');
  const other = page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Contact' });
  await expect(other).toHaveCSS('background-color', 'rgba(244, 244, 244, 0)');
});

/**
 * Refinement F, Tasks 1c/1d — glass rework after the 1b owner gate (2026-12-14).
 *
 * The page background is the ORIGINAL grey atmosphere again (the blue–violet
 * glow is gone), there is no cursor-following glare (the owner found the
 * white hover glow distracting; the older card halo stays), and the project
 * cards carry the reference shimmer from `sample shimmer effect.png`: a
 * crisp light border, sparkle glints travelling the edge, and a diagonal
 * comet streak that sweeps in now and then. Glints and comet are warm white
 * with an orange tint; the card interior stays neutral.
 */
const MOTION_SWITCH = 'Animation toggle';

test('F1c: the background is the original grey atmosphere — no coloured glow layer', async ({
  page,
}) => {
  await page.goto('/');
  const layers = await page.evaluate(() => ({
    bodyBefore: getComputedStyle(document.body, '::before').content,
    starfield: getComputedStyle(document.querySelector('.page-starfield')!).backgroundImage,
  }));
  expect(layers.bodyBefore, 'body has no glow pseudo-element').toBe('none');
  expect(layers.starfield, 'the original grey radial remains').toContain('radial-gradient(');
  expect(layers.starfield, 'the original grey radial remains').toMatch(/rgba?\(184, 192, 202/);
});

test('F1c: every glass surface keeps a fixed diagonal sheen and no glare layer', async ({
  page,
}) => {
  await page.goto('/');
  const layers = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.className = 'glass';
    document.body.appendChild(probe);
    const read = (element: Element) => {
      const after = getComputedStyle(element, '::after');
      return { image: after.backgroundImage, position: after.position, content: after.content };
    };
    const result: Record<string, ReturnType<typeof read>> = {};
    for (const selector of ['.site-header', '.project-card', '.site-footer']) {
      result[selector] = read(document.querySelector(selector)!);
    }
    result['.glass'] = read(probe);
    probe.remove();
    return result;
  });
  for (const [selector, layer] of Object.entries(layers)) {
    expect(layer.content, `${selector}::after exists`).not.toBe('none');
    expect(layer.position, `${selector}::after is anchored`).toBe('absolute');
    expect(layer.image, `${selector} fixed diagonal sheen`).toContain('linear-gradient(');
    expect(layer.image, `${selector} has no cursor glare layer`).not.toContain('radial-gradient(');
  }
});

test('F1c: moving the pointer over glass never produces a glare', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: MOTION_SWITCH })).toBeVisible();
  const card = page.locator('.project-card').first();
  await card.scrollIntoViewIfNeeded();
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
  await page.waitForTimeout(250);
  expect(await page.locator('[data-glare]').count(), 'no glare state over a card').toBe(0);
  await page.mouse.move(400, 20);
  await page.waitForTimeout(250);
  expect(await page.locator('[data-glare]').count(), 'no glare state over the header').toBe(0);
  const footer = page.locator('.site-footer');
  await footer.scrollIntoViewIfNeeded();
  const footerBox = (await footer.boundingBox())!;
  await page.mouse.move(footerBox.x + 300, footerBox.y + 40);
  await page.waitForTimeout(250);
  expect(await page.locator('[data-glare]').count(), 'no glare state over the footer').toBe(0);
  expect(await page.locator('[data-glass-glare]').count(), 'no glare hooks remain').toBe(0);
});

test('F1d: the card border is dim, with a 1px gradient ring over it', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.project-card').first();
  const base = await card.evaluate((element) => getComputedStyle(element).borderTopColor);
  expect(alphaOf(base), 'base border stays dim').toBeLessThanOrEqual(0.2);
  const ring = await card.locator('.glass-edge').evaluate((edge) => {
    const before = getComputedStyle(edge, '::before');
    return {
      image: before.backgroundImage,
      padding: before.paddingTop,
      composite: before.maskComposite || before.webkitMaskComposite,
      opacity: Number(before.opacity),
    };
  });
  expect(ring.image, 'conic gradient ring').toContain('conic-gradient(');
  expect(ring.image, 'silver tints present').toMatch(/rgba\(220, 224, 232/);
  expect(ring.image, 'one warm hint present').toMatch(/rgba\(255, 205, 160/);
  expect(ring.image, 'no blue').not.toMatch(/rgba\((120, 220|110, 140), 255/);
  expect(ring.padding, 'ring is 1px thick').toBe('1px');
  expect(ring.composite, 'ring is cut out with a mask').toMatch(/exclude|xor/);
  expect(ring.opacity, 'ring is dim at rest').toBeLessThan(0.7);
});

const EDGE_PARTS = '.glass-glint, .glass-sweep';

test('F1d: each card has an aria-hidden edge layer: ring glow, three highlights, one sweep', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: MOTION_SWITCH })).toBeVisible();
  const count = await page.locator('.project-card').count();
  expect(count).toBeGreaterThan(0);
  await expect(page.locator('.project-card > .glass-edge[aria-hidden="true"]')).toHaveCount(count);
  await expect(page.locator('.project-card .glass-glint')).toHaveCount(count * 3);
  await expect(page.locator('.project-card .glass-sweep')).toHaveCount(count);
  const edge = page.locator('.project-card .glass-edge').first();
  const glow = await edge.evaluate((element) => getComputedStyle(element).boxShadow);
  expect(glow, 'restrained silver outer glow').toMatch(/rgba\(244, 244, 244, 0\.08\)/);
  expect(glow).toMatch(/rgba\(255, 205, 160/);
  expect(glow, 'no blue in the glow').not.toMatch(/255, 0\.\d+\)/);
  const sweepAlpha = await page
    .locator('.project-card .glass-sweep')
    .first()
    .evaluate((element) => getComputedStyle(element).backgroundImage);
  const alphas = [...sweepAlpha.matchAll(/rgba\([^)]*,\s*([0-9.]+)\)/g)].map((m) => Number(m[1]));
  expect(Math.max(...alphas), 'sweep stays very faint').toBeLessThanOrEqual(0.12);
});

test('F1d: highlights travel the border and the sweep crosses the card, all running', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: MOTION_SWITCH })).toBeVisible();
  const state = await page
    .locator('.project-card')
    .first()
    .evaluate((card, parts) => {
      return card
        .querySelector('.glass-edge')!
        .getAnimations({ subtree: true })
        .filter((animation) => (animation.effect as KeyframeEffect).target?.matches(parts))
        .map((animation) => ({
          name: (animation as CSSAnimation).animationName,
          state: animation.playState,
        }));
    }, EDGE_PARTS);
  expect(state).toHaveLength(4);
  expect(state.filter((a) => a.name === 'glass-edge-travel')).toHaveLength(3);
  expect(state.filter((a) => a.name === 'glass-sweep')).toHaveLength(1);
  for (const animation of state) expect(animation.state).toBe('running');
});

test('F1d: hover brightens the ring and glow smoothly without changing the card size', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: MOTION_SWITCH })).toBeVisible();
  const card = page.locator('.project-card').first();
  await card.scrollIntoViewIfNeeded();
  const read = () =>
    card.evaluate((element) => {
      const edge = element.querySelector('.glass-edge')!;
      return {
        ring: Number(getComputedStyle(edge, '::before').opacity),
        glow: getComputedStyle(edge).boxShadow,
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
        transition: getComputedStyle(edge).transitionProperty,
      };
    });
  const rest = await read();
  await card.hover();
  await expect.poll(async () => (await read()).ring).toBeGreaterThan(rest.ring + 0.2);
  const hovered = await read();
  expect(hovered.ring, 'brighter, but not blown out').toBeLessThanOrEqual(1);
  expect(hovered.glow, 'glow changes on hover').not.toBe(rest.glow);
  expect(hovered.width).toBeCloseTo(rest.width, 1);
  expect(hovered.height).toBeCloseTo(rest.height, 1);
  expect(hovered.transition).toContain('box-shadow');
  await page.mouse.move(2, 400);
  await expect.poll(async () => (await read()).ring).toBeCloseTo(rest.ring, 1);
});

test('F1d: toggle Off stops the moving light but keeps the static ring and glow', async ({
  page,
}) => {
  await page.goto('/');
  const toggle = page.getByRole('switch', { name: MOTION_SWITCH });
  await expect(toggle).toBeVisible();
  const edge = page.locator('.project-card .glass-edge').first();
  await expect
    .poll(() => edge.evaluate((element) => element.getAnimations({ subtree: true }).length))
    .toBe(4);
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-motion-policy', 'paused');
  expect(await edge.evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await edge.evaluate((element) => getComputedStyle(element).display)).toBe('block');
  expect(await edge.evaluate((element) => getComputedStyle(element).boxShadow)).not.toBe('none');
  expect(
    await edge.evaluate((element) => getComputedStyle(element, '::before').backgroundImage),
  ).toContain('conic-gradient(');
});

test('F1d: reduced motion keeps the static ring and glow, with no moving light', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const edge = page.locator('.project-card .glass-edge').first();
  expect(await edge.evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await edge.evaluate((element) => getComputedStyle(element).boxShadow)).not.toBe('none');
});

test.describe('F1c: the mobile menu is a glass sheet', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('open menu has a tint, a 12px radius and a sheen', async ({ page }) => {
    await page.goto('/');
    const menuButton = page.getByRole('button', { name: 'Navigation menu' });
    await expect(menuButton).toBeVisible();
    await menuButton.click();
    await expect(page.getByRole('link', { name: 'Projects', exact: true })).toBeVisible();
    const sheet = await page.locator('.nav-list').evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        background: style.backgroundColor,
        radius: style.borderTopLeftRadius,
        shadow: style.boxShadow,
        sheen: getComputedStyle(element, '::after').backgroundImage,
      };
    });
    expect(alphaOf(sheet.background), 'sheet has a visible tint').toBeGreaterThan(0);
    expect(sheet.radius, 'sheet uses the card radius').toBe('12px');
    expect(sheet.shadow, 'sheet has the inset highlight').toContain('inset');
    expect(sheet.sheen, 'sheet carries the diagonal sheen').toContain('linear-gradient(');
  });
});
