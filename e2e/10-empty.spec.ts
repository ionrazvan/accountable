import { dialog, expect, save, section, test } from './app';

test.afterAll(({ backend }) => backend.command('seed'));

test('after clear-data, every page says what to do next', async ({ page, backend }) => {
  backend.command('clear-data');
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Follow-ups', exact: true }).last()).toContainText(
    'No open follow-ups',
  );
  await expect(page.getByRole('region', { name: 'Recent activity' })).toContainText(
    'No activity yet',
  );

  for (const [name, message, button] of [
    ['Organizations', 'No organizations yet', 'Add organization'],
    ['Contacts', 'No contacts yet', 'Add contact'],
    ['Deals', 'No deals yet', 'Add deal'],
    ['Pipeline', 'No deals yet', 'Add deal'],
  ]) {
    await section(page, name).click();
    await expect(page.getByText(message)).toBeVisible();
    await expect(page.getByRole('button', { name: button, exact: true })).toBeVisible();
  }

  await section(page, 'Dashboard').click();
  await page
    .getByRole('region', { name: 'Sales funnel' })
    .getByRole('button', { name: 'Add deal' })
    .click();
  await dialog(page).getByLabel('Name').fill('First deal');
  await dialog(page).getByLabel('Value ($)').fill('2500');
  await save(page);
  await expect(page.getByRole('region', { name: 'Open pipeline' })).toContainText('$2,500');
});
