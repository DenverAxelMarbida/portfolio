import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const headline = 'Building Problem-Solving Software with AI.';
const introduction =
  "Hi, I'm Denver Axel Marbida. I build end-to-end software solutions using agentic and AI-powered development workflows, turning real-world needs into practical, people-centered applications.";
const name = 'Denver Axel Marbida';
const title = 'Agentic Full-Stack Software Developer';
const portraitSource = 'content/media/profile/profile.jpg';
const portraitPublicPath = '/media/profile/profile.jpg';
const portraitHash = '54a159d7438dcb74b4be605294b90f6318747d699b1864820292e55cfe87429a';

const previews = [
  ['saklolo161', 'Improving Emergency Reporting and Response Coordination'],
  ['bistrobuddies-app', 'Simplifying Coffee Ordering and Business Operations'],
  ['bistrobuddies-promo', 'Making a Mobile Coffee App Easier to Discover'],
  ['erp-quotation-migrator', 'Turning PDF Quotations into Structured, Editable Records'],
] as const;

test('static homepage contains the exact supplied identity and headline', async ({ request }) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain(headline);
  expect(html).toContain(name);
  expect(html).toContain(title);
  expect(html).toContain('agentic and AI-powered development workflows');
  expect(html).toContain('turning real-world needs into practical, people-centered applications');
  expect(html).toContain(`href="https://github.com/DenverAxelMarbida"`);
  expect(html).toContain(`href="mailto:denver0504.marbida@gmail.com"`);
  expect(html).toContain(portraitPublicPath);
  expect(html).toMatch(/<h1\b[^>]*>Building Problem-Solving Software with AI\.<\/h1>/);
});

test('the supplied portrait is copied unchanged and displayed without transformation', async ({
  page,
}) => {
  expect(existsSync('dist/media/profile/profile.jpg')).toBe(true);
  const digest = createHash('sha256')
    .update(await readFile('dist/media/profile/profile.jpg'))
    .digest('hex');
  expect(digest).toBe(portraitHash);
  expect(await readFile('dist/media/profile/profile.jpg')).toEqual(await readFile(portraitSource));

  // This test verifies the DOM portrait pipeline (attribute, natural size,
  // object-fit). On the WebGL default the canvas owns the portrait and the
  // DOM card is hidden by design, so pin the DOM implementation.
  await page.goto('/?lanyard=dom');
  const image = page.getByRole('img', { name });
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('src', portraitPublicPath);
  await expect(image).toHaveAttribute('width', '1872');
  await expect(image).toHaveAttribute('height', '1848');
  expect(await image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBe(1872);
  await expect(image).toHaveCSS('object-fit', 'contain');
  await expect(image).toHaveCSS('filter', 'none');
  const box = await image.boundingBox();
  expect(box).not.toBeNull();
  const ratio = (box?.width ?? 0) / (box?.height ?? 1);
  expect(Math.abs(ratio - 1872 / 1848)).toBeLessThan(0.02);
});

test('a failed portrait load shows the honest fallback without a broken image', async ({
  page,
}) => {
  await page.route(`**${portraitPublicPath}`, (route) => route.abort());
  // The DOM fallback paragraph is the DOM lanyard's presentation; in 3D mode
  // the DOM card is hidden by design. Pin the implementation under test.
  await page.goto('/?lanyard=dom');
  await expect(page.getByText('Portrait unavailable', { exact: true })).toBeVisible();
  // The failed portrait leaves no image behind, while the four project cards
  // keep their static cover images.
  await expect(page.locator('.profile-card-photo img')).toHaveCount(0);
  await expect(page.locator('.project-card-cover img')).toHaveCount(4);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(headline);
});

test('hero copy and actions use the exact approved destination and copy', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(headline);
  await expect(page.getByText(introduction, { exact: true })).toBeVisible();
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
  await expect(page.getByText(title, { exact: true }).first()).toBeVisible();

  const projects = page.getByRole('link', { name: 'Explore My Projects' });
  await expect(projects).toHaveAttribute('href', '#projects');
  const github = page.getByRole('link', { name: 'View GitHub' }).first();
  await expect(github).toHaveAttribute('href', 'https://github.com/DenverAxelMarbida');

  await projects.click();
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(page.locator('#projects')).toBeInViewport();
});

