import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import type { Contact, Organization } from '../api';
import { deal, fakeBackend, renderApp } from '../test-utils';
import { ActivityForm } from './ActivityForm';
import { DealForm } from './DealForm';
import { OrganizationForm } from './OrganizationForm';

const organization: Organization = {
  id: 1,
  name: 'Northwind',
  website: '',
  industry: 'Food',
  notes: '',
  contact_count: 0,
  deal_count: 0,
  open_deal_count: 0,
  open_value_cents: 0,
};
const contact = (id: number, name: string, organization_id: number): Contact => ({
  id,
  name,
  email: '',
  phone: '',
  job_title: '',
  organization_id,
  organization_name: null,
  status: 'Lead',
  deal_count: 0,
  activity_count: 0,
});
const lists = (method: string, path: string): [number, unknown] => {
  if (method !== 'GET') return [200, {}];
  if (path === 'organizations')
    return [200, [organization, { ...organization, id: 2, name: 'Calder' }]];
  return [200, [contact(1, 'Priya Nair', 1)]];
};
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));
const type = (label: string, text: string) => userEvent.type(screen.getByLabelText(label), text);

it('requires a name, saying so beside the field', async () => {
  const backend = fakeBackend(lists);
  renderApp(<OrganizationForm onClose={() => {}} />);
  await save();
  expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter a name');
  expect(backend.saves()).toHaveLength(0);
});

it('shows the backend’s problem beside its field and keeps what was typed', async () => {
  fakeBackend(() => [
    422,
    { message: 'Please check the highlighted fields.', errors: { website: 'Enter a web address' } },
  ]);
  const close = vi.fn();
  renderApp(<OrganizationForm onClose={close} />);
  await type('Name', 'Acme');
  await type('Website', 'nope');
  await save();
  await waitFor(() =>
    expect(screen.getByLabelText('Website')).toHaveAccessibleDescription('Enter a web address'),
  );
  expect(screen.getByLabelText('Name')).toHaveValue('Acme');
  expect(screen.getByLabelText('Website')).toHaveValue('nope');
  expect(close).not.toHaveBeenCalled();
});

it('keeps what was typed when saving fails, and can try again', async () => {
  let fail = true;
  const backend = fakeBackend(() => (fail ? [500, { message: 'The disk is full.' }] : [201, {}]));
  const close = vi.fn();
  renderApp(<OrganizationForm onClose={close} />);
  await type('Name', 'Acme');
  await save();
  expect(await screen.findByRole('alert')).toHaveTextContent('The disk is full.');
  expect(screen.getByLabelText('Name')).toHaveValue('Acme');
  fail = false;
  await save();
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(backend.saves()).toHaveLength(2);
});

it('asks before closing with changes, but not without', async () => {
  fakeBackend(lists);
  const close = vi.fn();
  renderApp(<OrganizationForm organization={organization} onClose={close} />);
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(close).toHaveBeenCalledTimes(1);

  await type('Industry', ' and drink');
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('alertdialog')).toHaveTextContent('Discard your changes?');
  await userEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
  expect(close).toHaveBeenCalledTimes(1);
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
  expect(close).toHaveBeenCalledTimes(2);
});

it('sends only the changed fields', async () => {
  const backend = fakeBackend(lists);
  renderApp(<OrganizationForm organization={organization} onClose={() => {}} />);
  await type('Notes', 'Call first');
  await save();
  await waitFor(() =>
    expect(backend.saves()).toEqual([
      { method: 'PATCH', path: 'organizations/1', body: { notes: 'Call first' } },
    ]),
  );
});

it('leaves what a stage change fills in to the backend', async () => {
  const backend = fakeBackend(lists);
  renderApp(
    <DealForm
      deal={deal(7, { stage: 'Proposal', probability: 30, close_date: '2026-09-01' })}
      onClose={() => {}}
    />,
  );
  await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Won');
  expect(screen.getByLabelText('Probability (%)')).toHaveValue('100');
  expect(screen.getByLabelText('Closed on')).not.toHaveValue('2026-09-01');
  await save();
  await waitFor(() => expect(backend.saves()[0]?.body).toEqual({ stage: 'Won' }));
});

