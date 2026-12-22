import { expect, test, type Page, type Route } from '@playwright/test';

const email = 'denver0504.marbida@gmail.com';
const github = 'https://github.com/DenverAxelMarbida';
const ENDPOINT = '**/api.web3forms.com/**';

/** Installs the Web3Forms mock BEFORE navigation so no test can send real mail. */
async function mockEndpoint(
  page: Page,
  handler: (route: Route, calls: { count: number; bodies: unknown[] }) => Promise<void>,
) {
  const calls = { count: 0, bodies: [] as unknown[] };
  await page.route(ENDPOINT, async (route) => {
    calls.count += 1;
    calls.bodies.push(route.request().postDataJSON());
    await handler(route, calls);
  });
  return calls;
}

const ok = (route: Route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });

async function fillForm(page: Page) {
  const contact = page.locator('#contact');
  await contact.getByLabel('Name').fill('Ada Visitor');
  await contact.getByLabel('Email Address').fill('ada@example.com');
  await contact.getByLabel('Subject').fill('Hello there');
  await contact.getByLabel('Message').fill('I would like to talk about a project.');
}

test('the contact section renders the exact hierarchy and four labelled fields', async ({
  page,
}) => {
  await mockEndpoint(page, ok);
  await page.goto('/');
  const contact = page.locator('#contact');
  await expect(contact.getByText('HAVE A PROJECT IN MIND?', { exact: true })).toBeVisible();
  await expect(
    contact.getByRole('heading', { level: 2, name: "Let's build something meaningful." }),
  ).toBeVisible();
  await expect(
    contact.getByText(
      "Have an idea, an opportunity, or a problem worth solving? I'd be glad to hear about it. Send me a message and let's start a conversation.",
    ),
  ).toBeVisible();
  for (const label of ['Name', 'Email Address', 'Subject', 'Message']) {
    await expect(contact.getByLabel(label)).toBeVisible();
  }
  const send = contact.getByRole('button', { name: 'Send Message' });
  await expect(send).toBeVisible();
  await expect(send.locator('svg')).toHaveCount(1);
});

test('validation shows inline errors, flags fields and sends nothing', async ({ page }) => {
  const calls = await mockEndpoint(page, ok);
  await page.goto('/');
  const contact = page.locator('#contact');
  await contact.getByRole('button', { name: 'Send Message' }).click();
  for (const label of ['Name', 'Email Address', 'Subject', 'Message']) {
    await expect(contact.getByLabel(label)).toHaveAttribute('aria-invalid', 'true');
  }
  await expect(contact.getByText('Please enter your name.')).toBeVisible();
  await expect(contact.getByText('Please enter your email address.')).toBeVisible();
  await expect(contact.getByText('Please enter a subject.')).toBeVisible();
  await expect(contact.getByText('Please enter a message.')).toBeVisible();

  await contact.getByLabel('Email Address').fill('not-an-email');
  await contact.getByRole('button', { name: 'Send Message' }).click();
  await expect(contact.getByText('Please enter a valid email address.')).toBeVisible();
  expect(calls.count, 'no request fired for invalid input').toBe(0);
});

test('a successful send posts the expected payload, shows confirmation and clears the form', async ({
  page,
}) => {
  const calls = await mockEndpoint(page, ok);
  await page.goto('/');
  await fillForm(page);
  const contact = page.locator('#contact');
  await contact.getByRole('button', { name: 'Send Message' }).click();
  await expect(contact.getByRole('status')).toContainText('Message sent');
  expect(calls.count).toBe(1);
  const body = calls.bodies[0] as Record<string, string>;
  // Boolean on purpose: a failure must never print the real key.
  expect(/^[0-9a-f-]{36}$/.test(body.access_key ?? ''), 'a uuid-shaped key is inlined').toBe(true);
  expect(body.from_name).toBe('Ada Visitor');
  expect(body.email).toBe('ada@example.com');
  expect(body.subject).toContain('Hello there');
  expect(body.message).toContain('Hello there');
  expect(body.message).toContain('I would like to talk about a project.');
  expect(body.botcheck).toBe('');
  await expect(contact.getByLabel('Name')).toHaveCount(0);
});

test('a failed send shows a retry message, keeps the values and re-enables the button', async ({
  page,
}) => {
  await mockEndpoint(page, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":false}' }),
  );
  await page.goto('/');
  await fillForm(page);
  const contact = page.locator('#contact');
  const send = contact.getByRole('button', { name: 'Send Message' });
  await send.click();
  await expect(contact.getByRole('alert')).toContainText('Something went wrong');
  await expect(send).toBeEnabled();
  await expect(contact.getByLabel('Message')).toHaveValue('I would like to talk about a project.');
});

