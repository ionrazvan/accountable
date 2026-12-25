import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Contact, Dashboard, Organization } from '../api';
import { App } from '../App';
import { addDays, today } from '../format';
import { STAGES } from '../stages';
import { activity, currentAddress, deal, fakeBackend, renderApp } from '../test-utils';

const northwind: Organization = {
  id: 1,
  name: 'Northwind',
  website: 'https://northwind.example.com',
  industry: 'Food',
  notes: '',
  contact_count: 1,
  deal_count: 2,
  open_deal_count: 1,
  open_value_cents: 250_000,
};
const priya: Contact = {
  id: 1,
  name: 'Priya Nair',
  email: 'priya@example.com',
  phone: '555 0100',
  job_title: 'Owner',
  organization_id: 1,
  organization_name: 'Northwind',
  status: 'Lead',
  deal_count: 1,
  activity_count: 2,
};
const tom: Contact = { ...priya, id: 2, name: 'Tom Okafor', status: 'Customer', deal_count: 0 };
const refit = deal(1, {
  name: 'Kitchen refit',
  organization_id: 1,
  organization_name: 'Northwind',
  contact_id: 1,
  contact_name: 'Priya Nair',
  value_cents: 250_000,
  close_date: addDays(today(), -3),
});
const timeline = [
  activity(1, { description: 'Sent the quote', follow_up_date: '2026-01-02', deal_id: 1 }),
  activity(2, { description: 'Moved from New to Proposal', type: 'Stage change' }),
];
const month = (name: string, count: number) => ({ month: name, count, value_cents: count * 1000 });
const dashboard: Dashboard = {
  deal_count: 1,
  won_this_month: month('2026-02', 2),
  won_last_month: month('2026-01', 1),
  open: { value_cents: 250_000, count: 1 },
  expected_cents: 12_500,
  follow_ups_due: { overdue: 1, today: 0 },
  months: [month('2026-01', 1), month('2026-02', 2)],
  funnel: STAGES.slice(0, 5).map((stage) => ({ stage, value_cents: 1000, count: 1 })),
  follow_ups: [timeline[0]],
  recent: timeline,
};

const RECORDS: Record<string, unknown> = {
  organizations: [northwind],
  'organizations/1': { ...northwind, contacts: [priya], deals: [refit] },
  contacts: [priya, tom],
  'contacts/1': { ...priya, deals: [refit], timeline },
  deals: [refit],
  'deals/1': { ...refit, timeline },
  dashboard,
};

/** Opens the whole app at an address, over a backend holding these records. */
function open(at: string, records = RECORDS) {
  const backend = fakeBackend((method, path) => {
    if (method !== 'GET') return [200, {}];
    return path in records ? [200, records[path]] : [404, { message: 'This is gone.' }];
  });
  renderApp(<App />, at);
  return backend;
}
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

beforeEach(() => {
  vi.stubGlobal('scrollTo', () => {});
});

