import { create, dialog, expect, pick, row, save, test } from './app';

test('an organization can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  await expect(dialog(page).getByLabel('Name')).toBeFocused();
  await dialog(page).getByLabel('Name').fill('Zephyr Works');
  await dialog(page).getByLabel('Website').fill('zephyr.example.com');
  await dialog(page).getByLabel('Industry').fill('Zoology');
  await dialog(page).getByLabel('Name').press('Enter');
  await expect(dialog(page)).toHaveCount(0);

  await page.getByRole('searchbox').fill('zoolog');
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(row(page, 'Zephyr Works')).toContainText('zephyr.example.com');
  await page.getByRole('searchbox').fill('');

  await page.getByRole('button', { name: 'Name', exact: true }).click();
  await page.getByRole('button', { name: 'Name', exact: true }).click();
  await expect(page.getByRole('row').nth(1)).toContainText('Zephyr Works');

  const id = (await row(page, 'Zephyr Works')
    .getByRole('link')
    .first()
    .getAttribute('href'))!.split('/')[2];
  await create(page, 'contacts', { name: 'Zed Person', organization_id: Number(id) });
  await create(page, 'deals', { name: 'Zed Deal', organization_id: Number(id) });
  await page.reload();

  await page.getByRole('button', { name: 'Edit Zephyr Works' }).click();
  await dialog(page).getByLabel('Industry').fill('Zymurgy');
  await save(page);
  await page.reload();
  await expect(row(page, 'Zephyr Works')).toContainText('Zymurgy');

  await page.getByRole('button', { name: 'Delete Zephyr Works' }).click();
  await expect(page.getByRole('alertdialog')).toContainText(
    'Its 1 contact and 1 deal will be kept, with no organization.',
  );
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, 'Zephyr Works')).toHaveCount(0);

  await page.goto('/contacts?q=Zed');
  await expect(row(page, 'Zed Person')).toBeVisible();
  await page.goto('/deals?q=Zed');
  await expect(row(page, 'Zed Deal')).toBeVisible();
});

test.describe('contacts', () => {
  // The bad email below is refused on purpose.
  test.use({ allowedErrors: [/status of 422/] });

  test('a contact can be added, found, sorted, edited and deleted', async ({ page }) => {
    await page.goto('/contacts');
    await page.getByRole('button', { name: 'Add contact' }).click();
    await dialog(page).getByLabel('Name').fill('Yara Quill');
    await dialog(page).getByLabel('Email').fill('not an email');
    await dialog(page).getByRole('button', { name: 'Save' }).click();
    await expect(dialog(page)).toContainText('Enter an email address');
    await expect(dialog(page).getByLabel('Name')).toHaveValue('Yara Quill');
    await dialog(page).getByLabel('Email').fill('yara@example.com');
    await pick(page, 'Organization', 'Northwind Foods');
    await save(page);

    await page.getByRole('searchbox').fill('YARA');
    await expect(row(page, 'Yara Quill')).toContainText('Northwind Foods');
    await page.getByRole('button', { name: 'Edit Yara Quill' }).click();
    await dialog(page).getByLabel('Job title').fill('Buyer');
    await dialog(page).getByLabel('Job title').press('Escape');
    await expect(page.getByRole('alertdialog')).toContainText('Discard your changes?');
    await page.getByRole('button', { name: 'Keep editing' }).click();
    await save(page);
    await page.reload();
    await expect(row(page, 'Yara Quill')).toContainText('Buyer');

    await page.getByRole('button', { name: 'Delete Yara Quill' }).click();
    await expect(page.getByRole('alertdialog')).toContainText('It has no activities.');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('Nothing matches')).toBeVisible();
  });
});

test('a deal can be added, found, sorted, edited and deleted', async ({ page }) => {
  const contact = await create(page, 'contacts', {
    name: 'Xavi Stone',
    organization_name: 'Xylem Ltd',
  });
  await page.goto('/deals');
  await page.getByRole('button', { name: 'Add deal' }).click();
  await dialog(page).getByLabel('Name').fill('Xylem rollout');
  await pick(page, 'Main contact', 'Xavi Stone');
  await expect(dialog(page).getByLabel('Organization', { exact: true })).toContainText('Xylem Ltd');
  await dialog(page).getByLabel('Value ($)').fill('999,999.50');
  await expect(dialog(page).getByLabel('Probability (%)')).toHaveValue('5');
  await save(page);

  await page.getByRole('button', { name: 'Value' }).click();
  await page.getByRole('button', { name: 'Value' }).click();
  await expect(page.getByRole('row').nth(1)).toContainText('$999,999.50');

  await page.getByRole('searchbox').fill('xylem');
  await page.getByRole('button', { name: 'Edit Xylem rollout' }).click();
  await dialog(page).getByLabel('Stage').selectOption('Negotiation');
  await expect(dialog(page).getByLabel('Probability (%)')).toHaveValue('50');
  await dialog(page).getByLabel('Probability (%)').fill('70');
  await save(page);
  await page.reload();
  await expect(row(page, 'Xylem rollout')).toContainText('Negotiation');
  await expect(row(page, 'Xylem rollout')).toContainText('70%');

  await page.getByRole('button', { name: 'Delete Xylem rollout' }).click();
  // The "Moved" entry is the deal's one activity.
  await expect(page.getByRole('alertdialog')).toContainText('Its 1 activity will be deleted.');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, 'Xylem rollout')).toHaveCount(0);
  await page.goto(`/contacts/${contact.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Xavi Stone');
});
