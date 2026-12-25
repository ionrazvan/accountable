import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDeal, type DealDetail } from '../api';
import { ActivityForm } from '../components/ActivityForm';
import { LateBadge, StageBadge } from '../components/Badge';
import { DealForm } from '../components/DealForm';
import { dealWarning, DeleteDialog } from '../components/DeleteDialog';
import { Load } from '../components/PageState';
import { Details, RecordHeader } from '../components/Record';
import { Timeline } from '../components/Timeline';
import { formatDate, isLate, money } from '../format';
import { isOpen } from '../stages';

export function Deal() {
  const id = Number(useParams().id);
  return <Load query={useDeal(id)}>{(deal) => <Page key={id} deal={deal} />}</Load>;
}

function Page({ deal }: { deal: DealDetail }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      <RecordHeader
        name={deal.name}
        badges={
          <>
            <StageBadge stage={deal.stage} />
            {isLate(deal) && <LateBadge />}
          </>
        }
        onEdit={() => setOpen('edit')}
        onDelete={() => setOpen('delete')}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-4">
        <section aria-label="Details" className="panel">
          <h2 className="mb-4 text-lg font-bold">Details</h2>
          <Details
            items={[
              [
                'Organization',
                deal.organization_id && (
                  <Link to={`/organizations/${deal.organization_id}`} className="link">
                    {deal.organization_name}
                  </Link>
                ),
              ],
              [
                'Main contact',
                deal.contact_id && (
                  <Link to={`/contacts/${deal.contact_id}`} className="link">
                    {deal.contact_name}
                  </Link>
                ),
              ],
              ['Value', <span className="font-mono">{money(deal.value_cents)}</span>],
              ['Probability', <span className="font-mono">{deal.probability}%</span>],
              [
                isOpen(deal.stage) ? 'Expected close' : 'Closed on',
                deal.close_date && <span className="font-mono">{formatDate(deal.close_date)}</span>,
              ],
            ]}
          />
        </section>
        <div className="flex flex-col gap-4">
          <section aria-label="Log activity" className="panel">
            <h2 className="mb-4 text-lg font-bold">Log activity</h2>
            <ActivityForm dealId={deal.id} />
          </section>
          <section aria-label="Timeline" className="panel">
            <h2 className="mb-4 text-lg font-bold">Timeline</h2>
            <Timeline items={deal.timeline} />
          </section>
        </div>
      </div>
      {open === 'edit' && <DealForm deal={deal} onClose={close} />}
      {open === 'delete' && (
        <DeleteDialog
          kind="deals"
          id={deal.id}
          name={deal.name}
          warning={dealWarning(deal)}
          onClose={close}
          onDeleted={() => navigate('/deals')}
        />
      )}
    </>
  );
}
