import { expect, test } from '@playwright/test';

// Runs only against a build made WITHOUT VITE_WEB3FORMS_ACCESS_KEY
// (see the env-absent sequence in the Task 13 plan).
test.skip(!process.env.EXPECT_UNCONFIGURED_FORM, 'run only in the env-absent sequence');

test('without an access key the form reports a configuration error and sends nothing', async ({
  page,
}) => {
  let requests = 0;
  await page.route('**/api.web3forms.com/**', async (route) => {
    requests += 1;
    await route.abort();
  });
  await page.goto('/');
  const contact = page.locator('#contact');
  await contact.getByLabel('Name').fill('Ada Visitor');
  await contact.getByLabel('Email Address').fill('ada@example.com');
  await contact.getByLabel('Subject').fill('Hello there');
  await contact.getByLabel('Message').fill('Testing the unconfigured state.');
  await contact.getByRole('button', { name: 'Send Message' }).click();
  await expect(contact.getByRole('alert')).toContainText("isn't configured");
  expect(requests, 'no network attempt').toBe(0);
  await expect(contact.getByRole('status')).toHaveCount(0);
});
