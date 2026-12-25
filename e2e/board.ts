import { expect, type Page } from '@playwright/test';

export const column = (page: Page, stage: string) =>
  page.getByRole('region', { name: stage, exact: true });
export const card = (page: Page, name: string) =>
  page.locator('ul > li > [role=button]').filter({ hasText: name });
export const names = (page: Page, stage: string) =>
  column(page, stage).locator('ul > li h3').allInnerTexts();

/** Drags a card with the mouse and drops it on a card (in its upper half) or on a column's empty space. */
export async function drag(page: Page, name: string, to: { card: string } | { column: string }) {
  const from = (await card(page, name).boundingBox())!;
  const target =
    'card' in to
      ? (await card(page, to.card).boundingBox())!
      : (await column(page, to.column).locator('ul').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 10, from.y + 30, { steps: 3 });
  const y = 'card' in to ? target.y + 20 : target.y + target.height - 10;
  await page.mouse.move(target.x + target.width / 2, y, { steps: 12 });
  const saved = page.waitForResponse((response) => response.url().endsWith('/move'));
  await page.mouse.up();
  await saved;
}

/** Picks a card up with Space, presses the arrow keys and drops it. */
export async function keyboardDrag(page: Page, name: string, keys: string[]) {
  await card(page, name).focus();
  await page.keyboard.press('Space');
  await expect(card(page, name).first()).toHaveAttribute('aria-pressed', 'true');
  // dnd-kit starts listening for arrow keys one timer tick after pick-up.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(150); // the cards glide into their new places
  }
  const saved = page.waitForResponse((response) => response.url().endsWith('/move'));
  await page.keyboard.press('Space');
  await saved;
}
