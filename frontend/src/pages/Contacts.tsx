import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { STATUSES, useContacts, type Contact } from '../api';
import { StatusBadge } from '../components/Badge';
import { ContactForm } from '../components/ContactForm';
import { DataTable, useViewParams, type Column } from '../components/DataTable';
import { contactWarning, DeleteDialog } from '../components/DeleteDialog';
import { Empty, Load, PageTitle } from '../components/PageState';

const COLUMNS: Column<Contact>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (c) => c.name,
    cell: (c) => (
      <Link to={`/contacts/${c.id}`} className="link">
        {c.name}
      </Link>
    ),
  },
  { id: 'title', header: 'Job title', value: (c) => c.job_title },
  {
    id: 'organization',
    header: 'Organization',
    value: (c) => c.organization_name,
    cell: (c) =>
      c.organization_id && (
        <Link to={`/organizations/${c.organization_id}`} className="hover:underline">
          {c.organization_name}
        </Link>
      ),
  },
  { id: 'email', header: 'Email', value: (c) => c.email },
  {
    id: 'phone',
    header: 'Phone',
    value: (c) => c.phone,
    cell: (c) => <span className="whitespace-nowrap">{c.phone}</span>,
  },
  {
    id: 'status',
    header: 'Status',
    value: (c) => c.status,
    cell: (c) => <StatusBadge status={c.status} />,
  },
];
const LABELS = { Lead: 'Leads', Qualified: 'Qualified', Customer: 'Customers' };

function StatusFilter({ contacts }: { contacts: Contact[] }) {
  const [params, setView] = useViewParams();
  const chosen = params.get('status') ?? '';
  return (
    <div role="group" aria-label="Status" className="bg-page flex gap-1 rounded-xl p-1">
      {['', ...STATUSES].map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={chosen === status}
          onClick={() => setView({ status, page: '' })}
          className="aria-pressed:bg-midnight rounded-lg px-3 py-1.5 text-sm font-semibold aria-pressed:text-white"
        >
          {status ? LABELS[status as Contact['status']] : 'All'}{' '}
          <span className="font-mono text-xs">
            {status ? contacts.filter((c) => c.status === status).length : contacts.length}
          </span>
        </button>
      ))}
    </div>
  );
}

export function Contacts() {
  const query = useContacts();
  const [params] = useViewParams();
  const status = params.get('status');
  const [editing, setEditing] = useState<Contact | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const add = (
    <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
      <Plus size={16} aria-hidden /> Add contact
    </button>
  );

  return (
    <>
      <div className="mb-6">
        <PageTitle>Contacts</PageTitle>
      </div>
      <Load query={query}>
        {(contacts) => (
          <FilteredTable
            contacts={contacts}
            status={status}
            add={add}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        )}
      </Load>
      {editing && (
        <ContactForm
          contact={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <DeleteDialog
          kind="contacts"
          id={deleting.id}
          name={deleting.name}
          warning={contactWarning(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

interface TableProps {
  contacts: Contact[];
  status: string | null;
  add: React.ReactNode;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}

function FilteredTable({ contacts, status, add, onEdit, onDelete }: TableProps) {
  const rows = useMemo(
    () => (status ? contacts.filter((c) => c.status === status) : contacts),
    [contacts, status],
  );
  const empty =
    contacts.length === 0 ? (
      <Empty title="No contacts yet" hint="Add the first person you deal with." />
    ) : (
      <Empty title="No contacts with this status" />
    );
  return (
    <DataTable
      rows={rows}
      columns={COLUMNS}
      nameOf={(c) => c.name}
      onEdit={onEdit}
      onDelete={onDelete}
      filters={<StatusFilter contacts={contacts} />}
      addButton={add}
      empty={empty}
    />
  );
}
