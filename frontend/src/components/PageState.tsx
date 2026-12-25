/** Loading, empty and error. */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../api';

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-[44px] leading-[1.05] font-bold tracking-[-0.04em]">{children}</h1>;
}

export function Empty({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <p className="text-lg font-bold">{title}</p>
      {hint && <p className="text-muted text-sm">{hint}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

interface Query<T> {
  data: T | undefined;
  error: Error | null;
  refetch: () => unknown;
}

/** Shows a page's content once its data is here, and says so plainly when it can't be loaded. */
export function Load<T>({
  query,
  children,
}: {
  query: Query<T>;
  children: (data: T) => ReactNode;
}) {
  const { data, error, refetch } = query;
  if (error instanceof ApiError && error.status === 404) {
    return (
      <div className="panel">
        <Empty title={error.message}>
          <Link to="/" className="link">
            Go to the dashboard
          </Link>
        </Empty>
      </div>
    );
  }
  if (data !== undefined) return <>{children(data)}</>;
  if (error) {
    return (
      <div className="panel" role="alert">
        <Empty title="This page couldn't be loaded" hint={error.message}>
          <button type="button" className="btn btn-primary" onClick={() => refetch()}>
            Try again
          </button>
        </Empty>
      </div>
    );
  }
  return (
    <p className="text-muted p-6" role="status">
      Loading…
    </p>
  );
}
