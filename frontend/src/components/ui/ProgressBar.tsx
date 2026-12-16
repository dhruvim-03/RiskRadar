import React, { useId } from 'react';
import { cn } from '../../lib/cn';

export type ProgressVariant = 'primary' | 'low' | 'medium' | 'high' | 'critical';
export type ProgressSize = 'sm' | 'md' | 'lg';

export interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: ProgressVariant;
  size?: ProgressSize;
  label?: string;
  showValue?: boolean;
  formatValue?: (percentage: number, rawValue: number) => string;
  indeterminate?: boolean;
  className?: string;
}

const variantBarClasses: Record<ProgressVariant, string> = {
  primary: 'bg-primary',
  low: 'bg-risk-low',
  medium: 'bg-risk-medium',
  high: 'bg-risk-high',
  critical: 'bg-risk-critical',
};

const sizeClasses: Record<ProgressSize, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-3.5',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  variant = 'primary',
  size = 'md',
  label,
  showValue = false,
  formatValue,
  indeterminate = false,
  className,
}) => {
  const labelId = useId();
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percentage = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label ? (
            <span id={labelId} className="font-medium text-text-secondary">
              {label}
            </span>
          ) : (
            <span />
          )}
          {showValue && !indeterminate && (
            <span className="font-mono tabular-nums font-medium text-text">
              {formatValue ? formatValue(percentage, clamped) : `${percentage}%`}
            </span>
          )}
        </div>
      )}

      <div
        role="progressbar"
        aria-labelledby={label ? labelId : undefined}
        aria-label={!label ? 'Progress' : undefined}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={indeterminate ? undefined : clamped}
        className={cn(
          'w-full overflow-hidden rounded-full bg-surface-muted border border-border/60',
          sizeClasses[size]
        )}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300 ease-out',
            variantBarClasses[variant],
            indeterminate && 'w-1/2 animate-pulse'
          )}
          style={indeterminate ? undefined : { width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
