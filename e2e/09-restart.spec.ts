import { create, expect, row, test } from './app';

test('changes are still there after the backend restarts', async ({ page, backend }) => {
  await create(page, 'organizations', { name: 'Rowan Mills' });
  await backend.stop();
  await backend.start();
  await page.goto('/organizations?q=Rowan');
  await expect(row(page, 'Rowan Mills')).toBeVisible();
});
