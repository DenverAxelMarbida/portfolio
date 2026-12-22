import { expect, test, type Page } from '@playwright/test';

const email = 'denver0504.marbida@gmail.com';
const github = 'https://github.com/DenverAxelMarbida';

async function expectNoHorizontalOverflow(page: Page, width: number) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(width);
}

test('skip link reaches the main landmark with visible keyboard focus', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await expect(skip).toHaveCSS('outline-style', 'solid');
  await expect(skip).toHaveCSS('outline-width', '2px');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/\/#main$/);
});

test('header and footer expose real destinations and verified contacts', async ({ page }) => {
  await page.goto('/');
  const primary = page.getByRole('navigation', { name: 'Primary' });
  await expect(primary.getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'href',
    '/#projects',
  );
  await expect(primary.getByRole('link', { name: 'Approach' })).toHaveAttribute(
    'href',
    '/#approach',
  );
  await expect(primary.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/#contact');
  await expect(primary.getByRole('link', { name: 'Denver.dev home' })).toHaveAttribute('href', '/');

  const contact = page.locator('#contact');
  await expect(
    contact.getByRole('heading', { name: "Let's build something meaningful." }),
  ).toBeVisible();
  await expect(contact.getByRole('link', { name: email })).toHaveAttribute(
    'href',
    `mailto:${email}`,
  );
  await expect(contact.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', github);
  await expect(contact.getByRole('link', { name: email }).locator('svg')).toHaveCount(1);
  await expect(contact.getByRole('link', { name: 'GitHub' }).locator('svg')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'View GitHub' }).locator('svg')).toHaveCount(1);

  // Footer identity bar (Task 14): name, role, copyright, a new-tab GitHub
  // link, and the motion switch preserved. `#contact` is the section above.
  const footer = page.locator('.site-footer');
  await expect(footer.getByText('Denver Axel Marbida', { exact: true })).toBeVisible();
  await expect(
    footer.getByText('Agentic Full-Stack Software Developer', { exact: true }),
  ).toBeVisible();
  await expect(footer.getByText('© 2026 Denver.dev', { exact: true })).toBeVisible();
  const footerGithub = footer.getByRole('link', { name: 'GitHub' });
  await expect(footerGithub).toHaveAttribute('href', github);
  await expect(footerGithub).toHaveAttribute('target', '_blank');
  await expect(footerGithub).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(footerGithub.locator('svg')).toHaveCount(1);
  await expect(footer.getByRole('switch', { name: 'Animation toggle' })).toHaveCount(1);
  // F2: the hero now has a "Get in touch" action; the footer still must not.
  await expect(footer.getByText('Get in touch')).toHaveCount(0);
});

test('keyboard navigation follows the visual order with visible focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Denver.dev home' })).toBeFocused();
  await page.keyboard.press('Tab');
  const projects = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', {
    name: 'Projects',
  });
  await expect(projects).toBeFocused();
  await expect(projects).toHaveCSS('outline-style', 'solid');
  await expect(projects).toHaveCSS('outline-width', '2px');
});

test('mobile menu is a hydrated disclosure with Escape and selection closure', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Navigation menu' });
  const list = page.locator('#primary-navigation');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toHaveAttribute('aria-controls', 'primary-navigation');
  await expect(list).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(list).toBeVisible();
  await expect(list.getByRole('link', { name: 'Projects' })).toHaveCSS('min-height', '44px');

  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(list).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await list.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(list).toBeHidden();
  await expect(page.locator('#projects')).toBeFocused();
});

test('closed enhanced mobile navigation leaves no links in the tab order', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const list = page.locator('#primary-navigation');
  await expect(list).toBeHidden();
  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() => Boolean(document.activeElement?.closest('#primary-navigation'))),
    ).toBe(false);
  }
});