for (const [width, expectedCardWidth] of [
  [320, 280],
  [375, 280],
  [1024, 320],
] as const) {
  test(`hero copy and portrait card do not overlap at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const copy = await page.locator('.hero-copy').boundingBox();
    const card = await page.locator('.profile-card-shell').boundingBox();
    // The bounded swing transform enlarges the axis-aligned box; the approved
    // layout width is the untransformed element width.
    const cardWidth = await page
      .locator('.profile-card-shell')
      .evaluate((element) => (element as HTMLElement).offsetWidth);
    expect(copy).not.toBeNull();
    expect(card).not.toBeNull();
    expect(cardWidth).toBeLessThanOrEqual(expectedCardWidth + 1);
    const overlaps =
      (copy?.x ?? 0) < (card?.x ?? 0) + (card?.width ?? 0) &&
      (card?.x ?? 0) < (copy?.x ?? 0) + (copy?.width ?? 0) &&
      (copy?.y ?? 0) < (card?.y ?? 0) + (card?.height ?? 0) &&
      (card?.y ?? 0) < (copy?.y ?? 0) + (copy?.height ?? 0);
    expect(overlaps).toBe(false);
    if (width >= 1024) expect(card?.x ?? 0).toBeGreaterThan(copy?.x ?? 0);
    else expect(card?.y ?? 0).toBeGreaterThan(copy?.y ?? 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}

test('exactly four approved preliminary previews render in order from the public manifest', async ({
  page,
}) => {
  await page.goto('/');
  const cards = page.locator('#projects article');
  await expect(cards).toHaveCount(4);
  for (const [index, [slug, projectHeadline]] of previews.entries()) {
    const card = cards.nth(index);
    await expect(card.getByRole('heading', { level: 3 })).toHaveText(projectHeadline);
    await expect(card.getByRole('link', { name: projectHeadline })).toHaveAttribute(
      'href',
      `/projects/${slug}/`,
    );
  }
  // F T3: the readiness badge is gone from the public cards (it stays in the
  // data and on the detail page), and the carousel lives on the detail page.
  await expect(page.locator('#projects').getByText('Preliminary preview')).toHaveCount(0);
  await expect(page.locator('#projects .project-media')).toHaveCount(0);
  // Real approved screenshots: each card shows its first screenshot as a
  // static cover, in the owner-approved order.
  const firstScreenshots = [
    ['/media/projects/saklolo161/3.png', 'Mobile home with emergency tiles'],
    ['/media/projects/bistrobuddies-app/3.png', 'Customer home with coffee cards'],
    ['/media/projects/bistrobuddies-promo/1.png', 'Promo hero with phone mockup'],
    ['/media/projects/erp-quotation-migrator/2.png', 'Quotation details with line items'],
  ] as const;
  for (const [index, [src, alt]] of firstScreenshots.entries()) {
    const cover = cards.nth(index).locator('.project-card-cover img');
    await expect(cover).toHaveAttribute('src', src);
    await expect(cover).toHaveAttribute('alt', alt);
  }
  await expect(page.locator('#projects').getByText('Screenshots pending')).toHaveCount(0);
  await expect(page.locator('#projects')).not.toContainText('ReadyMama');
});

test('the non-motion composition is semantically ordered and free of fake controls', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Software shaped by the problem.' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Capabilities and technologies' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'How I Work' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Understand the Problem' })).toBeVisible();
  await expect(page.getByText('Project assistant planned for a later phase.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /assistant|chat/i })).toHaveCount(0);
  // Task 6: the stack is grouped under four labels instead of one "My Tech Stack".
  await expect(page.locator('.stack-label')).toHaveText([
    'Frontend',
    'Mobile',
    'Backend & Cloud',
    'AI tooling',
  ]);
  await expect(page.locator('.stack-list [role="img"]')).toHaveCount(18);
  await expect(page.getByRole('img', { name: 'React' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Typescript' })).toBeVisible();

  const headings = await page
    .locator('main h1, main h2, main h3')
    .evaluateAll((elements) => elements.map((element) => element.tagName));
  expect(headings[0]).toBe('H1');
  expect(headings).toContain('H2');
});

test('"View Details" is the only link on a card and opens the detail page', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#projects article').first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByRole('link')).toHaveCount(1);
  // The cover and the title are not clickable: a click there stays on the page.
  await card.locator('h3').click();
  await expect(page).toHaveURL(/\/$/);
  await card.getByRole('link', { name: /View details/ }).click();
  await expect(page).toHaveURL('/projects/saklolo161/');
});

test('every project preview opens its own readable detail page', async ({ page }) => {
  for (const [slug, projectHeadline] of previews) {
    await page.goto('/');
    await page.getByRole('link', { name: projectHeadline }).click();
    await expect(page).toHaveURL(`/projects/${slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(projectHeadline);
    // Owner rework (F T4): no evidence badge, status line, claim prefixes or
    // sources list on the detail page.
    for (const text of ['Preliminary preview', 'Project status', 'Intent:', 'Sources']) {
      await expect(page.getByText(text)).toHaveCount(0);
    }
    await expect(page.getByRole('link', { name: 'Back to projects' })).toBeVisible();
  }
});

