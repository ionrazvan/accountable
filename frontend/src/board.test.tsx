import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useMoveDeal, type Deal } from './api';
import { columns, moveDeal, totals } from './board';
import { deal, fakeBackend } from './test-utils';

const TODAY = '2026-06-15';
const order = (deals: Deal[], stage: Deal['stage']) =>
  columns(deals, TODAY)[stage].map((d) => d.id);
const deals = [
  deal(1),
  deal(2),
  deal(3),
  deal(4, { stage: 'Proposal', probability: 30, value_cents: 5000 }),
];

describe('after a move', () => {
  it('has the new order', () => {
    expect(order(moveDeal(deals, 3, 'New', null, TODAY), 'New')).toEqual([3, 1, 2]);
    expect(order(moveDeal(deals, 1, 'New', 2, TODAY), 'New')).toEqual([2, 1, 3]);
    expect(order(moveDeal(deals, 4, 'New', 3, TODAY), 'New')).toEqual([1, 2, 3, 4]);
    expect(order(moveDeal(deals, 1, 'Lost', null, TODAY), 'Lost')).toEqual([1]);
  });

  it('has the new totals', () => {
    const moved = columns(moveDeal(deals, 4, 'Negotiation', null, TODAY), TODAY);
    expect(totals(moved.Proposal)).toEqual({ count: 0, value: 0, expected: 0 });
    expect(totals(moved.Negotiation)).toEqual({ count: 1, value: 5000, expected: 2500 });
    expect(totals(moved.New)).toEqual({ count: 3, value: 3000, expected: 150 });
  });

  it('closes and reopens with the right dates', () => {
    const start = [deal(1, { close_date: '2026-09-01' })];
    const won = moveDeal(start, 1, 'Won', null, TODAY);
    expect(won[0]).toMatchObject({
      probability: 100,
      close_date: TODAY,
      previous_close_date: '2026-09-01',
    });
    expect(moveDeal(won, 1, 'Qualified', null, TODAY)[0]).toMatchObject({
      close_date: '2026-09-01',
      previous_close_date: null,
    });
  });
});

it('shows only the last 90 days of Won and Lost', () => {
  const closed = (['Won', 'Lost'] as const).flatMap((stage, i) => [
    deal(i * 10 + 1, { stage, close_date: '2026-03-17' }), // 90 days ago
    deal(i * 10 + 2, { stage, close_date: '2026-03-16' }),
  ]);
  expect(order(closed, 'Won')).toEqual([1]);
  expect(order(closed, 'Lost')).toEqual([11]);
});

it('puts the card back when saving fails', async () => {
  fakeBackend((method) => (method === 'POST' ? [500, { message: 'Disk full' }] : [200, deals]));
  const client = new QueryClient();
  client.setQueryData(['deals'], deals);
  const seen: number[][] = [];
  client.getQueryCache().subscribe(() => {
    const now = client.getQueryData<Deal[]>(['deals']);
    if (now) seen.push(order(now, 'New'));
  });
  let move!: ReturnType<typeof useMoveDeal>;
  function Probe() {
    move = useMoveDeal();
    return null;
  }
  render(
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  );

  act(() => move({ id: 3, stage: 'New', afterId: null }));
  expect(order(client.getQueryData(['deals'])!, 'New')).toEqual([3, 1, 2]);
  await waitFor(() => expect(order(client.getQueryData(['deals'])!, 'New')).toEqual([1, 2, 3]));
  expect(seen).toContainEqual([3, 1, 2]);
});

it('puts cards back where they were saved when two quick moves fail', async () => {
  // The backend is down, so the list can't be fetched again either.
  fakeBackend(() => [500, { message: 'Disk full' }]);
  const client = new QueryClient();
  client.setQueryData(['deals'], deals);
  let move!: ReturnType<typeof useMoveDeal>;
  function Probe() {
    move = useMoveDeal();
    return null;
  }
  render(
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  );

  act(() => {
    move({ id: 3, stage: 'New', afterId: null });
    move({ id: 2, stage: 'New', afterId: null });
  });
  await waitFor(() => expect(client.isMutating()).toBe(0));
  expect(order(client.getQueryData(['deals'])!, 'New')).toEqual([1, 2, 3]);
});
