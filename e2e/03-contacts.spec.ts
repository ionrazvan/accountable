import { dialog, expect, row, save, test } from './app';

test('filtering by status, and adding a contact with a new organization', async ({ page }) => {
  await page.goto('/contacts');
  const filter = page.getByRole('group', { name: 'Status' });
  const count = async (name: string) =>
    Number(
      (await filter.getByRole('button', { name: new RegExp(`^${name}`) }).innerText()).replace(
        /\D/g,
        '',
      ),
    );
  await expect(filter).toBeVisible();
  const [all, leads] = [await count('All'), await count('Leads')];
  expect(leads + (await count('Qualified')) + (await count('Customers'))).toBe(all);

  await page.getByRole('button', { name: 'Add contact' }).click();
  await dialog(page).getByLabel('Name').fill('Wren Abbot');
  await dialog(page).getByLabel('Organization', { exact: true }).click();
  await page.getByPlaceholder('Type to search').fill('Willow & Sons');
  await page.getByRole('option', { name: 'Add Willow & Sons' }).click();
  await save(page);

  await expect(filter.getByRole('button', { name: /^All/ })).toContainText(String(all + 1));
  await filter.getByRole('button', { name: /^Leads/ }).click();
  await expect(page).toHaveURL(/status=Lead/);
  await expect(page.getByText(`${leads + 1} records`)).toBeVisible();
  await page.getByRole('searchbox').fill('wren');
  await expect(row(page, 'Wren Abbot')).toContainText('Willow & Sons');

  // Going back from a record returns to the same view.
  await row(page, 'Wren Abbot').getByRole('link', { name: 'Wren Abbot' }).click();
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('wren');
  await expect(filter.getByRole('button', { name: /^Leads/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
