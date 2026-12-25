import { create, expect, test } from './app';
import { column, keyboardDrag, names } from './board';

test.use({ allowedErrors: [/Failed to load resource/] });

test('a move that cannot be saved puts the card back and says so', async ({ page }) => {
  await create(page, 'deals', { name: 'Stuck order' });
  await page.goto('/pipeline');
  await page.route('**/api/deals/*/move', (route) =>
    route.fulfill({ status: 500, json: { message: 'The disk is full.' } }),
  );
  await keyboardDrag(page, 'Stuck order', ['ArrowRight']);
  await expect(page.getByRole('alert')).toContainText("it's back where it was. The disk is full.");
  await expect.poll(async () => (await names(page, 'New'))[0]).toBe('Stuck order');

  await page.unroute('**/api/deals/*/move');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(
    column(page, 'Qualified').locator('ul > li h3', { hasText: 'Stuck order' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    column(page, 'Qualified').locator('ul > li h3', { hasText: 'Stuck order' }),
  ).toBeVisible();
});
