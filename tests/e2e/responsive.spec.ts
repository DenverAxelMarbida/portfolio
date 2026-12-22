import { expect, test, type Page } from '@playwright/test';

// Refinement F Task 6b: one layout contract at every width.
const WIDTHS = [320, 375, 768, 1024, 1440] as const;
const PAGES = [
  '/',
  '/projects/saklolo161/',
  '/projects/bistrobuddies-app/',
  '/projects/bistrobuddies-promo/',
  '/projects/erp-quotation-migrator/',
] as const;

// Scroll through so lazy images and reveals settle, then return to top.
async function settle(page: Page) {
  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 600) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

for (const width of WIDTHS) {
  for (const path of PAGES) {
    test(`${path} @${width}: no overflow and 44px targets`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await settle(page);

      const doc = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(doc.sw, 'page scrolls horizontally').toBeLessThanOrEqual(doc.cw);

      const bad = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const clipped = (el: Element) => {
          for (let p = el.parentElement; p; p = p.parentElement) {
            const o = getComputedStyle(p).overflowX;
            if (o === 'hidden' || o === 'clip' || o === 'auto' || o === 'scroll') return true;
          }
          return false;
        };
        const out: string[] = [];
        for (const el of document.body.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (
            cs.position === 'fixed' ||
            cs.display === 'none' ||
            el.closest('[aria-hidden="true"]')
          )
            continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if ((r.right > vw + 1 || r.left < -1) && !clipped(el))
            out.push(
              `overflow ${el.tagName}.${String(el.className).slice(0, 40)} ${Math.round(r.left)}..${Math.round(r.right)}`,
            );
        }
        // Tap targets: standalone controls only (inline text links are exempt).
        for (const el of document.querySelectorAll(
          'button, [role="switch"], input:not([type=hidden]), textarea, a.button, .nav-list a, .menu-toggle',
        )) {
          const cs = getComputedStyle(el);
          if (
            cs.display === 'none' ||
            cs.visibility === 'hidden' ||
            el.closest('[aria-hidden="true"]')
          )
            continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0) continue;
          if (r.height < 43.5 || r.width < 43.5)
            out.push(
              `target ${el.tagName}.${String(el.className).slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`,
            );
        }
        return out;
      });
      expect(bad).toEqual([]);
    });
  }
}

test('column counts follow the breakpoint set', async ({ page }) => {
  const cols = async (sel: string) =>
    page.locator(sel).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  const expected: Record<number, { workflow: number; contact: number }> = {
    320: { workflow: 1, contact: 1 },
    375: { workflow: 1, contact: 1 },
    768: { workflow: 2, contact: 1 },
    1024: { workflow: 3, contact: 2 },
    1440: { workflow: 3, contact: 2 },
  };
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    expect(await cols('.workflow-list'), `workflow @${width}`).toBe(expected[width]!.workflow);
    expect(await cols('.contact-layout'), `contact @${width}`).toBe(expected[width]!.contact);
  }
});

test('the open phone menu keeps 44px links inside the viewport', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.locator('.nav-toggle').click();
    const boxes = await page
      .locator('.nav-list a')
      .evaluateAll((as) =>
        as
          .map((a) => a.getBoundingClientRect())
          .map((r) => ({ h: r.height, l: r.left, r: r.right })),
      );
    expect(boxes.length).toBeGreaterThan(0);
    for (const b of boxes) {
      expect(b.h, `link height @${width}`).toBeGreaterThanOrEqual(43.5);
      expect(b.l).toBeGreaterThanOrEqual(0);
      expect(b.r).toBeLessThanOrEqual(width);
    }
  }
});