test('mobile navigation remains native and readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 812 },
  });
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/');
    await expect(page.getByRole('button', { name: 'Navigation menu' })).toHaveCount(0);
    const primary = page.getByRole('navigation', { name: 'Primary' });
    await expect(primary.getByRole('link', { name: 'Projects' })).toBeVisible();
    await expect(primary.getByRole('link', { name: 'Approach' })).toBeVisible();
    await expect(primary.getByRole('link', { name: 'Contact' })).toBeVisible();
    await primary.getByRole('link', { name: 'Projects' }).click();
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.getByRole('heading', { name: 'Projects I built' })).toBeVisible();
    await expect(page.locator('#contact').getByRole('link', { name: email })).toBeVisible();
    await expect(page.locator('#contact').getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      github,
    );
  } finally {
    await context.close();
  }
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`layout at ${width}px has no overflow and a usable navigation`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expectNoHorizontalOverflow(page, width);
    const toggle = page.getByRole('button', { name: 'Navigation menu' });
    if (width < 768) {
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveCSS('min-height', '44px');
      await expect(page.locator('#primary-navigation')).toBeHidden();
    } else {
      await expect(toggle).toHaveCount(0);
      await expect(
        page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' }),
      ).toBeVisible();
    }
    await expect(page.locator('#contact')).toBeVisible();
    for (const id of ['projects', 'approach', 'contact']) {
      expect(await page.locator(`#${id}`).count()).toBe(1);
    }
  });
}

for (const width of [640, 320]) {
  test(`reflow equivalent at ${width}px has no content overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 512 });
    await page.goto('/');
    await expectNoHorizontalOverflow(page, width);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#contact')).toBeVisible();
  });
}

test('header navigation works from a project detail page', async ({ page }) => {
  await page.goto('/projects/saklolo161/');
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Projects' })
    .click();
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(page.getByRole('heading', { name: 'Projects I built' })).toBeVisible();
});

test('not-found page keeps the shared navigation and a real home destination', async ({ page }) => {
  await page.goto('/missing/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Building Problem-Solving Software with AI.',
  );
});

test('the header stays pinned and anchor targets land below it', async ({ page }) => {
  await page.goto('/');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
  const header = page.locator('.site-header');
  await expect.poll(() => header.evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Projects' })
    .click();
  await expect(page).toHaveURL(/#projects$/);
  const lands = await page.evaluate(() => ({
    sectionTop: document.getElementById('projects')!.getBoundingClientRect().top,
    barBottom: document.querySelector('.site-header')!.getBoundingClientRect().bottom,
  }));
  expect(lands.sectionTop).toBeGreaterThanOrEqual(lands.barBottom);
  expect(lands.sectionTop).toBeLessThanOrEqual(lands.barBottom + 64);
});

for (const width of [1920, 1440, 1280, 1024, 768, 375]) {
  test(`nav bar layout stays responsive at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const { clientWidth, innerWidth } = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      innerWidth: window.innerWidth,
    }));

    // 1. Full-width bar, no right-edge clipping — the native scrollbar
    //    gutter is gone (clientWidth equals the literal window width) and
    //    the bar paints to that edge.
    expect(Math.abs(clientWidth - innerWidth), 'no native scrollbar gutter').toBeLessThanOrEqual(
      0.5,
    );
    const bar = await page.locator('.site-header').boundingBox();
    expect(bar, '.site-header box').not.toBeNull();
    expect(Math.abs(bar!.x)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(bar!.x + bar!.width - innerWidth)).toBeLessThanOrEqual(0.5);

    // 2. Desktop: every nav item visible and fully inside the viewport.
    if (width >= 768) {
      const primary = page.getByRole('navigation', { name: 'Primary' });
      for (const name of ['Projects', 'Approach', 'Contact']) {
        const link = primary.getByRole('link', { name });
        await expect(link).toBeVisible();
        const box = await link.boundingBox();
        expect(box, `${name} box`).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(clientWidth + 0.5);
      }
    }

    // 3. No horizontal overflow.
    const widths = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(Math.abs(widths.scrollWidth - widths.clientWidth)).toBeLessThanOrEqual(0.5);

    // 4. Original layout guard (desktop ≥1280): the 1200px inner row,
    //    centered — pins the owner-approved layout.
    if (width >= 1280) {
      const inner = await page.locator('.site-header-inner').boundingBox();
      expect(inner, '.site-header-inner box').not.toBeNull();
      expect(Math.abs(inner!.width - 1200)).toBeLessThanOrEqual(1);
      const leftGap = inner!.x;
      const rightGap = clientWidth - (inner!.x + inner!.width);
      expect(Math.abs(leftGap - rightGap)).toBeLessThanOrEqual(1);
    }

    // 5. Mobile (375) menu states: closed → open → closed.
    if (width === 375) {
      const toggle = page.getByRole('button', { name: 'Navigation menu' });
      const list = page.locator('#primary-navigation');
      const names = ['Projects', 'Approach', 'Contact'];

      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute('aria-controls', 'primary-navigation');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(list).toBeHidden();
      for (const name of names) {
        await expect(list.getByRole('link', { name })).not.toBeVisible();
      }

      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      for (const name of names) {
        const link = list.getByRole('link', { name });
        await expect(link).toBeVisible();
        const box = await link.boundingBox();
        expect(box, `${name} open box`).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(clientWidth + 0.5);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.y + box!.height).toBeLessThanOrEqual(800);
      }

      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(list).toBeHidden();
    }
  });
}

