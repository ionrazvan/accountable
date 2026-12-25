import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { currentAddress, renderApp } from '../test-utils';
import { DataTable, type Column } from './DataTable';

interface Row {
  id: number;
  name: string;
  city: string;
  size: number;
}
const COLUMNS: Column<Row>[] = [
  { id: 'name', header: 'Name', value: (r) => r.name },
  { id: 'city', header: 'City', value: (r) => r.city },
  { id: 'size', header: 'Size', numeric: true, value: (r) => r.size },
];
// The first row has no city, which must not stop the city column being searched.
const ROWS: Row[] = [
  { id: 1, name: 'beta', city: '', size: 5 },
  { id: 2, name: 'Alpha', city: 'York', size: 100 },
  { id: 3, name: 'gamma', city: 'Leeds', size: 20 },
];
const many = Array.from({ length: 120 }, (_, i) => ({
  id: i + 1,
  name: `Row ${String(i + 1).padStart(3, '0')}`,
  city: '',
  size: i,
}));

const show = (rows: Row[], at = '/') =>
  renderApp(
    <DataTable
      rows={rows}
      columns={COLUMNS}
      nameOf={(r) => r.name}
      onEdit={() => {}}
      onDelete={() => {}}
      addButton={null}
      empty={<p>Empty</p>}
    />,
    at,
  );
const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

it('searches any text column, ignoring case', async () => {
  show(ROWS);
  const search = screen.getByRole('searchbox');
  await userEvent.type(search, 'LEE');
  expect(names()).toEqual(['gamma']);
  await userEvent.clear(search);
  await userEvent.type(search, 'alp');
  expect(names()).toEqual(['Alpha']);
  await userEvent.clear(search);
  await userEvent.type(search, '100');
  expect(screen.getByText('Nothing matches')).toBeInTheDocument();
});

it('sorts both ways, with empty values last', async () => {
  show(ROWS);
  const city = screen.getByRole('button', { name: 'City' });
  await userEvent.click(city);
  expect(names()).toEqual(['gamma', 'Alpha', 'beta']);
  await userEvent.click(city);
  expect(names()).toEqual(['Alpha', 'gamma', 'beta']);
  await userEvent.click(screen.getByRole('button', { name: 'Size' }));
  expect(names()).toEqual(['beta', 'gamma', 'Alpha']);
  await userEvent.click(screen.getByRole('button', { name: 'Name' }));
  expect(names()).toEqual(['Alpha', 'beta', 'gamma']);
});

it('shows 50 rows a page', async () => {
  show(many);
  expect(names()).toHaveLength(50);
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(names()).toHaveLength(20);
  expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();
});

it('keeps the view in the address and restores it', async () => {
  const first = show(many);
  await userEvent.click(screen.getByRole('button', { name: 'Name' }));
  await userEvent.click(screen.getByRole('button', { name: 'Name' }));
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await userEvent.type(screen.getByRole('searchbox'), 'row');
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(currentAddress()).toBe('/?sort=name&dir=desc&q=row&page=2');
  first.unmount();

  show(many, '/?sort=name&dir=desc&q=row&page=2');
  expect(screen.getByRole('searchbox')).toHaveValue('row');
  expect(names()[0]).toBe('Row 070');
});

it('goes back a page when the last one empties', async () => {
  show(many.slice(0, 50), '/?page=2');
  expect(await screen.findByText('Row 001')).toBeInTheDocument();
});
