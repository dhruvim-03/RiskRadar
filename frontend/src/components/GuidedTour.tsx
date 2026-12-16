import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface TourStep {
  target: string;
  title: string;
  description: string;
}

interface TourContextValue {
  startTour: () => void;
}

const TourContext = createContext<TourContextValue | undefined>(undefined);
const SEEN_KEY_PREFIX = 'riskradar-guided-tour-seen:';

const stepsForRoute = (pathname: string): TourStep[] => {
  if (pathname.startsWith('/transactions/') && pathname !== '/transactions') return [
    { target: 'transaction-summary', title: 'Transaction details', description: 'Review the account, amount, transaction time, and category.' },
    { target: 'transaction-gauge', title: 'Risk score', description: 'The gauge shows the model’s fraud probability and risk tier.' },
    { target: 'transaction-shap', title: 'Model explanation', description: 'SHAP contributions show which features moved the score up or down.' },
    { target: 'transaction-feedback', title: 'Analyst feedback', description: 'Record a confirmed outcome after reviewing the transaction.' },
  ];
  if (pathname.startsWith('/transactions')) return [
    { target: 'transaction-filters', title: 'Filter activity', description: 'Narrow results by risk tier, date, or reference/account search.' },
    { target: 'transactions-table', title: 'Review transactions', description: 'Select a row for a quick summary, or open its full detail page.' },
    { target: 'submit-transaction', title: 'Score a transaction', description: 'Submit an event to the live scoring API and inspect its returned explanation.' },
  ];
  if (pathname.startsWith('/drift')) return [
    { target: 'drift-summary', title: 'Drift summary', description: 'See the number of monitored features, weekly breaches, and the latest worst feature.' },
    { target: 'drift-heatmap', title: 'Compare feature windows', description: 'The heatmap highlights PSI values and windows marked as threshold breaches.' },
    { target: 'drift-trend', title: 'Inspect a trend', description: 'Choose a feature and compare its PSI trend with the 0.20 line.' },
    { target: 'drift-guidance', title: 'What to do next', description: 'Use the guidance to investigate a shift before deciding on retraining.' },
  ];
  if (pathname.startsWith('/admin')) return [
    { target: 'admin-header', title: 'Model lifecycle', description: 'Register evaluated model artifacts or start an authorized retraining job.' },
    { target: 'model-summary', title: 'Current registry', description: 'Check the active version and the latest registered evaluation.' },
    { target: 'version-comparison', title: 'Compare metrics', description: 'Compare PR-AUC, precision, and recall across registered versions.' },
    { target: 'version-registry', title: 'Version history', description: 'Review each version, its training time, and active status.' },
  ];
  return [
    { target: 'kpi-row', title: 'Key indicators', description: 'The dashboard summarizes transaction volume, flagged activity, risk, and the active model.' },
    { target: 'risk-charts', title: 'Risk distribution', description: 'Explore the distribution of model scores and transaction risk tiers.' },
    { target: 'riskiest-table', title: 'Investigate high-risk activity', description: 'Open a transaction to review its model score and explanation.' },
    { target: 'activity-feed', title: 'Recent activity', description: 'Follow the latest transactions and scoring events.' },
    { target: 'drift-overview', title: 'Drift signals', description: 'See monitored feature drift and open Drift for detailed PSI trends.' },
  ];
};