/* Revision round 2 — owner Option 2: the native scrollbar (and its 8px
   layout gutter that visually clipped the full-bleed glass nav bar) is
   hidden; a fixed, aria-hidden overlay pill carries the reference look
   instead. These tests pin the new mechanism: the literal window edge,
   the show-on-scroll / idle-fade lifecycle, the unscrollable collapse,
   and the coarse-pointer media rule. */

const OVERLAY = '.overlay-scrollbar';
const OVERLAY_THUMB = '.overlay-scrollbar-thumb';

function overlayOpacity(page: Page) {
  return page.evaluate((selector) => {
    const el = document.querySelector(selector);
    return el ? getComputedStyle(el).opacity : null;
  }, OVERLAY);
}

test('the native scrollbar gutter is gone and the nav bar reaches the literal window edge', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const geometry = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
  }));
  // The native 8px bar used to reserve layout space here (clientWidth 1272
  // at a 1280 viewport), which read as a clip on the full-bleed nav bar.
  expect(Math.abs(geometry.clientWidth - geometry.innerWidth), 'no gutter').toBeLessThanOrEqual(
    0.5,
  );
  const bar = await page.locator('.site-header').boundingBox();
  expect(bar, '.site-header box').not.toBeNull();
  expect(
    Math.abs(bar!.x + bar!.width - geometry.innerWidth),
    'bar reaches innerWidth',
  ).toBeLessThanOrEqual(0.5);
});

test('the overlay scrollbar appears on scroll with sane geometry and fades after idle', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const overlay = page.locator(OVERLAY);
  const thumb = page.locator(OVERLAY_THUMB);

  // Hidden at rest: present, decorative, opacity 0.
  await expect(overlay).toHaveCount(1);
  await expect(overlay).toHaveAttribute('aria-hidden', 'true');
  await expect(thumb).toHaveCount(1);
  await expect.poll(() => overlayOpacity(page), { timeout: 2000 }).toBe('0');

  // Scrolling brings it up.
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  await expect.poll(() => overlayOpacity(page), { timeout: 2000 }).toBe('1');

  // Geometry: thumb inside the track, height proportional to the
  // viewport/document ratio, position proportional to the scroll offset.
  const geo = await page.evaluate(
    (selectors: [string, string]) => {
      const [trackSelector, thumbSelector] = selectors;
      const track = document.querySelector(trackSelector)!.getBoundingClientRect();
      const thumbBox = document.querySelector(thumbSelector)!.getBoundingClientRect();
      const innerHeight = window.innerHeight;
      const scrollHeight = document.documentElement.scrollHeight;
      const maxScroll = scrollHeight - innerHeight;
      const expectedHeight = (innerHeight / scrollHeight) * innerHeight;
      const expectedTop = (window.scrollY / maxScroll) * (innerHeight - thumbBox.height);
      return { track, thumb: thumbBox, innerHeight, expectedHeight, expectedTop };
    },
    [OVERLAY, OVERLAY_THUMB] as [string, string],
  );
  expect(geo.thumb.height, 'thumb has height').toBeGreaterThan(0);
  expect(geo.thumb.height, 'thumb fits the viewport').toBeLessThanOrEqual(geo.innerHeight);
  expect(geo.thumb.top).toBeGreaterThanOrEqual(geo.track.top - 0.5);
  expect(geo.thumb.bottom).toBeLessThanOrEqual(geo.track.bottom + 0.5);
  expect(geo.thumb.left).toBeGreaterThanOrEqual(geo.track.left - 0.5);
  expect(geo.thumb.right).toBeLessThanOrEqual(geo.track.right + 0.5);
  // Proportional height (8px slack for the minimum-thumb clamp) …
  expect(Math.abs(geo.thumb.height - geo.expectedHeight)).toBeLessThanOrEqual(8);
  // … and proportional position.
  expect(Math.abs(geo.thumb.top - geo.track.top - geo.expectedTop)).toBeLessThanOrEqual(8);

  // No further scrolling → idle fade (~800ms + transition) within 2.5s.
  await expect.poll(() => overlayOpacity(page), { timeout: 2500 }).toBe('0');
});

