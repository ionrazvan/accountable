import { STATUSES, useOrganizations, type Contact, type Status } from '../api';
import { Field, FormDialog } from './FormDialog';
import { Picker } from './Picker';
import { useRecordForm } from './useRecordForm';

interface Props {
  contact?: Contact;
  organizationId?: number;
  onClose: () => void;
}

export function ContactForm({ contact, organizationId, onClose }: Props) {
  const organizations = useOrganizations().data ?? [];
  const initial = {
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
    organization_id: contact ? contact.organization_id : (organizationId ?? null),
    organization_name: '',
    status: contact?.status ?? ('Lead' as Status),
  };
  const { form, values, errors, dirty, submit, saving, error } = useRecordForm({
    kind: 'contacts',
    id: contact?.id,
    initial,
    toData: ({ organization_name, ...rest }) => (organization_name ? { ...rest, organization_name } : rest),
    onSaved: onClose,
  });

  return (
    <FormDialog title={contact ? 'Edit contact' : 'Add contact'} {...{ dirty, saving, error, onClose }} onSubmit={submit}>
      <Field label="Name" wide error={errors.name?.message}>
        {(props) => <input {...props} {...form.register('name', { validate: (v) => !!v.trim() || 'Enter a name' })} className="field" autoComplete="off" />}
      </Field>
      <Field label="Email" error={errors.email?.message}>
        {(props) => <input {...props} {...form.register('email')} type="email" className="field" autoComplete="off" />}
      </Field>
      <Field label="Phone" error={errors.phone?.message}>
        {(props) => <input {...props} {...form.register('phone')} className="field" autoComplete="off" />}
      </Field>
      <Field label="Job title" error={errors.job_title?.message}>
        {(props) => <input {...props} {...form.register('job_title')} className="field" />}
      </Field>
      <Field label="Status" error={errors.status?.message}>
        {(props) => (
          <select {...props} {...form.register('status')} className="field">
            {STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
        )}
      </Field>
      <Field label="Organization" wide error={errors.organization_id?.message}>
        {(props) => (
          <Picker {...props} canAdd options={organizations} value={values.organization_id} newName={values.organization_name}
            onChange={(id, name) => { form.setValue('organization_id', id); form.setValue('organization_name', name); }} />
        )}
      </Field>
    </FormDialog>
  );
}
