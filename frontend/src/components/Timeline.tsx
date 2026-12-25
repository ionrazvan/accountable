/** A contact's or deal's history, newest first (A2 to A4). */
import { ArrowRightLeft, FileText, Mail, Pencil, Phone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useSave, type Activity, type ActivityType } from '../api';
import { formatDate, formatTime, isOverdue } from '../format';
import { ActivityForm } from './ActivityForm';
import { OverdueBadge } from './Badge';
import { DeleteDialog } from './DeleteDialog';
import { Empty } from './PageState';
import { notify } from './Toast';

const ICONS: Record<ActivityType, typeof Phone> = {
  Note: FileText,
  Call: Phone,
  Email: Mail,
  'Stage change': ArrowRightLeft,
};

export function ActivityIcon({ type }: { type: ActivityType }) {
  const Icon = ICONS[type];
  const color = type === 'Stage change' ? 'bg-green text-midnight' : 'bg-page';
  return (
    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${color}`}>
      <Icon size={15} aria-label={type} />
    </span>
  );
}

/** Marks a follow-up done, or undoes it. */
export function useSetDone() {
  const save = useSave('activities');
  const setDone = (id: number, done: boolean) =>
    save.mutate(
      { id, data: { done } },
      {
        onError: (error) =>
          notify(`The follow-up couldn't be saved. ${error.message}`, () => setDone(id, done)),
      },
    );
  return setDone;
}

export function Timeline({ items, showDeal }: { items: Activity[]; showDeal?: boolean }) {
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const setDone = useSetDone();

  if (items.length === 0)
    return <Empty title="No activity yet" hint="Log a note, call or email above." />;
  return (
    <>
      <ol className="flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3">
            <ActivityIcon type={item.type} />
            <div className="min-w-0 flex-1">
              <p className="text-sm break-words whitespace-pre-line">{item.description}</p>
              <p className="text-muted mt-0.5 text-xs">
                <time dateTime={item.happened_at} className="font-mono">
                  {formatTime(item.happened_at)}
                </time>
                {showDeal && item.deal_id && (
                  <>
                    {' '}
                    ·{' '}
                    <Link to={`/deals/${item.deal_id}`} className="link">
                      {item.deal_name}
                    </Link>
                  </>
                )}
              </p>
              {item.follow_up_date && (
                <div className="mt-1.5 flex items-center gap-3 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={item.done}
                      onChange={(e) => setDone(item.id, e.target.checked)}
                    />
                    Mark as done
                  </label>
                  <span className="text-muted">
                    Follow up <span className="font-mono">{formatDate(item.follow_up_date)}</span>
                  </span>
                  {isOverdue(item) && <OverdueBadge />}
                </div>
              )}
            </div>
            {item.type !== 'Stage change' && (
              <div className="shrink-0">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Edit ${item.description}`}
                  onClick={() => setEditing(item)}
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Delete ${item.description}`}
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {editing && <ActivityForm activity={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteDialog
          kind="activities"
          id={deleting.id}
          name={`this ${deleting.type.toLowerCase()}`}
          warning={
            deleting.follow_up_date
              ? 'Its follow-up will be deleted too.'
              : "It can't be brought back."
          }
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