test('the overlay scrollbar collapses when the page is unscrollable and returns after restore', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');

  // Prove the page scrolls and the overlay answers to it first.
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }));
  await expect.poll(() => overlayOpacity(page), { timeout: 2000 }).toBe('1');

  try {
    await page.evaluate(() => {
      // html must leave `visible`, otherwise body's overflow propagates to
      // the viewport and body itself never clips — its content would keep
      // inflating documentElement.scrollHeight (observed: 3373px).
      document.documentElement.style.setProperty('overflow', 'hidden');
      document.body.style.setProperty('height', '100vh');
      document.body.style.setProperty('overflow', 'hidden');
      window.dispatchEvent(new Event('resize'));
    });
    const unscrollable = await page.evaluate(
      () => document.documentElement.scrollHeight <= window.innerHeight + 0.5,
    );
    expect(unscrollable, 'the page collapsed to the viewport height').toBe(true);
    await expect.poll(() => overlayOpacity(page), { timeout: 2000 }).toBe('0');
  } finally {
    await page.evaluate(() => {
      document.documentElement.style.removeProperty('overflow');
      document.body.style.removeProperty('height');
      document.body.style.removeProperty('overflow');
      window.dispatchEvent(new Event('resize'));
    });
  }

  // Restored: a real scroll shows it again (two steps guarantee a scroll
  // event even if the collapse clamped the offset to zero).
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.scrollTo({ top: 600, behavior: 'instant' });
  });
  await expect.poll(() => overlayOpacity(page), { timeout: 2000 }).toBe('1');
});

test('the overlay scrollbar is hidden for coarse pointers by a media rule', async ({ page }) => {
  await page.goto('/');
  // Playwright cannot emulate `pointer: coarse`, so assert at CSSOM level
  // that a display:none rule for the overlay lives under a coarse-pointer
  // media condition (walks media rules the way the D2 test walks styles).
  const coarseRules = await page.evaluate(() => {
    const hits: string[] = [];
    const walk = (rules: CSSRuleList, media: string) => {
      for (const rule of Array.from(rules)) {
        const candidate = rule as {
          selectorText?: string;
          style?: CSSStyleDeclaration;
          media?: { mediaText: string };
          cssRules?: CSSRuleList;
        };
        const condition = candidate.media?.mediaText ?? media;
        if (
          typeof candidate.selectorText === 'string' &&
          candidate.style &&
          candidate.selectorText.includes('.overlay-scrollbar') &&
          candidate.style.getPropertyValue('display') === 'none'
        ) {
          hits.push(`${condition} | ${candidate.selectorText}`);
        }
        if (candidate.cssRules) walk(candidate.cssRules, condition);
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules, '');
      } catch {
        // Same-origin app CSS only.
      }
    }
    return hits;
  });
  expect(
    coarseRules.some((hit) => hit.includes('pointer') && hit.includes('coarse')),
    `a pointer:coarse rule hides the overlay (saw: ${coarseRules.join(' ;; ') || 'none'})`,
  ).toBe(true);
});

