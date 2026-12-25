import type { ReactNode } from 'react';

export function DashboardPanel({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="panel flex min-h-0 min-w-0 flex-col">
      <h2 className="text-[21px] font-bold tracking-tight">{title}</h2>
      {note && <p className="text-muted text-sm">{note}</p>}
      {children}
    </section>
  );
}
