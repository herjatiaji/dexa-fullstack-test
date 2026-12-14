import React from 'react';
import { Inbox } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  mobileCard?: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyTitle = 'Belum ada data',
  emptyDescription = 'Data akan muncul di sini sesuai filter yang dipilih.',
  mobileCard,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div>
        {mobileCard && (
          <div className="divide-y divide-slate-100 md:hidden">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-2.5 p-4">
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        )}
        <div className={`overflow-x-auto ${mobileCard ? 'hidden md:block' : ''}`}>
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 ${col.className || ''}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5">
                      <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <Inbox className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm font-medium text-slate-900">{emptyTitle}</p>
        <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div>
      {mobileCard && (
        <div className="divide-y divide-slate-200 md:hidden phone-land:grid phone-land:grid-cols-2 phone-land:gap-3 phone-land:divide-y-0 phone-land:p-3">
          {data.map((row) => (
            <div
              key={rowKey(row)}
              className="p-4 phone-land:rounded-xl phone-land:border phone-land:border-slate-200 phone-land:p-3"
            >
              {mobileCard(row)}
            </div>
          ))}
        </div>
      )}

      <div className={`overflow-x-auto ${mobileCard ? 'hidden md:block' : ''}`}>
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.map((row) => (
              <tr key={rowKey(row)} className="transition-colors hover:bg-slate-50/70">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3.5 text-sm text-slate-700 ${col.className || ''}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
