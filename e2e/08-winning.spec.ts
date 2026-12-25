import { create, dialog, expect, save, test } from './app';
import { drag } from './board';

test('winning a deal, then reopening it', async ({ page }) => {
  const contact = await create(page, 'contacts', { name: 'Sol Reed' });
  const deal = await create(page, 'deals', {
    name: 'Solar canopy',
    contact_id: contact.id,
    value_cents: 1_000_000,
    stage: 'Negotiation',
    close_date: '2031-05-06',
  });
  const figures = async () => (await page.request.get('/api/dashboard')).json();
  const before = await figures();

  await page.goto('/pipeline');
  await drag(page, 'Solar canopy', { column: 'Won' });

  const after = await figures();
  expect(after.won_this_month.value_cents - before.won_this_month.value_cents).toBe(1_000_000);
  expect(after.won_this_month.count - before.won_this_month.count).toBe(1);
  expect(before.open.value_cents - after.open.value_cents).toBe(1_000_000);

  await page.goto('/');
  const money = (cents: number) => `$${(cents / 100).toLocaleString('en-US')}`;
  await expect(page.getByRole('region', { name: 'Revenue won this month' })).toContainText(
    money(after.won_this_month.value_cents),
  );
  await expect(page.getByRole('region', { name: 'Open pipeline' })).toContainText(
    money(after.open.value_cents),
  );

  await page.goto(`/deals/${deal.id}`);
  const details = page.getByRole('region', { name: 'Details' });
  const today = new Date();
  const month = today.toLocaleString('en-US', { month: 'short' });
  await expect(details).toContainText(
    `Closed on${today.getDate()} ${month} ${today.getFullYear()}`,
  );
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText(
    'Moved from Negotiation to Won',
  );
  await page.goto(`/contacts/${contact.id}`);
  await expect(page.getByRole('main').locator('header')).toContainText('Customer');

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await dialog(page).getByLabel('Stage').selectOption('Proposal');
  await expect(dialog(page).getByLabel('Expected close')).toHaveValue('2031-05-06');
  await save(page);
  await expect(details).toContainText('Expected close6 May 2031');
});
