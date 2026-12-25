import { create, dialog, expect, save, section, test } from './app';

test('a call with a follow-up, from logging to deleting', async ({ page }) => {
  const contact = await create(page, 'contacts', { name: 'Uma Field' });
  const deal = await create(page, 'deals', { name: 'Upland fencing', contact_id: contact.id });
  await page.goto(`/deals/${deal.id}`);
  const form = page.getByRole('form', { name: 'Log activity' });
  await form.getByLabel('Type').selectOption('Call');
  await form.getByLabel('Description').fill('Agreed the fence height');
  // Long overdue, so that it shows among the dashboard's first eight.
  await form.getByLabel('Follow up on (optional)').fill('2020-01-02');
  await form.getByLabel('Description').press('Enter');
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText('Agreed the fence height');
  await expect(timeline).toContainText('Overdue');
  await expect(form.getByLabel('Description')).toHaveValue('');

  await page.goto(`/contacts/${contact.id}`);
  await expect(timeline).toContainText('Agreed the fence height');
  await expect(timeline.getByRole('link', { name: 'Upland fencing' })).toBeVisible();

  await section(page, 'Dashboard').click();
  const followUps = page.getByRole('region', { name: 'Follow-ups', exact: true }).last();
  await expect(followUps).toContainText('Agreed the fence height');
  await expect(page.getByRole('region', { name: 'Recent activity' })).toContainText(
    'Agreed the fence height',
  );
  await followUps.getByRole('checkbox', { name: 'Done: Agreed the fence height' }).click();
  await expect(followUps).not.toContainText('Agreed the fence height');

  await page.goto(`/deals/${deal.id}`);
  const done = timeline.getByRole('checkbox', { name: 'Mark as done' });
  await expect(done).toBeChecked();
  await done.click();
  await expect(done).not.toBeChecked();

  await timeline.getByRole('button', { name: 'Edit Agreed the fence height' }).click();
  await dialog(page).getByLabel('Description').fill('Agreed the gate width');
  await save(page);
  await page.reload();
  await expect(timeline).toContainText('Agreed the gate width');

  await timeline.getByRole('button', { name: 'Delete Agreed the gate width' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(timeline).toContainText('No activity yet');
});
