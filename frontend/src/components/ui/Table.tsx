import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  containerClassName?: string;
}

export const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, containerClassName, ...props }, ref) => (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-lg border border-border bg-surface',
        containerClassName
      )}
    >
      <table
        ref={ref}
        className={cn('w-full border-collapse text-left text-sm', className)}
        {...props}
      />
    </div>
  )
);
Table.displayName = 'Table';

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn('bg-surface-muted/70 border-b border-border text-xs font-semibold uppercase tracking-wider text-muted', className)}
    {...props}
  />
));
TableHeader.displayName = 'TableHeader';

export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn('divide-y divide-border', className)} {...props} />
));
TableBody.displayName = 'TableBody';

export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  interactive?: boolean;
  selected?: boolean;
}

export const TableRow = React.forwardRef<HTMLTableRowElement, TableRowProps>(
  ({ interactive = false, selected = false, className, ...props }, ref) => (
    <tr
      ref={ref}
      aria-selected={selected || undefined}
      className={cn(
        'transition-colors duration-100',
        interactive && 'hover:bg-surface-muted/60 cursor-pointer',
        selected && 'bg-primary-subtle/50',
        className
      )}
      {...props}
    />
  )
);
TableRow.displayName = 'TableRow';

export type SortDirection = 'asc' | 'desc' | null;

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  sortDirection?: SortDirection;
  onSort?: () => void;
}

export const TableHead = React.forwardRef<HTMLTableCellElement, TableHeadProps>(
  (
    {
      align = 'left',
      sortable = false,
      sortDirection = null,
      onSort,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const ariaSort = sortable
      ? sortDirection === 'asc'
        ? 'ascending'
        : sortDirection === 'desc'
          ? 'descending'
          : 'none'
      : undefined;

    const alignClass =
      align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

    return (
      <th
        ref={ref}
        scope="col"
        aria-sort={ariaSort}
        className={cn('px-4 py-3 font-semibold whitespace-nowrap select-none', alignClass, className)}
        {...props}
      >
        {sortable ? (
          <button
            type="button"
            onClick={onSort}
            className={cn(
              'inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted hover:text-text transition-colors rounded',
              align === 'right' && 'flex-row-reverse'
            )}
          >
            <span>{children}</span>
            {sortDirection === 'asc' ? (
              <ArrowUp className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            ) : sortDirection === 'desc' ? (
              <ArrowDown className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            ) : (
              <ArrowUpDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            )}
          </button>
        ) : (
          children
        )}
      </th>
    );
  }
);
TableHead.displayName = 'TableHead';

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'center' | 'right';
  numeric?: boolean;
}

export const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(
  ({ align = 'left', numeric = false, className, ...props }, ref) => {
    const alignClass =
      align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

    return (
      <td
        ref={ref}
        className={cn(
          'px-4 py-3.5 text-text-secondary align-middle',
          alignClass,
          numeric && 'font-mono tabular-nums',
          className
        )}
        {...props}
      />
    );
  }
);
TableCell.displayName = 'TableCell';
