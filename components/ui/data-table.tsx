import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { PaginationBar } from './pagination-bar';

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  renderActions?: (item: T) => React.ReactNode;
  pageSize?: number;
  showPagination?: boolean;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyMessage = 'No hay datos disponibles.',
  renderActions,
  pageSize = 10,
  showPagination = true,
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [data.length]);

  const paginatedData = showPagination
    ? data.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : data;
  const startEntry = data.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endEntry = Math.min(currentPage * pageSize, data.length);

  if (isLoading) {
    return (
      <div className="bg-[var(--surface)] rounded-xl border border-[var(--border)] overflow-hidden">
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-[var(--accent)]" size={28} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface)] rounded-xl border border-[var(--border)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[var(--text-secondary)] text-xs font-semibold">
              {columns.map((col) => (
                <th key={col.key} className={`px-4 py-3 whitespace-nowrap ${col.className || ''}`}>
                  {col.header}
                </th>
              ))}
              {renderActions && (
                <th className="px-4 py-3 text-right whitespace-nowrap">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {paginatedData.map((item) => (
              <tr
                key={keyExtractor(item)}
                className="hover:bg-[var(--surface-subtle)]/60 transition-colors duration-100 group"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-sm text-[var(--text-primary)] ${col.className || ''}`}
                  >
                    {col.render ? col.render(item) : String((item as any)[col.key] ?? '')}
                  </td>
                ))}
                {renderActions && (
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      {renderActions(item)}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + (renderActions ? 1 : 0)}
                  className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showPagination && (
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          startEntry={startEntry}
          endEntry={endEntry}
          totalEntries={data.length}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}
