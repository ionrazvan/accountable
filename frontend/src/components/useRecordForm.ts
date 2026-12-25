/** What the record forms share: sending only what changed, and showing what the backend refuses. */
import type { FormEvent } from 'react';
import {
  useForm,
  useWatch,
  type DefaultValues,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { ApiError, useSave, type Kind } from '../api';

export function changedFields(before: object, after: object): Record<string, unknown> {
  const old = before as Record<string, unknown>;
  return Object.fromEntries(Object.entries(after).filter(([key, value]) => value !== old[key]));
}

interface Options<T> {
  kind: Kind;
  id?: number;
  initial: T;
  /** The values as the backend takes them. */
  toData: (values: T) => object;
  onSaved: () => void;
  /** What an edit sends, if it isn't just the fields that differ. */
  toChanges?: (before: object, after: object) => Record<string, unknown>;
}

export function useRecordForm<T extends FieldValues>({
  kind,
  id,
  initial,
  toData,
  onSaved,
  toChanges = changedFields,
}: Options<T>) {
  const form = useForm<T>({ defaultValues: initial as DefaultValues<T> });
  const save = useSave(kind);
  const values = useWatch({ control: form.control }) as T;
  const dirty = Object.keys(changedFields(initial, values)).length > 0;

  const send = form.handleSubmit((current) => {
    const data = id === undefined ? toData(current) : toChanges(toData(initial), toData(current));
    if (id !== undefined && Object.keys(data).length === 0) return onSaved();
    save.mutate(
      { id, data },
      {
        onSuccess: onSaved,
        onError: (error) => {
          if (!(error instanceof ApiError)) return;
          for (const [field, message] of Object.entries(error.errors)) {
            form.setError(field as Path<T>, { message }, { shouldFocus: true });
          }
        },
      },
    );
  });

  // The form never clears an error on a value with no input of its own (such as value_cents), and
  // won't submit while there is one. The backend checks everything again, so start clean.
  const submit = (event?: FormEvent) => {
    form.clearErrors();
    return send(event);
  };

  // A problem with a field shows beside it; anything else shows above the buttons.
  const error =
    save.error && !(save.error instanceof ApiError && save.error.status === 422)
      ? `${save.error.message} Your changes are still here, so you can try again.`
      : save.error
        ? save.error.message
        : undefined;

  return {
    form,
    values,
    dirty,
    submit,
    saving: save.isPending,
    error,
    errors: form.formState.errors,
  };
}
