import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export type SelectSize = 'sm' | 'md' | 'lg';

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
  selectSize?: SelectSize;
  containerClassName?: string;
}

const sizeClasses: Record<SelectSize, string> = {
  sm: 'h-8 text-xs pl-2.5 pr-8 rounded-md',
  md: 'h-9.5 text-sm pl-3 pr-9 rounded-md',
  lg: 'h-11 text-base pl-3.5 pr-10 rounded-lg',
};

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      hint,
      error,
      options,
      placeholder,
      selectSize = 'md',
      containerClassName,
      className,
      id,
      disabled,
      required,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const hintId = `${selectId}-hint`;
    const errorId = `${selectId}-error`;
    const describedBy = error ? errorId : hint ? hintId : undefined;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="text-xs font-medium text-text-secondary select-none"
          >
            {label}
            {required && (
              <span className="text-risk-critical ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={cn(
              'w-full appearance-none bg-surface text-text border transition-colors duration-150 cursor-pointer',
              'focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary',
              'disabled:opacity-55 disabled:cursor-not-allowed disabled:bg-surface-muted',
              error
                ? 'border-risk-critical focus:border-risk-critical focus:ring-risk-critical/25'
                : 'border-border hover:border-border-strong',
              sizeClasses[selectSize],
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <ChevronDown
            className="w-4 h-4 text-muted pointer-events-none absolute right-2.5"
            aria-hidden="true"
          />
        </div>

        {error ? (
          <p id={errorId} className="text-xs text-risk-critical" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
