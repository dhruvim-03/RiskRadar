import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface PaginationProps {
  /** 1-based current page */
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  totalItems?: number;
  pageSize?: number;
  siblingCount?: number;
  className?: string;
}

function getPageRange(current: number, total: number, siblingCount: number): Array<number | 'ellipsis'> {
  if (total <= 1) return [1];
  const totalNumbers = siblingCount * 2 + 5;
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const leftSibling = Math.max(current - siblingCount, 1);
  const rightSibling = Math.min(current + siblingCount, total);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < total - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + 2 * siblingCount;
    const leftRange = Array.from({ length: leftCount }, (_, idx) => idx + 1);
    return [...leftRange, 'ellipsis', total];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = 3 + 2 * siblingCount;
    const start = total - rightCount + 1;
    const rightRange = Array.from({ length: rightCount }, (_, idx) => start + idx);
    return [1, 'ellipsis', ...rightRange];
  }

  const middleRange = Array.from(
    { length: rightSibling - leftSibling + 1 },
    (_, idx) => leftSibling + idx
  );
  return [1, 'ellipsis', ...middleRange, 'ellipsis', total];
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  siblingCount = 1,
  className,
}) => {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const pages = getPageRange(safePage, safeTotalPages, siblingCount);

  const startItem = totalItems && pageSize ? (safePage - 1) * pageSize + 1 : undefined;
  const endItem =
    totalItems && pageSize ? Math.min(safePage * pageSize, totalItems) : undefined;

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row items-center justify-between gap-3 text-sm',
        className
      )}
    >
      <div className="text-xs text-muted tabular-nums">
        {totalItems !== undefined && startItem !== undefined && endItem !== undefined ? (
          <span>
            Showing <span className="font-mono font-medium text-text">{startItem}</span>–
            <span className="font-mono font-medium text-text">{endItem}</span> of{' '}
            <span className="font-mono font-medium text-text">{totalItems.toLocaleString()}</span>
          </span>
        ) : (
          <span>
            Page <span className="font-mono font-medium text-text">{safePage}</span> of{' '}
            <span className="font-mono font-medium text-text">{safeTotalPages}</span>
          </span>
        )}
      </div>

      <nav aria-label="Pagination" className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className={cn(
            'inline-flex items-center justify-center h-8 w-8 rounded-md border border-border bg-surface text-text-secondary',
            'hover:bg-surface-muted hover:text-text transition-colors',
            'disabled:opacity-45 disabled:pointer-events-none'
          )}
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {pages.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-2 text-muted select-none"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-label={`Page ${item}`}
              aria-current={item === safePage ? 'page' : undefined}
              className={cn(
                'inline-flex items-center justify-center h-8 min-w-[2rem] px-2 rounded-md text-xs font-mono font-medium tabular-nums transition-colors',
                item === safePage
                  ? 'bg-primary text-primary-foreground border border-primary shadow-xs'
                  : 'border border-border bg-surface text-text-secondary hover:bg-surface-muted hover:text-text'
              )}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= safeTotalPages}
          aria-label="Next page"
          className={cn(
            'inline-flex items-center justify-center h-8 w-8 rounded-md border border-border bg-surface text-text-secondary',
            'hover:bg-surface-muted hover:text-text transition-colors',
            'disabled:opacity-45 disabled:pointer-events-none'
          )}
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
};
