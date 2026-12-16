import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Bot } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AssistantWidget = lazy(() => import('./AssistantWidget').then(module => ({ default: module.AssistantWidget })));
const hasOpenedAssistant = (username?: string) => {
  try { return Boolean(sessionStorage.getItem(`riskradar-assistant-opened-${username || 'user'}`)); }
  catch { return false; }
};
const rememberAssistantOpen = (username?: string) => {
  try { sessionStorage.setItem(`riskradar-assistant-opened-${username || 'user'}`, 'true'); }
  catch { /* Continue even when session storage is unavailable. */ }
};

export const AssistantLauncher: React.FC<{ onStartTour: () => void }> = ({ onStartTour }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(() => !hasOpenedAssistant(user?.username));
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (wasOpen.current && !open) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    setOpen(false);
    setUnread(!hasOpenedAssistant(user?.username));
  }, [user?.username]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
        setUnread(false);
        rememberAssistantOpen(user?.username);
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user?.username]);

  const showPanel = () => {
    setOpen(true);
    setUnread(false);
    rememberAssistantOpen(user?.username);
  };

  return <>
    {!open && <button ref={launcherRef} type="button" onClick={showPanel} aria-label="Open RiskRadar Assistant" className="fixed bottom-4 right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-xl ring-1 ring-white/20 transition hover:scale-105 hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/30 sm:bottom-6 sm:right-6" data-tour="assistant-launcher"><Bot className="h-6 w-6"/><span className="sr-only">RiskRadar Assistant</span>{unread&&<span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-red-500" aria-label="Unread assistant message"/>}</button>}
    {open&&user?.username&&<Suspense fallback={<div className="fixed bottom-6 right-6 z-[80] rounded-lg bg-surface px-4 py-3 text-sm text-text shadow-xl" role="status">Loading assistant…</div>}><AssistantWidget key={user.username} onClose={close} onStartTour={()=>{close();onStartTour();}}/></Suspense>}
  </>;
};
