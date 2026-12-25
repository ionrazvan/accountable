/** Deleting always asks first, saying what happens to the linked records (C4). */
import { AlertDialog } from 'radix-ui';
import { useRemove, type Contact, type Deal, type Kind, type Organization } from '../api';
import { plural } from '../format';
import { BOX, OVERLAY } from './FormDialog';

const parts = (...items: [number, string, string?][]) =>
  items
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => plural(count, one, many))
    .join(' and ');

export function organizationWarning(o: Organization) {
  const linked = parts([o.contact_count, 'contact'], [o.deal_count, 'deal']);
  return linked
    ? `Its ${linked} will be kept, with no organization.`
    : 'It has no contacts or deals.';
}

const activityWarning = (count: number) =>
  count
    ? `Its ${plural(count, 'activity', 'activities')} will be deleted.`
    : 'It has no activities.';

export function contactWarning(c: Contact) {
  const deals = c.deal_count
    ? `Their ${plural(c.deal_count, 'deal')} will be kept, with no main contact. `
    : '';
  return deals + activityWarning(c.activity_count);
}

export const dealWarning = (d: Deal) => activityWarning(d.activity_count);

interface Props {
  kind: Kind;
  id: number;
  name: string;
  warning: string;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteDialog({ kind, id, name, warning, onClose, onDeleted }: Props) {
  const remove = useRemove(kind);
  const run = () =>
    remove.mutate(id, {
      onSuccess: () => {
        onClose();
        onDeleted?.();
      },
    });

  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={OVERLAY} />
        <AlertDialog.Content className={`${BOX} !w-[440px]`}>
          <AlertDialog.Title className="text-lg font-bold break-words">
            Delete {name}?
          </AlertDialog.Title>
          <AlertDialog.Description className="text-muted mt-2 text-sm">
            {warning}
          </AlertDialog.Description>
          {remove.error && (
            <p role="alert" className="text-raspberry-text mt-3 text-sm font-semibold">
              It couldn't be deleted. {remove.error.message}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel className="btn btn-secondary">Cancel</AlertDialog.Cancel>
            <button
              type="button"
              className="btn btn-danger"
              disabled={remove.isPending}
              onClick={run}
            >
              {remove.error ? 'Try again' : 'Delete'}
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
