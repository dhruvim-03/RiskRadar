import React, { useId, useState } from 'react';
import { cn } from '../../lib/cn';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  placement?: TooltipPlacement;
  className?: string;
  disabled?: boolean;
}

const placementClasses: Record<TooltipPlacement, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  placement = 'top',
  className,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  if (disabled || !content) {
    return children;
  }

  const trigger = React.cloneElement(children, {
    'aria-describedby': open ? tooltipId : children.props['aria-describedby'],
    onMouseEnter: (e: React.MouseEvent) => {
      children.props.onMouseEnter?.(e);
      setOpen(true);
    },
    onMouseLeave: (e: React.MouseEvent) => {
      children.props.onMouseLeave?.(e);
      setOpen(false);
    },
    onFocus: (e: React.FocusEvent) => {
      children.props.onFocus?.(e);
      setOpen(true);
    },
    onBlur: (e: React.FocusEvent) => {
      children.props.onBlur?.(e);
      setOpen(false);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      children.props.onKeyDown?.(e);
      if (e.key === 'Escape') {
        setOpen(false);
      }
    },
  });

  return (
    <span className="relative inline-flex">
      {trigger}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-50 w-max max-w-xs px-2.5 py-1.5 rounded-md',
            'bg-navy-900 text-white dark:bg-surface-elevated dark:text-text',
            'border border-navy-700/60 dark:border-border-strong shadow-popover',
            'text-xs font-medium leading-snug animate-fade-in',
            placementClasses[placement],
            className
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
};
