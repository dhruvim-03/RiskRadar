import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  hint?: string;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  compact?: boolean;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load data',
  message = 'An error occurred while communicating with the server. Please try again.',
  hint,
  onRetry,
  retryLabel = 'Retry',
  retrying = false,
  compact = false,
  className,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-lg border border-risk-critical-border bg-surface shadow-card',
        compact ? 'p-6' : 'p-10 sm:p-12',
        className
      )}
    >
      <div className="w-11 h-11 rounded-full bg-risk-critical-bg border border-risk-critical-border text-risk-critical flex items-center justify-center mb-3.5">
        <AlertTriangle className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-text">{title}</h3>
      <p className="text-sm text-muted max-w-md mt-1 leading-relaxed">{message}</p>
      {hint && <p className="text-xs text-muted/90 max-w-md mt-2">{hint}</p>}
      {onRetry && (
        <div className="mt-5">
          <Button
            variant="primary"
            size="sm"
            onClick={onRetry}
            loading={retrying}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
};