test('nav links grow a center-out underline and fade to white without a background pill', async ({
  page,
}) => {
  await page.goto('/');
  const link = page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Projects' });
  // Rest: no text-decoration underline, half-bars at zero width, background recorded.
  expect(await link.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
  expect(await link.evaluate((el) => getComputedStyle(el, '::before').width)).toBe('0px');
  expect(await link.evaluate((el) => getComputedStyle(el, '::after').width)).toBe('0px');
  const restBg = await link.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(restBg, 'the resting background is not the surface pill').not.toBe('rgb(21, 23, 27)');
  const restBox = await link.boundingBox();
  expect(restBox, 'link box measurable at rest').not.toBeNull();
  await link.hover();
  // Background must NOT change (owner: remove the changing button background).
  await expect.poll(() => link.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(restBg);
  expect(await link.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
    'rgb(21, 23, 27)',
  );
  // White text transition stays.
  await expect
    .poll(() => link.evaluate((el) => getComputedStyle(el).color))
    .toBe('rgb(255, 255, 255)');
  // Center-out underline: both half-bars grow, anchored at the center.
  await expect
    .poll(() =>
      link.evaluate(
        (el) =>
          Math.abs(
            Number.parseFloat(getComputedStyle(el, '::before').width) -
              (0.25 * (el.getBoundingClientRect().width - 24) + 12),
          ) < 1,
      ),
    )
    .toBe(true);
  const bars = await link.evaluate((el) => ({
    beforeWidth: Number.parseFloat(getComputedStyle(el, '::before').width),
    afterWidth: Number.parseFloat(getComputedStyle(el, '::after').width),
    beforeRight: getComputedStyle(el, '::before').right,
    afterLeft: getComputedStyle(el, '::after').left,
    linkWidth: el.getBoundingClientRect().width,
    beforeTransition: getComputedStyle(el, '::before').transitionProperty,
    linkTransition: getComputedStyle(el).transitionProperty,
    beforeHeight: getComputedStyle(el, '::before').height,
    afterHeight: getComputedStyle(el, '::after').height,
    beforeBg: getComputedStyle(el, '::before').backgroundColor,
    afterBg: getComputedStyle(el, '::after').backgroundColor,
  }));
  expect(bars.afterWidth, 'both halves grow').toBeGreaterThan(0);
  expect(bars.beforeRight, 'left half anchored right-of-center').toBe('50%');
  expect(bars.afterLeft, 'right half anchored left-of-center').toBe('50%');
  // F5f: each half is 25% of the content width + 12px (shorter than the link), never longer.
  const half = 0.25 * (bars.linkWidth - 24) + 12;
  expect(Math.abs(bars.beforeWidth - half)).toBeLessThanOrEqual(1);
  expect(Math.abs(bars.afterWidth - half)).toBeLessThanOrEqual(1);
  expect(bars.beforeWidth + bars.afterWidth, 'the rule is shorter than the link').toBeLessThan(
    bars.linkWidth,
  );
  expect(bars.beforeTransition, 'the bar animates').toContain('width');
  expect(bars.linkTransition, 'the text color animates').toContain('color');
  // F5e: the current-section pill fades, so the link now tweens its background too.
  expect(bars.linkTransition, 'the pill fades').toContain('background-color');
  // Bar appearance: thin, white, painted by both halves.
  expect(bars.beforeHeight, 'the left half is a 2px rule').toBe('2px');
  expect(bars.afterHeight, 'the right half is a 2px rule').toBe('2px');
  expect(bars.beforeBg, 'the left half is white').toBe('rgb(255, 255, 255)');
  expect(bars.afterBg, 'the right half is white').toBe('rgb(255, 255, 255)');
  // The label/link must not move while the bars grow: wait for the
  // transition to settle, then compare the border box to its rest state.
  await expect
    .poll(() =>
      link.evaluate((el) =>
        Math.abs(
          Number.parseFloat(getComputedStyle(el, '::before').width) -
            (0.25 * (el.getBoundingClientRect().width - 24) + 12),
        ),
      ),
    )
    .toBeLessThanOrEqual(1);
  const hoverBox = await link.boundingBox();
  expect(hoverBox, 'link box measurable on hover').not.toBeNull();
  expect(
    Math.abs(hoverBox!.width - restBox!.width),
    `link width must not shift (rest=${restBox!.width}, hover=${hoverBox!.width})`,
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs(hoverBox!.x - restBox!.x),
    `link x must not shift (rest=${restBox!.x}, hover=${hoverBox!.x})`,
  ).toBeLessThanOrEqual(1);
  // Never a real text-decoration underline.
  expect(await link.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
});

test('reduced motion shows the nav underline instantly', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/');
    const link = page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Projects' });
    await link.hover();
    const state = await link.evaluate((el) => ({
      barWidth: Number.parseFloat(getComputedStyle(el, '::before').width),
      barTransition: Number.parseFloat(getComputedStyle(el, '::before').transitionDuration),
      color: getComputedStyle(el).color,
    }));
    expect(state.barWidth, 'the bar is already full width').toBeGreaterThan(0);
    expect(state.barTransition, 'no bar animation').toBe(0);
    expect(state.color, 'text is already white').toBe('rgb(255, 255, 255)');
  } finally {
    await context.close();
  }
});

test('the nav underline is a shorter centered rule on hover', async ({ page }) => {
  await page.goto('/');
  const link = page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Projects' });

  const whitePixelsInBottomStrip = async () => {
    const shot = await link.screenshot();
    const b64 = shot.toString('base64');
    return page.evaluate(async (b64) => {
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const bmp = await createImageBitmap(new Blob([arr], { type: 'image/png' }));
      const canvas = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const { data, width, height } = ctx.getImageData(0, 0, bmp.width, bmp.height);
      const dpr = window.devicePixelRatio;
      const stripTop = Math.max(0, Math.floor(height - 12 * dpr));
      let minX = Infinity;
      let maxX = -Infinity;
      let count = 0;
      for (let y = stripTop; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 0;
          if (a > 200 && r >= 245 && g >= 245 && b >= 245) {
            count++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
      }
      return { width, height, dpr, count, minX, maxX };
    }, b64);
  };

  // Rest: no painted bars.
  const rest = await whitePixelsInBottomStrip();
  expect(rest.count, 'no bar pixels at rest').toBe(0);

  await link.hover();
  await expect
    .poll(() => link.evaluate((el) => getComputedStyle(el, '::before').width))
    .not.toBe('0px');
  await page.waitForTimeout(400); // let the 200ms transition finish

  const hover = await whitePixelsInBottomStrip();
  const linkW = hover.width / hover.dpr;
  const barLeft = hover.minX / hover.dpr;
  const barRight = (hover.maxX + 1) / hover.dpr;
  const barCenter = (barLeft + barRight) / 2;
  expect(hover.count, 'bars paint on hover').toBeGreaterThan(0);
  // F5f: the rule is shorter than the link: inset 25% of the content width per side.
  const inset = 0.25 * (linkW - 24);
  expect(
    Math.abs(barLeft - inset),
    `bar starts ${inset}px in (linkW=${linkW})`,
  ).toBeLessThanOrEqual(2);
  expect(
    Math.abs(barRight - (linkW - inset)),
    'bar ends the same distance from the right',
  ).toBeLessThanOrEqual(2);
  expect(
    Math.abs(barCenter - linkW / 2),
    `bar is centered (center=${barCenter})`,
  ).toBeLessThanOrEqual(2);
});

test('the overlay scrollbar thumb can be dragged and the track clicked', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const overlay = page.locator(OVERLAY);
  const thumb = page.locator(OVERLAY_THUMB);

  // Rest state: the strip never intercepts clicks while faded out.
  await expect(overlay).toHaveAttribute('data-visible', 'false');
  expect(
    await overlay.evaluate((el) => getComputedStyle(el).pointerEvents),
    'rest-state overlay is click-through',
  ).toBe('none');

  const scrollY = () => page.evaluate(() => window.scrollY);

  // Show the bar with a real scroll.
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
  await expect(overlay).toHaveAttribute('data-visible', 'true');
  // Thumb geometry lands one frame after the attribute flips.
  await expect
    .poll(() => thumb.evaluate((el) => el.getBoundingClientRect().top))
    .toBeGreaterThan(0);
  const start = await scrollY();

  // Drag down.
  const box = (await thumb.boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, box.y + box.height / 2 + 200, { steps: 12 });
  // Held past the 800ms idle window: the bar must not fade mid-drag.
  await page.waitForTimeout(1100);
  await expect(overlay).toHaveAttribute('data-visible', 'true');
  await page.mouse.up();
  const afterDown = await scrollY();
  expect(afterDown, 'dragging down scrolls down').toBeGreaterThan(start);

  // Drag back to the top.
  const box2 = (await thumb.boundingBox())!;
  await page.mouse.move(x, box2.y + box2.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, 2, { steps: 12 });
  await page.mouse.up();
  const afterUp = await scrollY();
  expect(afterUp, 'dragging up scrolls up').toBeLessThan(afterDown);
  expect(afterUp, 'upward drag lands near the top').toBeLessThan(50);

  // Click the track well below the thumb: proportional jump.
  const track = (await overlay.boundingBox())!;
  await page.mouse.click(x, track.y + track.height * 0.9);
  const afterClick = await scrollY();
  expect(afterClick, 'track click jumps down the page').toBeGreaterThan(afterUp + 200);

  // After the interaction the normal idle fade resumes.
  await expect(overlay).toHaveAttribute('data-visible', 'false', { timeout: 2500 });
  // …and the faded strip is click-through again (Review Focus 3).
  await expect
    .poll(() => overlay.evaluate((el) => getComputedStyle(el).pointerEvents))
    .toBe('none');
  const hit = await page.evaluate(
    ([sel, y]: [string, number]) =>
      Boolean(document.elementFromPoint(window.innerWidth - 2, y)?.closest(sel)),
    [OVERLAY, track.y + 100] as [string, number],
  );
  expect(hit, 'faded strip does not intercept pointer hits').toBe(false);
});

// Refinement F, Task 2 — header scrollspy and hero layout.
test('F2: scrollspy marks the nav link of the section in view', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: 'Animation toggle' })).toBeVisible();
  const primary = page.getByRole('navigation', { name: 'Primary' });
  await expect(primary.locator('[aria-current]')).toHaveCount(0);
  for (const [section, label] of [
    ['projects', 'Projects'],
    ['approach', 'Approach'],
    ['contact', 'Contact'],
  ] as const) {
    await page.evaluate((id) => document.getElementById(id)!.scrollIntoView(), section);
    await expect(primary.getByRole('link', { name: label })).toHaveAttribute(
      'aria-current',
      'location',
    );
    await expect(primary.locator('[aria-current]')).toHaveCount(1);
  }
});

