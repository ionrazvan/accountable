import { useRef } from 'react';
import { useContacts, useOrganizations, type Deal } from '../api';
import { toCents, today } from '../format';
import { atStage, isOpen, STAGES, type Stage } from '../stages';
import { Field, FormDialog } from './FormDialog';
import { Picker } from './Picker';
import { changedFields, useRecordForm } from './useRecordForm';

interface Props {
  deal?: Deal;
  organizationId?: number;
  stage?: Stage;
  onClose: () => void;
}

function startingValues(deal?: Deal, organizationId?: number, newStage: Stage = 'New') {
  const stage = deal?.stage ?? newStage;
  const { probability, close_date } = atStage(deal ?? null, stage, today());
  return {
    name: deal?.name ?? '',
    organization_id: deal ? deal.organization_id : (organizationId ?? null),
    organization_name: '',
    contact_id: deal?.contact_id ?? null,
    stage,
    value: deal ? String(deal.value_cents / 100) : '',
    probability: String(probability),
    close_date: close_date ?? '',
  };
}

export function DealForm({ deal, organizationId, stage, onClose }: Props) {
  const organizations = useOrganizations().data ?? [];
  const contacts = useContacts().data ?? [];
  // Which of the fields that a stage change fills in have been typed in by hand (D6).
  const typed = useRef({ probability: false, close_date: false });

  const { form, values, errors, dirty, submit, saving, error } = useRecordForm({
    kind: 'deals',
    id: deal?.id,
    initial: startingValues(deal, organizationId, stage),
    onSaved: onClose,
    // With a stage change, what was typed is sent even if it matches the old value (D6).
    toChanges: (before, after) => {
      const changes = changedFields(before, after);
      // `after` holds a probability or date only if it was typed.
      const entered = Object.entries(after).filter(
        ([key]) => key === 'probability' || key === 'close_date',
      );
      return 'stage' in changes ? { ...changes, ...Object.fromEntries(entered) } : changes;
    },
    toData: ({ organization_name, value, probability, close_date, ...rest }) => ({
      ...rest,
      value_cents: toCents(value) ?? 0,
      ...(organization_name ? { organization_name } : {}),
      // What the stage filled in by itself is left to the backend.
      ...(typed.current.probability
        ? { probability: probability === '' ? null : Number(probability) }
        : {}),
      ...(typed.current.close_date ? { close_date: close_date || null } : {}),
    }),
  });

  function changeStage(stage: Stage) {
    const preview = atStage(deal ?? null, stage, today());
    if (!typed.current.probability) form.setValue('probability', String(preview.probability));
    if (!typed.current.close_date) form.setValue('close_date', preview.close_date ?? '');
  }

  const byHand = (field: 'probability' | 'close_date') => () => {
    typed.current[field] = true;
  };

  return (
    <FormDialog
      title={deal ? 'Edit deal' : 'Add deal'}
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
      <Field label="Organization" error={errors.organization_id?.message}>
        {(props) => (
          <Picker
            {...props}
            canAdd
            options={organizations}
            value={values.organization_id}
            newName={values.organization_name}
            onChange={(id, name) => {
              form.setValue('organization_id', id);
              form.setValue('organization_name', name);
            }}
          />
        )}
      </Field>
      <Field label="Main contact" error={errors.contact_id?.message}>
        {(props) => (
          <Picker
            {...props}
            value={values.contact_id}
            options={contacts.map((c) => ({
              id: c.id,
              name: c.name,
              hint: c.organization_name ?? undefined,
            }))}
            onChange={(id) => {
              form.setValue('contact_id', id);
              const theirs = contacts.find((c) => c.id === id)?.organization_id;
              if (theirs && !values.organization_id && !values.organization_name)
                form.setValue('organization_id', theirs);
            }}
          />
        )}
      </Field>
      <Field label="Stage" error={errors.stage?.message}>
        {(props) => (
          <select
            {...props}
            {...form.register('stage', { onChange: (e) => changeStage(e.target.value) })}
            className="field"
          >
            {STAGES.map((stage) => (
              <option key={stage}>{stage}</option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label="Value ($)"
        error={
          errors.value?.message ??
          (errors as { value_cents?: { message?: string } }).value_cents?.message
        }
      >
        {(props) => (
          <input
            {...props}
            inputMode="decimal"
            className="field font-mono"
            {...form.register('value', {
              validate: (v) => {
                const cents = toCents(v);
                return cents === null
                  ? 'Enter an amount, such as 12500'
                  : cents >= 0 || "A value can't be negative";
              },
            })}
          />
        )}
      </Field>
      <Field label="Probability (%)" error={errors.probability?.message}>
        {(props) => (
          <input
            {...props}
            inputMode="numeric"
            className="field font-mono disabled:bg-disabled"
            disabled={!isOpen(values.stage)}
            {...form.register('probability', {
              onChange: byHand('probability'),
              validate: (v) =>
                v === '' ||
                (/^\d+$/.test(v) && Number(v) <= 100) ||
                'Enter a whole number from 0 to 100',
            })}
          />
        )}
      </Field>
      <Field
        label={isOpen(values.stage) ? 'Expected close' : 'Closed on'}
        error={errors.close_date?.message}
      >
        {(props) => (
          <input
            {...props}
            type="date"
            className="field font-mono"
            {...form.register('close_date', { onChange: byHand('close_date') })}
          />
        )}
      </Field>
    </FormDialog>
  );
}
