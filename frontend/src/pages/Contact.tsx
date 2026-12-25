import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useContact, type ContactDetail } from '../api';
import { ActivityForm } from '../components/ActivityForm';
import { LateBadge, StageBadge, StatusBadge } from '../components/Badge';
import { ContactForm } from '../components/ContactForm';
import { contactWarning, DeleteDialog } from '../components/DeleteDialog';
import { Empty, Load } from '../components/PageState';
import { Details, RecordHeader } from '../components/Record';
import { Timeline } from '../components/Timeline';
import { isLate, money } from '../format';

export function Contact() {
  const id = Number(useParams().id);
  return <Load query={useContact(id)}>{(contact) => <Page key={id} contact={contact} />}</Load>;
}

function Page({ contact }: { contact: ContactDetail }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      <RecordHeader
        name={contact.name}
        badges={<StatusBadge status={contact.status} />}
        onEdit={() => setOpen('edit')}
        onDelete={() => setOpen('delete')}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-4">
        <div className="flex flex-col gap-4">
          <section aria-label="Details" className="panel">
            <h2 className="mb-4 text-lg font-bold">Details</h2>
            <Details
              items={[
                [
                  'Organization',
                  contact.organization_id && (
                    <Link to={`/organizations/${contact.organization_id}`} className="link">
                      {contact.organization_name}
                    </Link>
                  ),
                ],
                ['Job title', contact.job_title],
                [
                  'Email',
                  contact.email && (
                    <a href={`mailto:${contact.email}`} className="link">
                      {contact.email}
                    </a>
                  ),
                ],
                ['Phone', contact.phone],
              ]}
            />
          </section>
          <section aria-label="Deals" className="panel">
            <h2 className="mb-3 text-lg font-bold">Deals</h2>
            {contact.deals.length === 0 && (
              <Empty title="No deals yet" hint="Choose this person as a deal's main contact.">
                <Link to="/deals" className="link">
                  Go to deals
                </Link>
              </Empty>
            )}
            <ul className="flex flex-col gap-2.5">
              {contact.deals.map((d) => (
                <li key={d.id} className="flex items-center gap-3 text-sm">
                  <Link to={`/deals/${d.id}`} className="link">
                    {d.name}
                  </Link>
                  {isLate(d) && <LateBadge />}
                  <span className="ml-auto font-mono">{money(d.value_cents)}</span>
                  <StageBadge stage={d.stage} />
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <section aria-label="Log activity" className="panel">
            <h2 className="mb-4 text-lg font-bold">Log activity</h2>
            <ActivityForm contactId={contact.id} />
          </section>
          <section aria-label="Timeline" className="panel">
            <h2 className="mb-4 text-lg font-bold">Timeline</h2>
            <Timeline items={contact.timeline} showDeal />
          </section>
        </div>
      </div>
      {open === 'edit' && <ContactForm contact={contact} onClose={close} />}
      {open === 'delete' && (
        <DeleteDialog
          kind="contacts"
          id={contact.id}
          name={contact.name}
          warning={contactWarning(contact)}
          onClose={close}
          onDeleted={() => navigate('/contacts')}
        />
      )}
    </>
  );
}
