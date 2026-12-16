import React, { createContext, useContext, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

interface TabsContextValue {
  value: string;
  onChange: (nextValue: string) => void;
  baseId: string;
  registerTab: (tabValue: string, el: HTMLButtonElement | null) => void;
  focusAdjacentTab: (currentValue: string, direction: 'prev' | 'next' | 'first' | 'last') => void;
}

const TabsContext = createContext<TabsContextValue | undefined>(undefined);

function useTabsContext(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) {
    throw new Error('Tabs subcomponents must be used within <Tabs>');
  }
  return ctx;
}

export interface TabsProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  children,
  className,
}) => {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const baseId = useId();
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const tabOrder = useRef<string[]>([]);

  const isControlled = controlledValue !== undefined;
  const activeValue = isControlled ? controlledValue : uncontrolledValue;

  const handleChange = (next: string) => {
    if (!isControlled) {
      setUncontrolledValue(next);
    }
    onValueChange?.(next);
  };

  const registerTab = (tabValue: string, el: HTMLButtonElement | null) => {
    if (el) {
      tabRefs.current.set(tabValue, el);
      if (!tabOrder.current.includes(tabValue)) {
        tabOrder.current.push(tabValue);
      }
    } else {
      tabRefs.current.delete(tabValue);
      tabOrder.current = tabOrder.current.filter((v) => v !== tabValue);
    }
  };

  const focusAdjacentTab = (
    currentValue: string,
    direction: 'prev' | 'next' | 'first' | 'last'
  ) => {
    const enabledValues = tabOrder.current.filter((v) => {
      const btn = tabRefs.current.get(v);
      return btn && !btn.disabled;
    });
    if (enabledValues.length === 0) return;

    const currentIdx = enabledValues.indexOf(currentValue);
    let nextIdx = 0;

    if (direction === 'first') {
      nextIdx = 0;
    } else if (direction === 'last') {
      nextIdx = enabledValues.length - 1;
    } else if (direction === 'next') {
      nextIdx = (currentIdx + 1) % enabledValues.length;
    } else {
      nextIdx = (currentIdx - 1 + enabledValues.length) % enabledValues.length;
    }

    const nextVal = enabledValues[nextIdx];
    tabRefs.current.get(nextVal)?.focus();
    handleChange(nextVal);
  };

  return (
    <TabsContext.Provider
      value={{
        value: activeValue,
        onChange: handleChange,
        baseId,
        registerTab,
        focusAdjacentTab,
      }}
    >
      <div className={cn('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  );
};

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'pill' | 'underline';
}

export const TabsList: React.FC<TabsListProps> = ({
  variant = 'pill',
  className,
  children,
  ...props
}) => {
  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      className={cn(
        'inline-flex items-center',
        variant === 'pill'
          ? 'gap-1 p-1 rounded-lg bg-surface-muted border border-border'
          : 'gap-4 border-b border-border w-full',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  variant?: 'pill' | 'underline';
}

export const TabsTrigger: React.FC<TabsTriggerProps> = ({
  value,
  variant = 'pill',
  className,
  children,
  disabled,
  onKeyDown,
  ...props
}) => {
  const { value: activeValue, onChange, baseId, registerTab, focusAdjacentTab } = useTabsContext();
  const isActive = activeValue === value;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAdjacentTab(value, 'next');
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAdjacentTab(value, 'prev');
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusAdjacentTab(value, 'first');
    } else if (event.key === 'End') {
      event.preventDefault();
      focusAdjacentTab(value, 'last');
    }
  };

  return (
    <button
      ref={(el) => registerTab(value, el)}
      type="button"
      role="tab"
      id={`${baseId}-tab-${value}`}
      aria-selected={isActive}
      aria-controls={`${baseId}-panel-${value}`}
      tabIndex={isActive ? 0 : -1}
      disabled={disabled}
      onClick={() => onChange(value)}
      onKeyDown={handleKeyDown}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-medium text-sm transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        'disabled:opacity-50 disabled:pointer-events-none',
        variant === 'pill'
          ? cn(
              'px-3 py-1.5 rounded-md',
              isActive
                ? 'bg-surface text-text shadow-xs border border-border/70'
                : 'text-muted hover:text-text'
            )
          : cn(
              'pb-2.5 -mb-px border-b-2',
              isActive
                ? 'border-primary text-primary'
                : 'border-transparent text-muted hover:text-text hover:border-border-strong'
            ),
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

export const TabsContent: React.FC<TabsContentProps> = ({
  value,
  className,
  children,
  ...props
}) => {
  const { value: activeValue, baseId } = useTabsContext();
  if (activeValue !== value) return null;

  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${value}`}
      aria-labelledby={`${baseId}-tab-${value}`}
      tabIndex={0}
      className={cn('mt-4 focus:outline-none animate-fade-in', className)}
      {...props}
    >
      {children}
    </div>
  );
};