it('sends a probability typed in with a stage change', async () => {
  const backend = fakeBackend(lists);
  renderApp(<DealForm deal={deal(7)} onClose={() => {}} />);
  await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Proposal');
  await userEvent.clear(screen.getByLabelText('Probability (%)'));
  await type('Probability (%)', '45');
  await save();
  await waitFor(() =>
    expect(backend.saves()[0]?.body).toEqual({ stage: 'Proposal', probability: 45 }),
  );
});

async function choose(field: string, name: string) {
  await userEvent.click(screen.getByLabelText(field));
  await userEvent.click(await screen.findByRole('option', { name: new RegExp(name) }));
}

it('fills in an empty organization from the main contact', async () => {
  fakeBackend(lists);
  renderApp(<DealForm onClose={() => {}} />);
  await choose('Main contact', 'Priya');
  expect(screen.getByLabelText('Organization')).toHaveTextContent('Northwind');
});

it('leaves a chosen organization alone', async () => {
  fakeBackend(lists);
  renderApp(<DealForm organizationId={2} onClose={() => {}} />);
  await choose('Main contact', 'Priya');
  expect(screen.getByLabelText('Organization')).toHaveTextContent('Calder');
});

it('offers to add a name only when it is not there already', async () => {
  fakeBackend(lists);
  renderApp(<DealForm onClose={() => {}} />);
  await userEvent.click(screen.getByLabelText('Organization'));
  const search = screen.getByPlaceholderText('Type to search');
  await screen.findByRole('option', { name: 'Calder' });
  await userEvent.type(search, 'north');
  expect(screen.getByRole('option', { name: 'Add north' })).toBeInTheDocument();
  await userEvent.clear(search);
  await userEvent.type(search, 'NORTHWIND ');
  const list = screen.getByRole('listbox');
  expect(within(list).getByRole('option', { name: 'Northwind' })).toBeInTheDocument();
  expect(within(list).queryByRole('option', { name: /^Add/ })).not.toBeInTheDocument();
});

it('sends a probability and date typed back to their old values with a stage change', async () => {
  const backend = fakeBackend(lists);
  renderApp(<DealForm deal={deal(7, { close_date: '2026-09-01' })} onClose={() => {}} />);
  await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Won');
  fireEvent.change(screen.getByLabelText('Closed on'), { target: { value: '2026-09-01' } });
  await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Proposal');
  await userEvent.clear(screen.getByLabelText('Probability (%)'));
  await type('Probability (%)', '5');
  await save();
  await waitFor(() =>
    expect(backend.saves()[0]?.body).toEqual({
      stage: 'Proposal',
      probability: 5,
      close_date: '2026-09-01',
    }),
  );
});

it('logs each activity as happening now unless a time is typed', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const backend = fakeBackend(lists);
  renderApp(<ActivityForm dealId={7} />);
  for (const [done, text] of ['first', 'second'].entries()) {
    vi.setSystemTime(Date.now() + 5 * 60_000);
    await type('Description', text);
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }));
    await waitFor(() => expect(screen.getByLabelText('Description')).toHaveValue(''));
    expect(backend.saves()[done].body).not.toHaveProperty('happened_at');
  }
  vi.useRealTimers();
});

it('saves again once a value the server refused is corrected', async () => {
  let refuse = true;
  const backend = fakeBackend((method) => {
    if (method === 'GET') return [200, []];
    return refuse
      ? [
          422,
          { message: 'Please check the highlighted fields.', errors: { value_cents: 'Too large' } },
        ]
      : [201, {}];
  });
  renderApp(<DealForm onClose={() => {}} />);
  await type('Name', 'Big one');
  await save();
  await screen.findByText('Too large');
  refuse = false;
  await save();
  await waitFor(() => expect(backend.saves()).toHaveLength(2));
});
