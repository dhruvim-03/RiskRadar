import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No results found',
  description = 'Try adjusting your filters or search query to see matching records.',
  icon,
  actionLabel,
  onAction,
  action,
  compact = false,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-lg border border-dashed border-border-strong bg-surface',
        compact ? 'p-6' : 'p-10 sm:p-12',
        className
      )}
    >
      <div className="w-11 h-11 rounded-full bg-surface-muted border border-border text-muted flex items-center justify-center mb-3.5">
        {icon || <Inbox className="w-5 h-5" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-text">{title}</h3>
      {description && (
        <p className="text-sm text-muted max-w-sm mt-1 leading-relaxed">{description}</p>
      )}
      {(action || (actionLabel && onAction)) && (
        <div className="mt-5">
          {action ?? (
            <Button variant="secondary" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
