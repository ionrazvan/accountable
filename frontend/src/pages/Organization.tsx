import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useOrganization, type OrganizationDetail } from '../api';
import { LateBadge, StageBadge, StatusBadge } from '../components/Badge';
import { ContactForm } from '../components/ContactForm';
import { DealForm } from '../components/DealForm';
import { DeleteDialog, organizationWarning } from '../components/DeleteDialog';
import { OrganizationForm } from '../components/OrganizationForm';
import { Empty, Load } from '../components/PageState';
import { Details, RecordHeader } from '../components/Record';
import { isLate, money } from '../format';

export function Organization() {
  const id = Number(useParams().id);
  return (
    <Load query={useOrganization(id)}>
      {(organization) => <Page key={id} organization={organization} />}
    </Load>
  );
}

function Page({ organization }: { organization: OrganizationDetail }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState<'edit' | 'delete' | 'contact' | 'deal' | null>(null);
  const close = () => setOpen(null);
  const { website, contacts, deals } = organization;

  return (
    <>
      <RecordHeader
        name={organization.name}
        onEdit={() => setOpen('edit')}
        onDelete={() => setOpen('delete')}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-4">
        <section aria-label="Details" className="panel">
          <h2 className="mb-4 text-lg font-bold">Details</h2>
          <Details
            items={[
              [
                'Website',
                website && (
                  <a href={website} target="_blank" rel="noreferrer" className="link">
                    {website}
                  </a>
                ),
              ],
              ['Industry', organization.industry],
              ['Notes', organization.notes],
            ]}
          />
        </section>
        <div className="flex flex-col gap-4">
          <section aria-label="Contacts" className="panel">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Contacts</h2>
              <button type="button" className="btn btn-primary" onClick={() => setOpen('contact')}>
                <Plus size={16} aria-hidden /> Add contact
              </button>
            </div>
            {contacts.length === 0 && <Empty title="No contacts yet" />}
            <ul className="flex flex-col gap-2.5">
              {contacts.map((c) => (
                <li key={c.id} className="flex items-center gap-3 text-sm">
                  <Link to={`/contacts/${c.id}`} className="link">
                    {c.name}
                  </Link>
                  <span className="text-muted">{c.job_title}</span>
                  <span className="ml-auto">
                    <StatusBadge status={c.status} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Deals" className="panel">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Deals</h2>
              <button type="button" className="btn btn-primary" onClick={() => setOpen('deal')}>
                <Plus size={16} aria-hidden /> Add deal
              </button>
            </div>
            {deals.length === 0 && <Empty title="No deals yet" />}
            <ul className="flex flex-col gap-2.5">
              {deals.map((d) => (
                <li key={d.id} className="flex items-center gap-3 text-sm">
                  <Link to={`/deals/${d.id}`} className="link">
                    {d.name}
                  </Link>
                  {isLate(d) && <LateBadge />}
                  <span className="ml-auto font-mono">{money(d.value_cents)}</span>
                  <span className="w-24 text-right">
                    <StageBadge stage={d.stage} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      {open === 'edit' && <OrganizationForm organization={organization} onClose={close} />}
      {open === 'contact' && <ContactForm organizationId={organization.id} onClose={close} />}
      {open === 'deal' && <DealForm organizationId={organization.id} onClose={close} />}
      {open === 'delete' && (
        <DeleteDialog
          kind="organizations"
          id={organization.id}
          name={organization.name}
          warning={organizationWarning(organization)}
          onClose={close}
          onDeleted={() => navigate('/organizations')}
        />
      )}
    </>
  );
}