test('an HTTP 500 is treated as an error, not a success', async ({ page }) => {
  await mockEndpoint(page, (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"success":true}' }),
  );
  await page.goto('/');
  await fillForm(page);
  const contact = page.locator('#contact');
  await contact.getByRole('button', { name: 'Send Message' }).click();
  await expect(contact.getByRole('alert')).toContainText('Something went wrong');
  await expect(contact.getByRole('status')).toHaveCount(0);
});

test('double-clicking submit sends once and the button is busy while in flight', async ({
  page,
}) => {
  const calls = await mockEndpoint(page, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await ok(route);
  });
  await page.goto('/');
  await fillForm(page);
  const contact = page.locator('#contact');
  const send = contact.getByRole('button', { name: 'Send Message' });
  await send.dblclick();
  await expect(send).toBeDisabled();
  await expect(send).toHaveAttribute('aria-busy', 'true');
  await expect(contact.getByRole('status')).toContainText('Message sent');
  expect(calls.count, 'duplicate prevention').toBe(1);
});

test('the honeypot field exists but is neither visible nor focusable', async ({ page }) => {
  await mockEndpoint(page, ok);
  await page.goto('/');
  const trap = page.locator('#contact input[name="botcheck"]');
  await expect(trap).toHaveCount(1);
  await expect(trap).toBeHidden();
  expect(await trap.evaluate((el) => getComputedStyle(el).display)).toBe('none');
});

test('secondary links point at GitHub and the raw email, each with one icon', async ({ page }) => {
  await mockEndpoint(page, ok);
  await page.goto('/');
  const contact = page.locator('#contact');
  const gh = contact.getByRole('link', { name: 'GitHub' });
  await expect(gh).toHaveAttribute('href', github);
  await expect(gh.locator('svg')).toHaveCount(1);
  const mail = contact.getByRole('link', { name: email });
  await expect(mail).toHaveAttribute('href', `mailto:${email}`);
  await expect(mail.locator('svg')).toHaveCount(1);
});

test('exactly one #contact exists and the nav Contact link lands on the form section', async ({
  page,
}) => {
  await mockEndpoint(page, ok);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  expect(await page.locator('#contact').count()).toBe(1);
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Contact' })
    .click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(
    page.locator('#contact').getByRole('heading', { name: "Let's build something meaningful." }),
  ).toBeInViewport();
});

test('focused controls in the form glow softly instead of drawing the white outline', async ({
  page,
}) => {
  await mockEndpoint(page, ok);
  await page.goto('/');
  const contact = page.locator('#contact');
  for (const control of [
    contact.getByLabel('Name'),
    contact.getByLabel('Message'),
    contact.getByRole('button', { name: 'Send Message' }),
  ]) {
    await contact.getByLabel('Email Address').focus();
    await page.keyboard.press('Tab');
    await control.focus();
    await expect(control).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
    await expect(control).not.toHaveCSS('box-shadow', 'none');
  }
});

test('a successful send draws a green check; a failed one draws none', async ({ page }) => {
  let succeed = false;
  await mockEndpoint(page, (route) =>
    succeed
      ? ok(route)
      : route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
  );
  await page.goto('/');
  await fillForm(page);
  const contact = page.locator('#contact');
  const check = contact.locator('.contact-check');
  await contact.getByRole('button', { name: 'Send Message' }).click();
  await expect(contact.getByRole('alert')).toBeVisible();
  await expect(check).toHaveCount(0);

  succeed = true;
  await contact.getByRole('button', { name: 'Send Message' }).click();
  await expect(check).toBeVisible();
  await expect(check).toHaveCSS('stroke', 'rgb(63, 185, 104)');
  await expect(check.locator('path')).toHaveCSS('animation-name', 'contact-draw');
  await expect
    .poll(() => check.evaluate((el) => el.getAnimations({ subtree: true }).length))
    .toBe(0);
});

for (const mode of ['toggle off', 'reduced motion'] as const) {
  test(`with ${mode} the check appears complete without animating`, async ({ page }) => {
    await mockEndpoint(page, ok);
    if (mode === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    if (mode === 'toggle off') await page.getByRole('switch', { name: 'Animation toggle' }).click();
    await fillForm(page);
    const contact = page.locator('#contact');
    await contact.getByRole('button', { name: 'Send Message' }).click();
    const path = contact.locator('.contact-check path');
    await expect(path).toBeVisible();
    await expect(path).toHaveCSS('animation-name', 'none');
    await expect(path).toHaveCSS('stroke-dasharray', 'none');
  });
}
