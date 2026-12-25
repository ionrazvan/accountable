import { create, dialog, expect, row, save, test } from './app';
import { card, column, drag, keyboardDrag, names } from './board';

test('dragging by mouse and keyboard, with totals, probability and place kept', async ({ page }) => {
  // New deals go to the top, so these read C, B, A down the New column.
  for (const name of ['Tor A', 'Tor B', 'Tor C']) await create(page, 'deals', { name, value_cents: 100_000 });
  await page.goto('/pipeline');
  const newTotal = column(page, 'New').locator('p').first();
  const before = await newTotal.innerText();

  await drag(page, 'Tor C', { column: 'Qualified' });
  await expect(column(page, 'Qualified').locator('ul > li h3', { hasText: 'Tor C' })).toBeVisible();
  await expect(card(page, 'Tor C')).toContainText('15%');
  await expect(newTotal).not.toHaveText(before);

  await drag(page, 'Tor A', { card: 'Tor B' });
  await expect.poll(async () => (await names(page, 'New')).slice(0, 2)).toEqual(['Tor A', 'Tor B']);
  await page.reload();
  await expect.poll(async () => (await names(page, 'New')).slice(0, 2)).toEqual(['Tor A', 'Tor B']);
  await expect(card(page, 'Tor C')).toContainText('15%');

  await keyboardDrag(page, 'Tor A', ['ArrowDown']);
  await expect.poll(async () => (await names(page, 'New')).slice(0, 2)).toEqual(['Tor B', 'Tor A']);
  await keyboardDrag(page, 'Tor A', ['ArrowRight']);
  await expect(column(page, 'Qualified').locator('ul > li h3', { hasText: 'Tor A' })).toBeVisible();
  await page.reload();
  await expect(column(page, 'Qualified').locator('ul > li h3', { hasText: 'Tor A' })).toBeVisible();
  await expect(card(page, 'Tor A')).toContainText('15%');

  // Enter opens the deal.
  await card(page, 'Tor A').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tor A');
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('Moved from New to Qualified');
});

test('adding from a column, and a late deal stands out everywhere', async ({ page }) => {
  await page.goto('/pipeline');
  await page.getByRole('button', { name: 'Add deal to Proposal' }).click();
  await expect(dialog(page).getByLabel('Stage')).toHaveValue('Proposal');
  await dialog(page).getByLabel('Name').fill('Tardy survey');
  await dialog(page).getByLabel('Expected close').fill('2020-01-02');
  await save(page);
  await expect.poll(async () => (await names(page, 'Proposal'))[0]).toBe('Tardy survey');
  await expect(card(page, 'Tardy survey')).toContainText('Late');

  await card(page, 'Tardy survey').click();
  await expect(page.getByRole('main').locator('header')).toContainText('Late');
  await page.goto('/deals?q=Tardy');
  await expect(row(page, 'Tardy survey')).toContainText('Late');
});