describe.each([
  ['/organizations', 'Northwind', 'Add organization', 'Edit organization'],
  ['/contacts', 'Priya Nair', 'Add contact', 'Edit contact'],
  ['/deals', 'Kitchen refit', 'Add deal', 'Edit deal'],
])('the list at %s', (address, name, add, edit) => {
  it('links to each record, and adds and edits in a dialog', async () => {
    open(address);
    expect(await screen.findByRole('link', { name })).toHaveAttribute('href', `${address}/1`);
    await click(add);
    expect(screen.getByRole('dialog', { name: add })).toBeInTheDocument();
    await click('Cancel');
    await click(`Edit ${name}`);
    expect(within(screen.getByRole('dialog', { name: edit })).getByLabelText('Name')).toHaveValue(
      name,
    );
  });

  it('asks before deleting', async () => {
    const backend = open(address);
    await screen.findByRole('link', { name });
    await click(`Delete ${name}`);
    expect(screen.getByRole('alertdialog', { name: `Delete ${name}?` })).toBeInTheDocument();
    expect(backend.saves()).toHaveLength(0);
    await click('Delete');
    await waitFor(() =>
      expect(backend.saves()).toMatchObject([{ method: 'DELETE', path: `${address.slice(1)}/1` }]),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
});

it('says what deleting does to the linked records', async () => {
  open('/contacts');
  await screen.findByRole('link', { name: 'Priya Nair' });
  await click('Delete Priya Nair');
  expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
    'Their 1 deal will be kept, with no main contact. Its 2 activities will be deleted.',
  );
});

it('filters contacts by status', async () => {
  open('/contacts');
  await userEvent.click(await screen.findByRole('button', { name: /^Customers/ }));
  expect(screen.getByRole('link', { name: 'Tom Okafor' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Priya Nair' })).not.toBeInTheDocument();
  expect(currentAddress()).toBe('/contacts?status=Customer');
});

it('adds a contact with a new organization', async () => {
  const backend = open('/contacts');
  await screen.findByRole('link', { name: 'Priya Nair' });
  await click('Add contact');
  const dialog = within(screen.getByRole('dialog'));
  await userEvent.type(dialog.getByLabelText('Name'), 'Hana');
  await userEvent.click(dialog.getByLabelText('Organization'));
  await userEvent.type(screen.getByPlaceholderText('Type to search'), 'Calder');
  await userEvent.click(screen.getByRole('option', { name: 'Add Calder' }));
  await click('Save');
  await waitFor(() =>
    expect(backend.saves()[0]?.body).toMatchObject({ name: 'Hana', organization_name: 'Calder' }),
  );
});

describe.each([
  ['/organizations/1', 'Northwind', '/organizations'],
  ['/contacts/1', 'Priya Nair', '/contacts'],
  ['/deals/1', 'Kitchen refit', '/deals'],
])('the record at %s', (address, name, list) => {
  it('can be edited', async () => {
    const backend = open(address);
    await heading(name);
    await click('Edit');
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText('Name'), ' 2');
    await click('Save');
    await waitFor(() =>
      expect(backend.saves()).toEqual([
        { method: 'PATCH', path: address.slice(1), body: { name: `${name} 2` } },
      ]),
    );
  });

  it('goes back to the list once deleted', async () => {
    open(address);
    await heading(name);
    await click('Delete');
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }),
    );
    await waitFor(() => expect(currentAddress()).toBe(list));
  });
});

it('shows a deal’s details, and that it is late', async () => {
  open('/deals/1');
  await heading('Kitchen refit');
  expect(screen.getByText('Late')).toBeInTheDocument();
  const details = within(screen.getByRole('region', { name: 'Details' }));
  expect(details.getByRole('link', { name: 'Northwind' })).toHaveAttribute(
    'href',
    '/organizations/1',
  );
  expect(details.getByText('$2,500')).toBeInTheDocument();
});

it('adds a contact or deal to the organization being viewed', async () => {
  open('/organizations/1');
  await heading('Northwind');
  for (const name of ['Add contact', 'Add deal']) {
    await click(name);
    expect(within(screen.getByRole('dialog')).getByLabelText('Organization')).toHaveTextContent(
      'Northwind',
    );
    await click('Cancel');
  }
});

describe('a timeline', () => {
  it('marks a follow-up done', async () => {
    const backend = open('/deals/1');
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark as done' }));
    await waitFor(() =>
      expect(backend.saves()).toEqual([
        { method: 'PATCH', path: 'activities/1', body: { done: true } },
      ]),
    );
  });

  it('edits and deletes an activity, but not a stage change', async () => {
    const backend = open('/contacts/1');
    await screen.findByText('Sent the quote');
    expect(screen.queryByRole('button', { name: /Moved from New/ })).not.toBeInTheDocument();

    await click('Edit Sent the quote');
    const description = within(screen.getByRole('dialog')).getByLabelText('Description');
    await userEvent.type(description, ' again{Enter}');
    await waitFor(() =>
      expect(backend.saves()[0]?.body).toEqual({ description: 'Sent the quote again' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await click('Delete Sent the quote');
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
      'Its follow-up will be deleted too.',
    );
  });

  it('starts a new line in a description with Shift+Enter', async () => {
    const backend = open('/contacts/1');
    const description = await screen.findByLabelText('Description');
    await userEvent.type(description, 'One{Shift>}{Enter}{/Shift}Two');
    expect(description).toHaveValue('One\nTwo');
    expect(backend.saves()).toHaveLength(0);
  });
});

it('offers to try again when a follow-up can’t be saved', async () => {
  let fail = true;
  const backend = fakeBackend((method, path) => {
    if (method === 'GET') return [200, RECORDS[path]];
    return fail ? [500, { message: 'The disk is full.' }] : [200, {}];
  });
  renderApp(<App />, '/deals/1');
  await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark as done' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The disk is full.');
  fail = false;
  await click('Try again');
  await waitFor(() => expect(backend.saves()).toHaveLength(2));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

describe('the dashboard', () => {
  it('sums up how sales are going', async () => {
    open('/');
    await heading('Dashboard');
    expect(
      screen.getByText('Two deals won so far in February, and one follow-up is due.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Open pipeline' })).toHaveTextContent('$2,500');
    expect(screen.getByRole('region', { name: 'Follow-ups due' })).toHaveTextContent('1 overdue');
  });

  it('says what to do first when there is nothing yet', async () => {
    open('/', {
      ...RECORDS,
      dashboard: { ...dashboard, deal_count: 0, follow_ups: [], recent: [] },
    });
    await screen.findByText('Add your first deal to see how sales are going.');
    expect(screen.getByText(/^No open follow-ups/)).toBeInTheDocument();
    expect(screen.getByText(/^No activity yet/)).toBeInTheDocument();
    await click('Add deal');
    expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument();
  });
});

describe('the pipeline', () => {
  it('puts each deal in its stage’s column, with totals', async () => {
    open('/pipeline', { ...RECORDS, deals: [refit, deal(2, { stage: 'Proposal' })] });
    await heading('Pipeline');
    const column = within(screen.getByRole('region', { name: 'New' }));
    expect(column.getByRole('heading', { name: 'Kitchen refit' })).toBeInTheDocument();
    expect(column.getByText('$125 expected')).toBeInTheDocument();
    expect(column.queryByRole('heading', { name: 'Deal 2' })).not.toBeInTheDocument();
  });

  it('opens a deal with a click or Enter', async () => {
    open('/pipeline');
    await userEvent.click(await screen.findByRole('button', { name: /Kitchen refit/ }));
    expect(currentAddress()).toBe('/deals/1');
    await userEvent.click(screen.getByRole('link', { name: 'Pipeline' }));
    (await screen.findByRole('button', { name: /Kitchen refit/ })).focus();
    await userEvent.keyboard('{Enter}');
    expect(currentAddress()).toBe('/deals/1');
  });

  it('adds a deal at a column’s stage', async () => {
    open('/pipeline', { ...RECORDS, deals: [] });
    await screen.findByText(/^No deals yet/);
    await click('Add deal to Proposal');
    expect(within(screen.getByRole('dialog')).getByLabelText('Stage')).toHaveValue('Proposal');
  });
});

it('says so when a record or page doesn’t exist', async () => {
  open('/deals/99');
  expect(await screen.findByText('This is gone.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Go to the dashboard' }));
  expect(currentAddress()).toBe('/');
});

it('says so when an address leads nowhere', () => {
  open('/nowhere');
  expect(screen.getByText("There's no page at this address")).toBeInTheDocument();
});

it('can load a page again after the backend fails', async () => {
  let fail = true;
  fakeBackend((_method, path) =>
    // A 4xx isn't retried by itself, so the message shows at once.
    fail ? [400, { message: 'Not now.' }] : [200, RECORDS[path]],
  );
  renderApp(<App />, '/organizations');
  expect(await screen.findByRole('alert')).toHaveTextContent('Not now.');
  fail = false;
  await click('Try again');
  expect(await screen.findByRole('link', { name: 'Northwind' })).toBeInTheDocument();
});

it('keeps the question open when a record can’t be deleted', async () => {
  fakeBackend((method, path) =>
    method === 'GET' ? [200, RECORDS[path]] : [500, { message: 'The disk is full.' }],
  );
  renderApp(<App />, '/deals');
  await screen.findByRole('link', { name: 'Kitchen refit' });
  await click('Delete Kitchen refit');
  await click('Delete');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    "It couldn't be deleted. The disk is full.",
  );
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
});

it('shows the backend’s problem with an activity beside its field', async () => {
  fakeBackend((method, path) =>
    method === 'GET'
      ? [200, RECORDS[path]]
      : [422, { message: 'Please check.', errors: { follow_up_date: 'Enter a real date' } }],
  );
  renderApp(<App />, '/deals/1');
  await userEvent.type(await screen.findByLabelText('Description'), 'Called{Enter}');
  await waitFor(() =>
    expect(screen.getByLabelText('Follow up on (optional)')).toHaveAccessibleDescription(
      'Enter a real date',
    ),
  );
  expect(screen.getByLabelText('Description')).toHaveValue('Called');
});
