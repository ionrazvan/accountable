import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../App';
import { STAGES } from '../stages';
import { deal, fakeBackend, renderApp } from '../test-utils';

const DEALS = [deal(1), deal(2), deal(3), deal(4, { stage: 'Qualified' })];

// jsdom has no layout, so this gives the board one: columns 200 wide, with a 100 high heading, a list
// down to 700 and an "Add deal" button below it. Cards are 50 high, one every 60.
const COLUMN = 200;
const LIST_TOP = 100;
const LIST_BOTTOM = 700;
let pickedUpAt = new DOMRect();
function layout(this: Element) {
  const section = this.closest('section');
  // Only the copy of a card that follows the pointer is outside the columns.
  if (!section) return this.matches('article') ? pickedUpAt : new DOMRect(0, 0, 1200, 800);
  const left = STAGES.findIndex((stage) => stage === section.ariaLabel) * COLUMN;
  if (this.id.startsWith('card-')) {
    const place = [...section.querySelectorAll('li')].findIndex((item) => item.contains(this));
    return new DOMRect(left, LIST_TOP + place * 60, COLUMN - 10, 50);
  }
  if (this.id.startsWith('list-'))
    return new DOMRect(left, LIST_TOP, COLUMN - 10, LIST_BOTTOM - LIST_TOP);
  return new DOMRect(left, 0, COLUMN - 10, 800);
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', () => {});
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(layout);
});
afterEach(() => {
  vi.restoreAllMocks();
});

async function openBoard() {
  const backend = fakeBackend((method) => (method === 'GET' ? [200, DEALS] : [200, {}]));
  renderApp(<App />, '/pipeline');
  await screen.findByRole('button', { name: /Deal 1/ });
  return backend;
}
const card = (id: number) => screen.getByRole('button', { name: new RegExp(`^Deal ${id}\\b`) });
/** Lets dnd-kit measure the board and start listening, which it does a moment after each step. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 60)));

async function press(target: Element, code: string) {
  fireEvent.keyDown(target, { code });
  await settle();
}
async function moveByKeyboard(id: number, codes: string[]) {
  const picked = card(id);
  pickedUpAt = picked.getBoundingClientRect();
  picked.focus();
  await press(picked, 'Space');
  for (const code of codes) await press(document.body, code);
}
async function moveByMouse(id: number, x: number, y: number) {
  const picked = card(id);
  pickedUpAt = picked.getBoundingClientRect();
  const start = { clientX: pickedUpAt.x + 50, clientY: pickedUpAt.y + 10 };
  fireEvent.pointerDown(picked, { ...start, button: 0, isPrimary: true });
  fireEvent.pointerMove(document, { clientX: start.clientX + 10, clientY: start.clientY });
  await settle();
  fireEvent.pointerMove(document, { clientX: x, clientY: y });
  await settle();
  fireEvent.pointerUp(document, { clientX: x, clientY: y });
  await settle();
}
const moves = (backend: ReturnType<typeof fakeBackend>) =>
  backend.saves().map(({ path, body }) => [path, body]);

it.each([
  ['down', ['ArrowDown'], 'New', 2],
  ['to the next column', ['ArrowRight'], 'Qualified', null],
  ['to an empty column', ['ArrowRight', 'ArrowRight'], 'Proposal', null],
])('moves a card %s with the arrow keys', async (_way, codes, stage, after_id) => {
  const backend = await openBoard();
  await moveByKeyboard(1, [...codes, 'Space']);
  await waitFor(() => expect(moves(backend)).toEqual([['deals/1/move', { stage, after_id }]]));
});

it('saves nothing when a card is put back with Escape, or has nowhere to go', async () => {
  const backend = await openBoard();
  await moveByKeyboard(1, ['ArrowRight', 'Escape']);
  await moveByKeyboard(1, ['ArrowLeft', 'KeyA', 'Space']);
  expect(moves(backend)).toEqual([]);
});

it.each([
  ['on another card', 50, LIST_TOP + 70, 'New', 2],
  ['below the cards in its column', 50, LIST_BOTTOM - 10, 'New', 3],
  ['on another column’s button', COLUMN + 50, LIST_BOTTOM + 50, 'Qualified', 4],
  ['on another column’s heading', COLUMN + 50, 20, 'Qualified', 4],
  ['in an empty column', 2 * COLUMN + 50, 400, 'Proposal', null],
])('moves a card dropped %s', async (_where, x, y, stage, after_id) => {
  const backend = await openBoard();
  await moveByMouse(1, x, y);
  await waitFor(() => expect(moves(backend)).toEqual([['deals/1/move', { stage, after_id }]]));
});

it('leaves a card dropped off the board where it was', async () => {
  const backend = await openBoard();
  await moveByMouse(1, 5000, 5000);
  expect(moves(backend)).toEqual([]);
});
