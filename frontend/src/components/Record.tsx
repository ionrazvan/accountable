/** The frame of a record's page: its name and actions, and labelled details. */
import { Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageTitle } from './PageState';

interface Props {
  name: string;
  badges?: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}

export function RecordHeader({ name, badges, onEdit, onDelete }: Props) {
  return (
    <header className="mb-6 flex items-center gap-3">
      <div className="min-w-0 break-words">
        <PageTitle>{name}</PageTitle>
      </div>
      {badges}
      <div className="ml-auto flex gap-2">
        <button type="button" className="btn bg-raised hover:bg-hover" onClick={onEdit}>
          <Pencil size={16} aria-hidden /> Edit
        </button>
        <button
          type="button"
          className="btn text-raspberry-text bg-raised hover:bg-hover"
          onClick={onDelete}
        >
          <Trash2 size={16} aria-hidden /> Delete
        </button>
      </div>
    </header>
  );
}

export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[130px_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted font-semibold">{label}</dt>
          <dd className="break-words whitespace-pre-line">
            {value || <span className="text-muted">None</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
