/** A searchable list to choose a linked record from, which can offer to add a new one (T3). */
import { Command } from 'cmdk';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState } from 'react';

export interface Option {
  id: number;
  name: string;
  hint?: string;
}

interface Props {
  id: string;
  options: Option[];
  value: number | null;
  /** The name of a record that will be added on saving. */
  newName?: string;
  onChange: (id: number | null, newName: string) => void;
  canAdd?: boolean;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

const SHOWN = 50;
const ITEM =
  'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm data-[selected=true]:bg-page';

export function Picker({ options, value, newName, onChange, canAdd, ...trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const typed = search.trim();
  const wanted = typed.toLowerCase();
  const matches = options.filter((option) => option.name.toLowerCase().includes(wanted));
  const selected = options.find((option) => option.id === value);
  const label = newName ? `${newName} (new)` : selected?.name;
  const isNew = typed !== '' && !options.some((option) => option.name.toLowerCase() === wanted);

  function choose(id: number | null, name = '') {
    onChange(id, name);
    setOpen(false);
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSearch('');
      }}
    >
      <Popover.Trigger
        {...trigger}
        type="button"
        className="field flex items-center justify-between gap-2 text-left"
      >
        <span className={`truncate ${label ? '' : 'text-muted'}`}>{label ?? 'None'}</span>
        <ChevronsUpDown size={15} className="text-muted shrink-0" aria-hidden />
      </Popover.Trigger>
      {/* Not in a portal, so that it can be scrolled and typed in inside a dialog. */}
      <Popover.Content
        align="start"
        sideOffset={4}
        className="animate-pop z-50 w-(--radix-popover-trigger-width) rounded-xl bg-raised p-2 shadow-[0_8px_30px_var(--color-picker-shadow)]"
      >
        <Command shouldFilter={false} loop>
          <Command.Input
            value={search}
            onValueChange={setSearch}
            placeholder="Type to search"
            aria-label="Search"
            className="field mb-1"
          />
          <Command.List className="max-h-52 overflow-y-auto">
            {!typed && (value !== null || newName) && (
              <Command.Item value="none" className={ITEM} onSelect={() => choose(null)}>
                None
              </Command.Item>
            )}
            {matches.slice(0, SHOWN).map((option) => (
              <Command.Item
                key={option.id}
                value={String(option.id)}
                className={ITEM}
                onSelect={() => choose(option.id)}
              >
                <span className="truncate">{option.name}</span>
                {option.hint && <span className="text-muted truncate text-xs">{option.hint}</span>}
                {option.id === value && (
                  <Check size={15} className="ml-auto shrink-0" aria-label="Chosen" />
                )}
              </Command.Item>
            ))}
            {canAdd && isNew && (
              <Command.Item
                value="add"
                className={`${ITEM} font-semibold`}
                onSelect={() => choose(null, typed)}
              >
                <Plus size={15} aria-hidden /> Add {typed}
              </Command.Item>
            )}
            {matches.length === 0 && !(canAdd && isNew) && (
              <p className="text-muted px-2.5 py-2 text-sm">Nothing found</p>
            )}
            {matches.length > SHOWN && (
              <p className="text-muted px-2.5 py-2 text-xs">Type to find more</p>
            )}
          </Command.List>
        </Command>
      </Popover.Content>
    </Popover.Root>
  );
}
