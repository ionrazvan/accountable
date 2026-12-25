import { create, expect, test } from './app';

test('links between records, back and refresh', async ({ page }) => {
  const organization = await create(page, 'organizations', { name: 'Vale Partners' });
  const contact = await create(page, 'contacts', {
    name: 'Vic Lane',
    organization_id: organization.id,
  });
  await create(page, 'deals', {
    name: 'Vale audit',
    organization_id: organization.id,
    contact_id: contact.id,
  });
  const heading = page.getByRole('heading', { level: 1 });
  const main = page.getByRole('main');

  await page.goto(`/organizations/${organization.id}`);
  await main.getByRole('link', { name: 'Vic Lane' }).click();
  await expect(heading).toHaveText('Vic Lane');
  await main.getByRole('link', { name: 'Vale audit' }).click();
  await expect(heading).toHaveText('Vale audit');
  await main.getByRole('link', { name: 'Vale Partners' }).click();
  await expect(heading).toHaveText('Vale Partners');
  await page.goBack();
  await expect(heading).toHaveText('Vale audit');
  await page.reload();
  await expect(heading).toHaveText('Vale audit');
  await main.getByRole('link', { name: 'Vic Lane' }).click();
  await expect(heading).toHaveText('Vic Lane');
});

test.describe('missing pages', () => {
  test.use({ allowedErrors: [/status of 404/] });

  test('a record or address that does not exist says so', async ({ page }) => {
    await page.goto('/deals/999999');
    await expect(page.getByText('This deal no longer exists.')).toBeVisible();
    await page.goto('/nowhere');
    await expect(page.getByText("There's no page at this address")).toBeVisible();
  });
});
