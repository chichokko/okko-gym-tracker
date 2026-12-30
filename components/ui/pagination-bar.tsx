import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  startEntry: number;
  endEntry: number;
  totalEntries: number;
  onPageChange: (page: number) => void;
}

type PageItem = number | 'ellipsis-start' | 'ellipsis-end';

function getPaginationItems(currentPage: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items: PageItem[] = [1];

  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    items.push('ellipsis-start');
  } else if (currentPage === 1) {
    // Keep compact consistent width at the start: 1 2 3 ... N
    items.push(2, 3);
    if (totalPages > 4) items.push('ellipsis-end');
    items.push(totalPages);
    return items;
  }

  const start = currentPage === totalPages ? Math.max(2, totalPages - 2) : left;
  const end = currentPage === 1 ? Math.min(totalPages - 1, 3) : right;

  for (let p = start; p <= end; p++) {
    items.push(p);
  }

  if (end < totalPages - 1) {
    items.push('ellipsis-end');
  }

  items.push(totalPages);
  return items;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  startEntry,
  endEntry,
  totalEntries,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  const pageItems = getPaginationItems(currentPage, totalPages);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-3 sm:px-4 py-3 border-t border-[var(--border)] text-xs text-[var(--text-secondary)]">
      <span className="font-mono tabular-nums whitespace-nowrap">
        {startEntry}–{endEntry} de {totalEntries}
      </span>
      <nav aria-label="Paginación" className="flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Página anterior"
          className="min-w-8 h-8 rounded-lg inline-flex items-center justify-center hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] disabled:opacity-30 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
        >
          <ChevronLeft size={16} />
        </button>

        {pageItems.map((item) => {
          if (typeof item === 'string') {
            return (
              <span
                key={item}
                aria-hidden="true"
                className="min-w-6 h-8 inline-flex items-center justify-center text-[var(--text-muted)] font-mono select-none shrink-0"
              >
                …
              </span>
            );
          }

          const isActive = item === currentPage;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-w-8 h-8 px-1.5 rounded-lg font-mono tabular-nums text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              {item}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Página siguiente"
          className="min-w-8 h-8 rounded-lg inline-flex items-center justify-center hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] disabled:opacity-30 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
        >
          <ChevronRight size={16} />
        </button>
      </nav>
    </div>
  );
};
