import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useOrganizations, type Organization } from '../api';
import { DataTable, type Column } from '../components/DataTable';
import { DeleteDialog, organizationWarning } from '../components/DeleteDialog';
import { OrganizationForm } from '../components/OrganizationForm';
import { Empty, Load, PageTitle } from '../components/PageState';
import { wholeMoney } from '../format';

const COLUMNS: Column<Organization>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (o) => o.name,
    cell: (o) => (
      <Link to={`/organizations/${o.id}`} className="link">
        {o.name}
      </Link>
    ),
  },
  { id: 'industry', header: 'Industry', value: (o) => o.industry },
  {
    id: 'website',
    header: 'Website',
    value: (o) => o.website,
    cell: (o) =>
      o.website && (
        <a href={o.website} target="_blank" rel="noreferrer" className="hover:underline">
          {o.website.replace(/^https?:\/\//i, '')}
        </a>
      ),
  },
  { id: 'contacts', header: 'Contacts', numeric: true, value: (o) => o.contact_count },
  { id: 'open', header: 'Open deals', numeric: true, value: (o) => o.open_deal_count },
  {
    id: 'value',
    header: 'Open value',
    numeric: true,
    value: (o) => o.open_value_cents,
    cell: (o) => wholeMoney(o.open_value_cents),
  },
];

export function Organizations() {
  const query = useOrganizations();
  const [editing, setEditing] = useState<Organization | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);
  const add = (
    <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
      <Plus size={16} aria-hidden /> Add organization
    </button>
  );

  return (
    <>
      <div className="mb-6">
        <PageTitle>Organizations</PageTitle>
      </div>
      <Load query={query}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={COLUMNS}
            nameOf={(o) => o.name}
            onEdit={setEditing}
            onDelete={setDeleting}
            addButton={add}
            empty={
              <Empty
                title="No organizations yet"
                hint="Add the first company you do business with."
              />
            }
          />
        )}
      </Load>
      {editing && (
        <OrganizationForm
          organization={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <DeleteDialog
          kind="organizations"
          id={deleting.id}
          name={deleting.name}
          warning={organizationWarning(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
