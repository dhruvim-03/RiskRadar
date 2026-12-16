import React, { useId } from 'react';
import { cn } from '../../lib/cn';

export type InputSize = 'sm' | 'md' | 'lg';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  inputSize?: InputSize;
  monospace?: boolean;
  containerClassName?: string;
}

const sizeClasses: Record<InputSize, string> = {
  sm: 'h-8 text-xs px-2.5 rounded-md',
  md: 'h-9.5 text-sm px-3 rounded-md',
  lg: 'h-11 text-base px-3.5 rounded-lg',
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      hint,
      error,
      leftIcon,
      rightElement,
      inputSize = 'md',
      monospace = false,
      containerClassName,
      className,
      id,
      disabled,
      required,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;
    const describedBy = error ? errorId : hint ? hintId : undefined;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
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
          {leftIcon && (
            <span
              className="absolute left-3 text-muted pointer-events-none inline-flex items-center"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={cn(
              'w-full bg-surface text-text placeholder:text-muted/75 border transition-colors duration-150',
              'focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary',
              'disabled:opacity-55 disabled:cursor-not-allowed disabled:bg-surface-muted',
              error
                ? 'border-risk-critical focus:border-risk-critical focus:ring-risk-critical/25'
                : 'border-border hover:border-border-strong',
              sizeClasses[inputSize],
              leftIcon && 'pl-9',
              rightElement && 'pr-9',
              monospace && 'font-mono tabular-nums',
              className
            )}
            {...props}
          />

          {rightElement && (
            <span className="absolute right-2.5 inline-flex items-center text-muted">
              {rightElement}
            </span>
          )}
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

Input.displayName = 'Input';