test('buttons slide an accent layer up from the bottom and zoom on hover', async ({ page }) => {
  await page.goto('/');
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const selector of ['.button-primary', '.button-secondary']) {
    // Scoped to the hero: the contact form's Send Message is also a .button-primary.
    const button = page.locator(`.hero ${selector}`).first();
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
    const duration = await button.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el, '::before').transitionDuration),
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
    const button = page.locator('.hero .button-primary');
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

// Refinement F, Task 4: cards carry a category eyebrow and a one-line outcome
// (the long overview moves to the detail page).
test('each project card carries a category eyebrow and a one-line outcome', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.project-card-eyebrow')).toHaveCount(4);
  const outcomes = page.locator('.project-card-summary');
  await expect(outcomes).toHaveCount(4);
  for (const text of await outcomes.allTextContents()) {
    expect(text.length, `outcome should be one short line: ${text}`).toBeLessThanOrEqual(160);
    expect(text.trim().length).toBeGreaterThan(20);
  }
});

// Refinement F, Task 3 — media-first bento cards.
test('F3: wide screens lay the cards out as a bento (2+1, then 1+2)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: 'Projects I built' })).toBeVisible();
  const rects = await page
    .locator('.projects-grid .project-card')
    .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect()));
  expect(rects).toHaveLength(4);
  const [first, second, third, fourth] = rects as [DOMRect, DOMRect, DOMRect, DOMRect];
  expect(first.top, 'row 1: the featured card and the second share a row').toBeCloseTo(
    second.top,
    0,
  );
  expect(first.width, 'the featured card spans two columns').toBeGreaterThan(second.width * 1.8);
  expect(third.top, 'row 2: the third and the last share a row').toBeCloseTo(fourth.top, 0);
  expect(fourth.width, 'the last card spans two columns').toBeGreaterThan(third.width * 1.8);
  expect(third.top, 'row 2 starts below row 1').toBeGreaterThan(first.bottom);
});

test('F3: phones stack the same cards in one column with the same anatomy', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const cards = page.locator('.projects-grid .project-card');
  const rects = await cards.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
  for (const rect of rects) {
    expect(rect.left).toBeCloseTo(rects[0]!.left, 0);
    expect(rect.width).toBeCloseTo(rects[0]!.width, 0);
  }
  await expect(page.locator('.project-card-cover')).toHaveCount(4);
  await expect(page.locator('.project-card-cta')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('F3: a cover that fails to load is dropped, the card stays a link', async ({ page }) => {
  await page.route('**/media/projects/saklolo161/3.png', (route) => route.abort());
  await page.goto('/');
  const card = page.locator('.project-card').first();
  await expect(card.locator('.project-card-cover')).toHaveCount(0);
  await expect(
    card.getByRole('link', { name: 'Improving Emergency Reporting and Response Coordination' }),
  ).toHaveAttribute('href', '/projects/saklolo161/');
});

test('F3: the cover scales 3% on hover, and not under reduced motion', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: 'Animation toggle' })).toBeVisible();
  const card = page.locator('.project-card').nth(1);
  await card.scrollIntoViewIfNeeded();
  const cover = card.locator('.project-card-cover img');
  await card.hover();
  await expect
    .poll(() => cover.evaluate((el) => getComputedStyle(el).transform))
    .toBe('matrix(1.03, 0, 0, 1.03, 0, 0)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.move(2, 2);
  await card.hover();
  await expect.poll(() => cover.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

test('F3: "View Details" is an outlined button with an arrow that fills white on hover', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('switch', { name: 'Animation toggle' })).toBeVisible();
  const card = page.locator('.project-card').nth(1);
  await card.scrollIntoViewIfNeeded();
  const cta = card.locator('.project-card-cta');
  await expect(cta).toContainText('View Details');
  await expect(cta.locator('.project-card-cta-arrow svg')).toHaveCount(1);
  // One real link per card: the button is decoration under the stretched link.
  await expect(card.getByRole('link')).toHaveCount(1);
  await expect(cta).toHaveCSS('border-top-color', 'rgb(113, 119, 128)');
  await expect(cta).toHaveCSS('color', 'rgb(244, 244, 244)');
  await expect(cta).toHaveCSS('text-decoration-line', 'none');
  await expect(cta).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await cta.hover();
  await expect(cta).toHaveCSS('background-color', 'rgb(244, 244, 244)');
  await expect(cta).toHaveCSS('color', 'rgb(8, 8, 8)');
});