test('F2: hero actions are Explore, Get in touch, and an icon-only GitHub link', async ({
  page,
}) => {
  await page.goto('/');
  const actions = page.locator('.hero-actions');
  await expect(actions.getByRole('link', { name: 'Explore My Projects' })).toHaveAttribute(
    'href',
    '#projects',
  );
  await expect(actions.getByRole('link', { name: 'Get in touch' })).toHaveAttribute(
    'href',
    '#contact',
  );
  const gh = actions.getByRole('link', { name: 'View GitHub' });
  await expect(gh).toHaveAttribute('target', '_blank');
  await expect(gh).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(gh).toHaveText('');
  const contactGh = page.locator('#contact').getByRole('link', { name: 'GitHub' });
  await expect(contactGh).toHaveAttribute('target', '_blank');
  await expect(contactGh).toHaveAttribute('rel', 'noopener noreferrer');
});

test('F5e: the current-section pill fades in on landing and out on returning to the hero', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const link = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', {
    name: 'Projects',
  });
  const bg = () => link.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await bg()).toBe('rgba(244, 244, 244, 0)');
  await link.click();
  // Mid-fade the alpha sits strictly between rest and the settled 0.12.
  const seen = new Set<string>();
  for (let i = 0; i < 12; i += 1) {
    seen.add(await bg());
    await page.waitForTimeout(30);
  }
  await expect(link).toHaveCSS('background-color', 'rgba(244, 244, 244, 0.12)');
  expect(seen.size, 'the fill was observed in more than one state').toBeGreaterThan(1);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(link).toHaveCSS('background-color', 'rgba(244, 244, 244, 0)');
});

test('F5f: the toggle caption is the muted grey and the constellation edge is feathered', async ({
  page,
}) => {
  await page.goto('/');
  const colors = await page.evaluate(() => ({
    caption: getComputedStyle(document.querySelector('.motion-caption')!).color,
    muted: getComputedStyle(document.querySelector('.footer-role')!).color,
    mask: getComputedStyle(document.querySelector('.hero-motif')!).maskImage,
  }));
  expect(colors.caption).toBe(colors.muted);
  expect(colors.mask).toContain('linear-gradient');
});
