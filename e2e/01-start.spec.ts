import { expect, section, test } from './app';

test('opens on the dashboard with sample data, and every section opens', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Open pipeline' })).toContainText('25 open deals');
  await expect(page.getByRole('list', { name: 'Value reaching each stage' })).toContainText(
    'deals',
  );

  for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
    await section(page, name).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(section(page, name)).toHaveAttribute('aria-current', 'page');
  }
});