export const GuidedTourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { user } = useAuth();
  const username = user?.username;
  const [active, setActive] = useState(false);
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const previousUsername = React.useRef(username);
  const autoStartedForUser = React.useRef<string | null>(null);
  const pendingAutoTimer = React.useRef<number | null>(null);

  const startTour = useCallback(() => {
    if (pendingAutoTimer.current !== null) {
      window.clearTimeout(pendingAutoTimer.current);
      pendingAutoTimer.current = null;
    }
    if (username) {
      try { localStorage.setItem(`${SEEN_KEY_PREFIX}${username}`, 'true'); }
      catch { /* The tour remains usable when browser storage is unavailable. */ }
    }
    setSteps(stepsForRoute(location.pathname));
    setStepIndex(0);
    setActive(true);
  }, [location.pathname, username]);

  useEffect(() => {
    if (previousUsername.current !== username) {
      setActive(false);
      setTargetRect(null);
      previousUsername.current = username;
    }
    if (!username || autoStartedForUser.current === username) return;

    const seenKey = `${SEEN_KEY_PREFIX}${username}`;
    try {
      if (localStorage.getItem(seenKey)) return;
    } catch { /* Continue with an in-memory once-per-user guard. */ }

    pendingAutoTimer.current = window.setTimeout(() => {
      pendingAutoTimer.current = null;
      if (previousUsername.current !== username) return;
      autoStartedForUser.current = username;
      try { localStorage.setItem(seenKey, 'true'); }
      catch { /* The tour can still run when browser storage is unavailable. */ }
      startTour();
    }, 900);
    return () => {
      if (pendingAutoTimer.current !== null) {
        window.clearTimeout(pendingAutoTimer.current);
        pendingAutoTimer.current = null;
      }
    };
  }, [startTour, username]);

  const finish = useCallback(() => {
    setActive(false);
    setTargetRect(null);
  }, []);

  const move = useCallback((direction: number) => {
    const next = stepIndex + direction;
    if (next < 0) return;
    if (next >= steps.length) { finish(); return; }
    setStepIndex(next);
  }, [finish, stepIndex, steps.length]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let retryTimer: number | undefined;
    let attempts = 0;
    let element: HTMLElement | null = null;
    const findAndMeasure = () => {
      const currentStep = steps[stepIndex];
      if (!currentStep) { finish(); return; }
      element = document.querySelector<HTMLElement>(`[data-tour="${currentStep.target}"]`);
      if (!element && attempts < 8) {
        attempts += 1;
        retryTimer = window.setTimeout(findAndMeasure, 250);
        return;
      }
      if (cancelled) return;
      if (!element) {
        if (stepIndex < steps.length - 1) setStepIndex(index => index + 1);
        else finish();
        return;
      }
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      window.setTimeout(() => {
        if (!cancelled && element) setTargetRect(element.getBoundingClientRect());
      }, 180);
    };
    findAndMeasure();
    const update = () => { if (element) setTargetRect(element.getBoundingClientRect()); };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [active, finish, stepIndex, steps]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') finish(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [active, finish]);

  const value = useMemo(() => ({ startTour }), [startTour]);
  const currentStep = steps[stepIndex];
  const popoverWidth = Math.min(320, Math.max(260, window.innerWidth - 32));
  const popoverLeft = targetRect ? Math.max(16, Math.min(targetRect.left, window.innerWidth - popoverWidth - 16)) : 16;
  const popoverTop = targetRect
    ? (targetRect.bottom + 210 < window.innerHeight ? targetRect.bottom + 12 : Math.max(16, targetRect.top - 190))
    : 80;

  return <TourContext.Provider value={value}>
    {children}
    {active && currentStep && <>
      <div className="fixed inset-0 z-[69] pointer-events-none" aria-hidden="true"/>
      {targetRect && <div aria-hidden="true" className="pointer-events-none fixed z-[70] rounded-xl border-2 border-primary shadow-[0_0_0_9999px_rgba(3,7,18,0.68)] transition-all duration-200" style={{ top: targetRect.top - 5, left: targetRect.left - 5, width: targetRect.width + 10, height: targetRect.height + 10 }}/>}
      <section role="dialog" aria-modal="true" aria-labelledby="tour-title" className="fixed z-[71] w-[min(320px,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-4 text-text shadow-2xl" style={{ left: popoverLeft, top: popoverTop }}>
        <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-widest text-primary">Guided tour · {stepIndex + 1} of {steps.length}</p><h2 id="tour-title" className="mt-1 font-semibold">{currentStep.title}</h2></div><button type="button" onClick={finish} aria-label="Close tour" className="rounded-md p-1 text-muted hover:bg-surface-muted hover:text-text"><X className="h-4 w-4"/></button></div>
        <p className="mt-2 text-sm leading-relaxed text-muted">{currentStep.description}</p>
        <div className="mt-4 flex items-center justify-between"><button type="button" onClick={()=>move(-1)} disabled={stepIndex===0} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-muted hover:bg-surface-muted disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5"/>Back</button><button type="button" onClick={()=>move(1)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white">{stepIndex===steps.length-1?'Finish':'Next'}{stepIndex<steps.length-1&&<ArrowRight className="h-3.5 w-3.5"/>}</button></div>
      </section>
    </>}
  </TourContext.Provider>;
};

export const useGuidedTour = () => {
  const context = useContext(TourContext);
  if (!context) throw new Error('useGuidedTour must be used inside GuidedTourProvider');
  return context;
};
