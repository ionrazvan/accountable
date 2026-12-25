import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useDeals, type Deal } from '../api';
import { LateBadge, StageBadge } from '../components/Badge';
import { DataTable, type Column } from '../components/DataTable';
import { DealForm } from '../components/DealForm';
import { dealWarning, DeleteDialog } from '../components/DeleteDialog';
import { Empty, Load, PageTitle } from '../components/PageState';
import { formatDate, isLate, money } from '../format';

const COLUMNS: Column<Deal>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (d) => d.name,
    cell: (d) => (
      <Link to={`/deals/${d.id}`} className="link">
        {d.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    header: 'Organization',
    value: (d) => d.organization_name,
    cell: (d) =>
      d.organization_id && (
        <Link to={`/organizations/${d.organization_id}`} className="hover:underline">
          {d.organization_name}
        </Link>
      ),
  },
  {
    id: 'contact',
    header: 'Main contact',
    value: (d) => d.contact_name,
    cell: (d) =>
      d.contact_id && (
        <Link to={`/contacts/${d.contact_id}`} className="hover:underline">
          {d.contact_name}
        </Link>
      ),
  },
  {
    id: 'stage',
    header: 'Stage',
    value: (d) => d.stage,
    cell: (d) => <StageBadge stage={d.stage} />,
  },
  {
    id: 'value',
    header: 'Value',
    numeric: true,
    value: (d) => d.value_cents,
    cell: (d) => money(d.value_cents),
  },
  {
    id: 'probability',
    header: 'Probability',
    numeric: true,
    value: (d) => d.probability,
    cell: (d) => `${d.probability}%`,
  },
  {
    // Sorted as a number (20260314) so that dates go in order and deals with none go first or last.
    id: 'close',
    header: 'Close date',
    numeric: true,
    value: (d) => Number(d.close_date?.replaceAll('-', '') ?? 0),
    cell: (d) => (
      <span className="inline-flex items-center gap-2">
        {isLate(d) && <LateBadge />}
        {formatDate(d.close_date)}
      </span>
    ),
  },
];

export function Deals() {
  const query = useDeals();
  const [editing, setEditing] = useState<Deal | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const add = (
    <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
      <Plus size={16} aria-hidden /> Add deal
    </button>
  );

  return (
    <>
      <div className="mb-6">
        <PageTitle>Deals</PageTitle>
      </div>
      <Load query={query}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={COLUMNS}
            nameOf={(d) => d.name}
            onEdit={setEditing}
            onDelete={setDeleting}
            addButton={add}
            empty={<Empty title="No deals yet" hint="Add your first potential sale." />}
          />
        )}
      </Load>
      {editing && (
        <DealForm deal={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
      )}
      {deleting && (
        <DeleteDialog
          kind="deals"
          id={deleting.id}
          name={deleting.name}
          warning={dealWarning(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
