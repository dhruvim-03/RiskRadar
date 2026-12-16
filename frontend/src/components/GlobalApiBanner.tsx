import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CloudOff, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { checkHealth } from '../api/healthApi';
import { apiEvents } from '../lib/apiEvents';
import { Button, ProgressBar, useToast } from './ui';

const BACKOFF_SCHEDULE_MS = [5000, 10000, 15000, 20000, 30000];

export const GlobalApiBanner: React.FC = () => {
  const { pathname } = useLocation();
  const { toast } = useToast();

  const [isWaking, setIsWaking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [checkingNow, setCheckingNow] = useState(false);
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);

  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptRef = useRef(0);

  const isAuthPage = pathname === '/login' || pathname === '/register';

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const runHealthProbe = useCallback(async () => {
    setCheckingNow(true);
    try {
      const res = await checkHealth(10000);
      if (res.status === 'UP') {
        clearRetryTimer();
        setIsWaking(false);
        attemptRef.current = 0;
        setAttempt(0);
        apiEvents.emit('awake', undefined);
        toast({
          title: 'Server is back online',
          description: 'Connection restored. You can retry your previous action.',
          variant: 'success',
        });
        return;
      }
    } catch {
      // Still waking up; schedule next backoff
    } finally {
      setCheckingNow(false);
    }

    const nextAttempt = attemptRef.current + 1;
    attemptRef.current = nextAttempt;
    setAttempt(nextAttempt);

    const delay =
      BACKOFF_SCHEDULE_MS[Math.min(nextAttempt - 1, BACKOFF_SCHEDULE_MS.length - 1)];
    clearRetryTimer();
    retryTimerRef.current = setTimeout(() => {
      void runHealthProbe();
    }, delay);
  }, [clearRetryTimer, toast]);

  useEffect(() => {
    const offWaking = apiEvents.on('waking', () => {
      if (isAuthPage) return;
      setIsWaking((prev) => {
        if (!prev) {
          attemptRef.current = 1;
          setAttempt(1);
          clearRetryTimer();
          retryTimerRef.current = setTimeout(() => {
            void runHealthProbe();
          }, BACKOFF_SCHEDULE_MS[0]);
        }
        return true;
      });
    });

    const offAwake = apiEvents.on('awake', () => {
      clearRetryTimer();
      attemptRef.current = 0;
      setAttempt(0);
      setIsWaking(false);
    });

    const offForbidden = apiEvents.on('forbidden', ({ message }) => {
      setForbiddenMessage(message);
      toast({
        title: 'Access restricted (403)',
        description: message,
        variant: 'warning',
      });
    });

    return () => {
      offWaking();
      offAwake();
      offForbidden();
      clearRetryTimer();
    };
  }, [clearRetryTimer, isAuthPage, runHealthProbe, toast]);

  if (isAuthPage) return null;

  return (
    <>
      {isWaking && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-risk-medium-border bg-risk-medium-bg text-text px-4 py-2.5 animate-slide-down"
        >
          <div className="max-w-[1720px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="p-1.5 rounded-md bg-risk-medium/15 text-risk-medium shrink-0">
                <CloudOff className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-semibold text-text">
                  Server is waking up
                  <span className="ml-2 font-mono text-xs font-normal text-muted">
                    Attempt #{attempt}
                  </span>
                </p>
                <p className="text-xs text-text-secondary">
                  Free-tier hosting can take 2–3 minutes to spin up. Retrying automatically with backoff.
                </p>
                <ProgressBar
                  value={Math.min(attempt * 18, 92)}
                  variant="medium"
                  size="sm"
                  className="mt-1.5 max-w-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <Button
                size="sm"
                variant="outline"
                loading={checkingNow}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => void runHealthProbe()}
              >
                Retry now
              </Button>
              <button
                type="button"
                onClick={() => {
                  clearRetryTimer();
                  setIsWaking(false);
                }}
                aria-label="Dismiss server wake-up banner"
                className="p-1.5 rounded-md text-muted hover:text-text hover:bg-surface-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {forbiddenMessage && (
        <div
          role="alert"
          className="border-b border-risk-critical-border bg-risk-critical-bg text-text px-4 py-2.5 animate-slide-down"
        >
          <div className="max-w-[1720px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldAlert className="w-4 h-4 text-risk-critical shrink-0" aria-hidden="true" />
              <p className="text-xs sm:text-sm text-text truncate">
                <span className="font-semibold">No access:</span> {forbiddenMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setForbiddenMessage(null)}
              aria-label="Dismiss access denied notice"
              className="p-1 rounded-md text-muted hover:text-text hover:bg-surface-muted transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
