import type { Locator, Page } from '@playwright/test';
import { create, dialog, expect, section, test } from './app';

const LIGHT_PAGE = 'rgb(240, 244, 245)';
const DARK_PAGE = 'rgb(4, 35, 46)';
const RAISED = 'rgb(11, 52, 66)';
const SEA_MIST = 'rgb(205, 216, 219)';
const MIDNIGHT = 'rgb(7, 59, 76)';

const toggle = (page: Page, to: 'dark' | 'light') =>
  page.getByRole('button', { name: `Switch to ${to} mode` });
const background = (locator: Locator) => expect(locator).toHaveCSS('background-color', RAISED);
const openInDarkMode = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('theme', 'dark'));

test('the toggle switches the mode, which is remembered', async ({ page }) => {
  const body = page.locator('body');
  await page.goto('/');
  await expect(body).toHaveCSS('background-color', LIGHT_PAGE);

  await toggle(page, 'dark').click();
  await expect(body).toHaveCSS('background-color', DARK_PAGE);
  await page.reload();
  await expect(body).toHaveCSS('background-color', DARK_PAGE);
  for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
    await section(page, name).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(body).toHaveCSS('background-color', DARK_PAGE);
    await expect(toggle(page, 'light')).toBeVisible();
  }

  await toggle(page, 'light').click();
  await page.reload();
  await expect(toggle(page, 'dark')).toBeVisible();
  await expect(body).toHaveCSS('background-color', LIGHT_PAGE);
});

test('the toggle works from the keyboard and keeps the focus', async ({ page }) => {
  await page.goto('/');
  await toggle(page, 'dark').focus();
  await page.keyboard.press('Enter');
  await expect(toggle(page, 'light')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(toggle(page, 'dark')).toBeFocused();
});

test('a page in dark mode is dark before the app has loaded', async ({ page }) => {
  await openInDarkMode(page);
  // Never answered, so that the app's code doesn't arrive.
  await page.route('**/src/main.tsx*', () => {});
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);
  await expect(page.locator('#root')).toBeEmpty();
});

test('a half-written activity is still there after switching', async ({ page }) => {
  const deal = await create(page, 'deals', { name: 'Half written' });
  await page.goto(`/deals/${deal.id}`);
  const description = page.getByRole('form', { name: 'Log activity' }).getByLabel('Description');
  await description.fill('Talked about');
  await toggle(page, 'dark').click();
  await expect(description).toHaveValue('Talked about');
});

test('a locked field looks different from the others in dark mode', async ({ page }) => {
  const deal = await create(page, 'deals', { name: 'Locked in', stage: 'Won' });
  await openInDarkMode(page);
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await expect(dialog(page).getByLabel('Value')).toHaveCSS('background-color', DARK_PAGE);
  const probability = dialog(page).getByLabel('Probability (%)');
  await expect(probability).toBeDisabled();
  await expect(probability).not.toHaveCSS('background-color', DARK_PAGE);
  await expect(probability).not.toHaveCSS('background-color', RAISED);
});

test.describe('in dark mode', () => {
  // The failed save below is deliberate.
  test.use({ allowedErrors: [/Failed to load resource/] });

  test('panels, charts, dialogs, messages and stages follow', async ({ page }) => {
    const deal = await create(page, 'deals', {
      name: 'Night order',
      stage: 'Won',
      value_cents: 90000,
    });
    await create(page, 'activities', {
      deal_id: deal.id,
      type: 'Note',
      description: 'Ring at night',
      follow_up_date: '2000-01-01',
    });
    await openInDarkMode(page);
    await page.goto('/');

    const revenue = page.getByRole('region', { name: 'Revenue won', exact: true });
    await expect(revenue).toHaveCSS('background-color', DARK_PAGE);
    await expect(page.getByRole('region', { name: 'Revenue won this month' })).toHaveCSS(
      'color',
      MIDNIGHT,
    );
    await revenue.locator('.recharts-dot').last().hover();
    await background(page.locator('.recharts-default-tooltip').first());

    await page.route('**/api/activities/*', (route) =>
      route.fulfill({ status: 500, json: { message: 'The disk is full.' } }),
    );
    await page.getByRole('checkbox', { name: 'Done: Ring at night' }).click();
    await expect(page.getByRole('alert')).toHaveCSS('background-color', SEA_MIST);

    await section(page, 'Pipeline').click();
    const heading = page.getByRole('region', { name: 'Won', exact: true }).locator('> div').first();
    await expect(heading).toHaveCSS('background-color', SEA_MIST);
    await page.getByRole('button', { name: 'Add deal to New' }).click();
    await background(dialog(page));
    await dialog(page).getByLabel('Organization', { exact: true }).click();
    await background(page.locator('[data-radix-popper-content-wrapper] > div'));
  });
});
