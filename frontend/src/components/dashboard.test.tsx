import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { activity, fakeBackend, renderApp } from '../test-utils';
import { FollowUps, RecentActivity } from './DashboardLists';
import { Funnel, funnelWidths } from './Funnel';

const due = (count: number) =>
  Array.from({ length: count }, (_, i) => activity(i + 1, { follow_up_date: '2026-01-01' }));

it('shows the first 8 follow-ups, then the rest with "Show all"', async () => {
  fakeBackend(() => [200, {}]);
  renderApp(<FollowUps items={due(11)} />);
  expect(screen.getAllByRole('checkbox')).toHaveLength(8);
  await userEvent.click(screen.getByRole('button', { name: 'Show all 11' }));
  expect(screen.getAllByRole('checkbox')).toHaveLength(11);
});

it('lists the latest activities, each linking to its contact or deal', () => {
  const items = [
    activity(1, { deal_id: 4, contact_id: null, deal_name: 'Refit' }),
    ...due(9).map((a) => ({ ...a, id: a.id + 1 })),
  ];
  renderApp(<RecentActivity items={items} />);
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(10);
  expect(links[0]).toHaveAttribute('href', '/deals/4');
  expect(links[1]).toHaveAttribute('href', '/contacts/1');
});

it('sizes the funnel by value, never below the minimum', () => {
  expect(funnelWidths([1000, 800, 500, 10, 0], 400, 130)).toEqual([400, 320, 200, 130, 130]);
  expect(funnelWidths([0, 0, 0, 0, 0], 400, 130)).toEqual([130, 130, 130, 130, 130]);
});

it('draws every stage at $0', () => {
  const stages = (['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'] as const).map((stage) => ({
    stage,
    value_cents: 0,
    count: 0,
  }));
  const { container } = render(<Funnel stages={stages} />);
  expect(screen.getAllByText('$0')).toHaveLength(5);
  expect(container.innerHTML).not.toContain('NaN');
});
