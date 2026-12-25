import type { Organization } from '../api';
import { Field, FormDialog, submitOnEnter } from './FormDialog';
import { useRecordForm } from './useRecordForm';

export function OrganizationForm({
  organization,
  onClose,
}: {
  organization?: Organization;
  onClose: () => void;
}) {
  const initial = {
    name: organization?.name ?? '',
    website: organization?.website ?? '',
    industry: organization?.industry ?? '',
    notes: organization?.notes ?? '',
  };
  const { form, errors, dirty, submit, saving, error } = useRecordForm({
    kind: 'organizations',
    id: organization?.id,
    initial,
    toData: (values) => values,
    onSaved: onClose,
  });

  return (
    <FormDialog
      title={organization ? 'Edit organization' : 'Add organization'}
      {...{ dirty, saving, error, onClose }}
      onSubmit={submit}
    >
      <Field label="Name" wide error={errors.name?.message}>
        {(props) => (
          <input
            {...props}
            {...form.register('name', { validate: (v) => !!v.trim() || 'Enter a name' })}
            className="field"
            autoComplete="off"
          />
        )}
      </Field>
      <Field label="Website" error={errors.website?.message}>
        {(props) => <input {...props} {...form.register('website')} className="field" />}
      </Field>
      <Field label="Industry" error={errors.industry?.message}>
        {(props) => <input {...props} {...form.register('industry')} className="field" />}
      </Field>
      <Field label="Notes" wide error={errors.notes?.message}>
        {(props) => (
          <textarea
            {...props}
            {...form.register('notes')}
            rows={3}
            className="field"
            onKeyDown={submitOnEnter}
          />
        )}
      </Field>
    </FormDialog>
  );
}
