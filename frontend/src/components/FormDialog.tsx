/** The dialog every record is added and edited in (C3). */
import { X } from 'lucide-react';
import { AlertDialog, Dialog } from 'radix-ui';
import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';

interface Props {
  title: string;
  dirty: boolean;
  saving: boolean;
  error?: string;
  submitLabel?: string;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
  children: ReactNode;
}

export const OVERLAY = 'bg-midnight/40 fixed inset-0 z-30';
export const BOX =
  'animate-pop fixed top-1/2 left-1/2 z-40 w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-2xl';

/** Enter saves from a text box too; Shift+Enter starts a new line. */
export function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }
}

export function FormDialog({
  title,
  dirty,
  saving,
  error,
  submitLabel = 'Save',
  onSubmit,
  onClose,
  children,
}: Props) {
  const [asking, setAsking] = useState(false);
  const close = () => (dirty ? setAsking(true) : onClose());

  return (
    <Dialog.Root open onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className={OVERLAY} />
        <Dialog.Content className={BOX} aria-describedby={undefined}>
          <Dialog.Title className="mb-5 text-xl font-bold">{title}</Dialog.Title>
          <form noValidate onSubmit={onSubmit}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</div>
            {error && (
              <p role="alert" className="text-raspberry-ink mt-4 text-sm font-semibold">
                {error}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={close}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : submitLabel}
              </button>
            </div>
          </form>
          <button
            type="button"
            aria-label="Close"
            className="icon-btn absolute top-5 right-5"
            onClick={close}
          >
            <X size={18} />
          </button>

          <AlertDialog.Root open={asking} onOpenChange={setAsking}>
            <AlertDialog.Portal>
              <AlertDialog.Overlay className="bg-midnight/40 fixed inset-0 z-40" />
              <AlertDialog.Content className={`${BOX} !z-50 !w-[420px]`}>
                <AlertDialog.Title className="text-lg font-bold">
                  Discard your changes?
                </AlertDialog.Title>
                <AlertDialog.Description className="text-muted mt-2 text-sm">
                  What you've typed hasn't been saved.
                </AlertDialog.Description>
                <div className="mt-6 flex justify-end gap-2">
                  <AlertDialog.Cancel className="btn btn-secondary">
                    Keep editing
                  </AlertDialog.Cancel>
                  <AlertDialog.Action className="btn btn-danger" onClick={onClose}>
                    Discard
                  </AlertDialog.Action>
                </div>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  wide?: boolean;
  children: (props: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  }) => ReactNode;
}

/** A label, its input and the problem with it, if any. */
export function Field({ label, error, wide, children }: FieldProps) {
  const id = useId();
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': !!error,
        'aria-describedby': error ? `${id}-error` : undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="text-raspberry-ink mt-1 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
