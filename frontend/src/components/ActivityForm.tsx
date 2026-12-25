/** Logging a note, call or email (A1), and editing one. */
import { useState, type FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { ApiError, useSave, type Activity, type ActivityType } from '../api';
import { toLocalInput } from '../format';
import { Field, FormDialog, submitOnEnter } from './FormDialog';
import { changedFields } from './useRecordForm';

const TYPES: ActivityType[] = ['Note', 'Call', 'Email'];

interface Props {
  contactId?: number;
  dealId?: number;
  /** Given when editing, which happens in a dialog. */
  activity?: Activity;
  onClose?: () => void;
}

const startingValues = (activity: Activity | undefined, now: string) => ({
  type: activity?.type ?? ('Note' as ActivityType),
  description: activity?.description ?? '',
  happened_at: activity ? toLocalInput(new Date(activity.happened_at)) : now,
  follow_up_date: activity?.follow_up_date ?? '',
});

export function ActivityForm({ contactId, dealId, activity, onClose }: Props) {
  // The time the field starts at. While it still shows this, no time has been typed.
  const [now, setNow] = useState(() => toLocalInput(new Date()));
  const initial = startingValues(activity, now);
  const form = useForm({ defaultValues: initial });
  const save = useSave('activities');
  const errors = form.formState.errors;
  const values = useWatch({ control: form.control });
  const dirty = Object.keys(changedFields(initial, values)).length > 0;

  const send = form.handleSubmit((values) => {
    // A time left as it was isn't sent: a new activity then happens now.
    const { happened_at, follow_up_date, ...rest } = values;
    const data = {
      ...rest,
      follow_up_date: follow_up_date || null,
      ...(happened_at && happened_at !== initial.happened_at
        ? { happened_at: new Date(happened_at).toISOString() }
        : {}),
    };
    const body = activity
      ? changedFields({ ...initial, follow_up_date: initial.follow_up_date || null }, data)
      : { ...data, contact_id: contactId ?? null, deal_id: dealId ?? null };
    save.mutate(
      { id: activity?.id, data: body },
      {
        onSuccess: () => {
          if (onClose) onClose();
          else {
            const next = toLocalInput(new Date());
            setNow(next);
            form.reset({ ...initial, happened_at: next });
          }
        },
        onError: (error) => {
          if (!(error instanceof ApiError)) return;
          for (const [field, message] of Object.entries(error.errors)) {
            form.setError(field as keyof typeof initial, { message });
          }
        },
      },
    );
  });
  // As in useRecordForm: a problem the backend found must not block the next try.
  const submit = (event: FormEvent) => {
    form.clearErrors();
    return send(event);
  };
  const error = save.error ? `${save.error.message} What you typed is still here.` : undefined;

  const fields = (
    <>
      <Field label="Type">
        {(props) => (
          <select {...props} {...form.register('type')} className="field">
            {TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        )}
      </Field>
      <Field label="When" error={errors.happened_at?.message}>
        {(props) => (
          <input
            {...props}
            type="datetime-local"
            className="field font-mono"
            {...form.register('happened_at', {
              validate: (v) =>
                !v ||
                v === initial.happened_at ||
                new Date(v) <= new Date() ||
                "This can't be in the future",
            })}
          />
        )}
      </Field>
      <Field label="Description" wide error={errors.description?.message}>
        {(props) => (
          <textarea
            {...props}
            rows={2}
            className="field"
            onKeyDown={submitOnEnter}
            {...form.register('description', {
              validate: (v) => !!v.trim() || 'Enter a description',
            })}
          />
        )}
      </Field>
      <Field label="Follow up on (optional)" error={errors.follow_up_date?.message}>
        {(props) => (
          <input
            {...props}
            type="date"
            className="field font-mono"
            {...form.register('follow_up_date')}
          />
        )}
      </Field>
    </>
  );

  if (activity && onClose) {
    return (
      <FormDialog
        title="Edit activity"
        {...{ dirty, error, onClose }}
        saving={save.isPending}
        onSubmit={submit}
      >
        {fields}
      </FormDialog>
    );
  }
  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label="Log activity"
      className="grid grid-cols-2 gap-x-4 gap-y-3"
    >
      {fields}
      <div className="flex items-end justify-end">
        <button type="submit" className="btn btn-primary" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Log activity'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-raspberry-text col-span-2 text-sm font-semibold">
          {error}
        </p>
      )}
    </form>
  );
}
