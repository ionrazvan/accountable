/** The table of organizations, contacts and deals: search, sort and pages, kept in the address (C2). */
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { plural } from '../format';
import { Empty } from './PageState';

export interface Column<T> {
  id: string;
  header: string;
  /** What the column is sorted by, and searched by if it is text. Numbers align right. */
  value: (row: T) => string | number | null;
  cell?: (row: T) => ReactNode;
  numeric?: boolean;
}

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});

export const PAGE_SIZE = 50;

/** Changes some of the address's parameters, leaving the rest. Empty ones are dropped. */
export function useViewParams() {
  const [params, setParams] = useSearchParams();
  const update = (changes: Record<string, string>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  return [params, update] as const;
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  nameOf: (row: T) => string;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  filters?: ReactNode;
  addButton: ReactNode;
  /** Shown instead of the table when there is nothing at all. */
  empty: ReactNode;
  noMatch?: string;
}

export function DataTable<T extends { id: number }>({
  rows,
  columns,
  nameOf,
  onEdit,
  onDelete,
  filters,
  addButton,
  empty,
}: Props<T>) {
  const [params, setView] = useViewParams();
  const search = params.get('q') ?? '';
  const sortId = params.get('sort') ?? '';
  const descending = params.get('dir') === 'desc';
  const page = Math.max(Number(params.get('page')) || 1, 1);

  const defs = useMemo<ColumnDef<typeof features, T>[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        // Empty values are left undefined, which keeps them at the end either way round.
        accessorFn: (row: T) => column.value(row) || (column.numeric ? 0 : undefined),
        header: column.header,
        sortFn: column.numeric ? 'basic' : 'alphanumeric',
        sortUndefined: 'last' as const,
        enableGlobalFilter: !column.numeric,
      })),
    [columns],
  );
  const sorting = useMemo(
    () => (sortId ? [{ id: sortId, desc: descending }] : []),
    [sortId, descending],
  );
  const pagination = useMemo(() => ({ pageIndex: page - 1, pageSize: PAGE_SIZE }), [page]);

  const table = useTable({
    features,
    columns: defs,
    data: rows,
    state: { globalFilter: search, sorting, pagination },
    globalFilterFn: 'includesString',
    // The first row may have no value in a column, so don't let it decide what is searched.
    getColumnCanGlobalFilter: (column) => !columns.find((c) => c.id === column.id)?.numeric,
    autoResetPageIndex: false,
  });

  const found = table.getPrePaginatedRowModel().rows.length;
  const pages = Math.max(Math.ceil(found / PAGE_SIZE), 1);
  useEffect(() => {
    if (rows.length && page > pages) setView({ page: '' });
  });

  function sortBy(id: string) {
    setView({ sort: id, dir: sortId === id && !descending ? 'desc' : '', page: '' });
  }

  return (
    <div className="panel">
      <div className="mb-4 flex items-center gap-4">
        <div className="relative w-72">
          <Search
            size={16}
            className="text-muted absolute top-1/2 left-3 -translate-y-1/2"
            aria-hidden
          />
          <input
            type="search"
            aria-label="Search"
            placeholder="Search"
            value={search}
            className="field !pl-9"
            onChange={(e) => setView({ q: e.target.value, page: '' })}
          />
        </div>
        {filters}
        <div className="ml-auto">{addButton}</div>
      </div>

      {rows.length === 0 ? (
        empty
      ) : found === 0 ? (
        <Empty title="Nothing matches" hint="Try other words or another filter.">
          <button
            type="button"
            className="btn bg-soft hover:bg-hover"
            onClick={() => setView({ q: '', status: '', page: '' })}
          >
            Show all
          </button>
        </Empty>
      ) : (
        <>
          <table className="w-full table-auto text-left text-sm">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.id}
                    scope="col"
                    className={`px-3 py-2 ${column.numeric ? 'text-right' : ''}`}
                    aria-sort={
                      sortId === column.id ? (descending ? 'descending' : 'ascending') : undefined
                    }
                  >
                    <button
                      type="button"
                      className={`text-muted hover:text-ink inline-flex items-center gap-1 rounded font-semibold ${column.numeric ? 'flex-row-reverse' : ''}`}
                      onClick={() => sortBy(column.id)}
                    >
                      {column.header}
                      {sortId === column.id &&
                        (descending ? (
                          <ArrowDown size={14} aria-hidden />
                        ) : (
                          <ArrowUp size={14} aria-hidden />
                        ))}
                    </button>
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {table.getRowModel().rows.map(({ original: row }) => (
                <tr key={row.id} className="even:bg-soft/60 hover:bg-soft">
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={`px-3 py-2.5 first:rounded-l-xl ${column.numeric ? 'text-right font-mono whitespace-nowrap' : 'break-words'}`}
                    >
                      {column.cell ? column.cell(row) : column.value(row)}
                    </td>
                  ))}
                  <td className="w-20 rounded-r-xl px-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Edit ${nameOf(row)}`}
                      onClick={() => onEdit(row)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Delete ${nameOf(row)}`}
                      onClick={() => onDelete(row)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-muted mt-4 flex items-center justify-between text-sm">
            <span>{plural(found, 'record')}</span>
            {pages > 1 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="btn bg-soft hover:bg-hover"
                  disabled={page <= 1}
                  onClick={() => setView({ page: page > 2 ? String(page - 1) : '' })}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {pages}
                </span>
                <button
                  type="button"
                  className="btn bg-soft hover:bg-hover"
                  disabled={page >= pages}
                  onClick={() => setView({ page: String(page + 1) })}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
