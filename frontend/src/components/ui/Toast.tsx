import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/cn';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger' | 'error';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

export interface ToastItem extends ToastInput {
  id: string;
  variant: Exclude<ToastVariant, 'error'>;
}

interface ToastContextValue {
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const variantStyles: Record<
  Exclude<ToastVariant, 'error'>,
  { container: string; iconClass: string; Icon: React.FC<{ className?: string }> }
> = {
  info: {
    container: 'border-primary/30 bg-surface-elevated',
    iconClass: 'text-primary',
    Icon: Info,
  },
  success: {
    container: 'border-risk-low-border bg-surface-elevated',
    iconClass: 'text-risk-low',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'border-risk-medium-border bg-surface-elevated',
    iconClass: 'text-risk-medium',
    Icon: AlertTriangle,
  },
  danger: {
    container: 'border-risk-critical-border bg-surface-elevated',
    iconClass: 'text-risk-critical',
    Icon: AlertCircle,
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const scheduleDismiss = useCallback(
    (id: string, duration: number) => {
      if (duration <= 0) return;
      const existingTimer = timersRef.current.get(id);
      if (existingTimer) clearTimeout(existingTimer);
      const timer = setTimeout(() => {
        dismiss(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const toast = useCallback(
    ({ title, description, variant = 'info', duration = 4500 }: ToastInput) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const normalizedVariant: Exclude<ToastVariant, 'error'> =
        variant === 'error' ? 'danger' : variant;

      setToasts((prev) => [...prev.slice(-4), { id, title, description, variant: normalizedVariant, duration }]);
      scheduleDismiss(id, duration);
      return id;
    },
    [scheduleDismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismiss, dismissAll }}>
      {children}

      {/* Accessible toast viewport */}
      <div
        aria-live="polite"
        aria-relevant="additions removals"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const { container, iconClass, Icon } = variantStyles[item.variant];
          return (
            <div
              key={item.id}
              role={item.variant === 'danger' ? 'alert' : 'status'}
              onMouseEnter={() => {
                const timer = timersRef.current.get(item.id);
                if (timer) {
                  clearTimeout(timer);
                  timersRef.current.delete(item.id);
                }
              }}
              onMouseLeave={() => {
                if ((item.duration ?? 4500) > 0) {
                  scheduleDismiss(item.id, 2000);
                }
              }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 p-4 rounded-lg border shadow-lg animate-slide-up',
                container
              )}
            >
              <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', iconClass)} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text">{item.title}</p>
                {item.description && (
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">{item.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="p-1 -mr-1 -mt-1 rounded text-muted hover:text-text hover:bg-surface-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
};
