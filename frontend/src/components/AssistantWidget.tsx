import React, { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { Bot, Clipboard, Compass, LoaderCircle, RefreshCw, Send, Sparkles, Trash2, X } from 'lucide-react';
import { assistantApi, AssistantHistoryMessage } from '../api/assistantApi';
import { isColdStartOrNetworkError } from '../api/healthApi';
import { useAuth } from '../context/AuthContext';
import { useAssistantPageContext } from '../context/AssistantPageContext';

interface ChatMessage extends AssistantHistoryMessage {
  id: string;
  failed?: boolean;
  source?: 'llm' | 'fallback';
}

interface AssistantWidgetProps {
  onClose: () => void;
  onStartTour: () => void;
}

const lastTen = (messages: ChatMessage[]) => messages.slice(-10);

const readMessages = (key: string): ChatMessage[] => {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(key) || '[]');
    if (!Array.isArray(parsed)) return [];
    return lastTen(parsed.filter((item): item is ChatMessage => Boolean(item && typeof item.id === 'string' && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')));
  } catch { return []; }
};

const actionLabels = [
  'Explain this page',
  'What is PR-AUC?',
  'What does HIGH risk mean?',
  'How do I submit a transaction?',
  'What is drift?',
  "Explain this transaction's SHAP values",
];

const pageDescription = (pathname: string) => {
  if (pathname.startsWith('/transactions/') && pathname !== '/transactions') return 'I’m viewing a transaction detail page.';
  if (pathname.startsWith('/transactions')) return 'I’m on the transactions list.';
  if (pathname.startsWith('/drift')) return 'I’m on the drift monitoring page.';
  if (pathname.startsWith('/admin')) return 'I’m on the model administration page.';
  return 'I’m on the dashboard.';
};

export const AssistantWidget: React.FC<AssistantWidgetProps> = ({ onClose, onStartTour }) => {
  const location = useLocation();
  const { user } = useAuth();
  const { transaction } = useAssistantPageContext();
  const storageKey = `riskradar-assistant-chat-${user?.username || 'user'}`;
  const [messages, setMessages] = useState<ChatMessage[]>(() => readMessages(storageKey));
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorNotice, setErrorNotice] = useState('');
  const [copied, setCopied] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const apiContext = useMemo(() => ({
    route: `${location.pathname}${location.search}`.slice(0, 200),
    role: user?.role || 'ANALYST',
    ...(transaction ? { transaction } : {}),
  }), [location.pathname, location.search, transaction, user?.role]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(lastTen(messages).map(({ id, role, content, failed }) => ({ id, role, content, failed }))));
    } catch { /* Session storage can be unavailable in restricted browsing modes. */ }
  }, [messages, storageKey]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const sendRequest = async (message: string, history: AssistantHistoryMessage[]) => {
    const response = await assistantApi.chat({ message: message.slice(0, 1500), history: history.slice(-10), context: apiContext });
    return response;
  };

  const explainPagePrompt = () => `Explain this RiskRadar page and what I can do here. ${pageDescription(location.pathname)}`;

  const sendNewMessage = async (raw: string) => {
    const content = raw.trim();
    if (!content || busy) return;
    const priorHistory = messages.filter(message => !message.failed).map(({ role, content: text }) => ({ role, content: text })).slice(-10);
    const userMessage: ChatMessage = { id: `msg-${Date.now()}`, role: 'user', content };
    setMessages(current => lastTen([...current, userMessage]));
    setInput(''); setBusy(true); setErrorNotice('');
    try {
      const result = await sendRequest(content, priorHistory);
      setMessages(current => lastTen([...current, { id: `msg-${Date.now()}-reply`, role: 'assistant', content: result.reply, source: result.source }]));
    } catch (cause: any) {
      const status = cause?.response?.status;
      const message = status === 429
        ? 'You’ve reached the assistant limit of 20 messages per minute. Please try again shortly.'
        : cause?.response?.data?.message || (isColdStartOrNetworkError(cause)
          ? 'The assistant service is waking up or temporarily unreachable. Please retry shortly.'
          : 'The assistant could not complete that request. Please retry.');
      setMessages(current => lastTen(current.map(item => item.id === userMessage.id ? { ...item, failed: true } : item)));
      setErrorNotice(message);
    } finally { setBusy(false); }
  };

  const retry = async (messageIndex: number) => {
    const failedMessage = messages[messageIndex];
    if (!failedMessage || failedMessage.role !== 'user' || busy) return;
    const history = messages.slice(0, messageIndex).filter(message => !message.failed).map(({ role, content }) => ({ role, content })).slice(-10);
    setBusy(true); setErrorNotice('');
    try {
      const result = await sendRequest(failedMessage.content, history);
      setMessages(current => lastTen([...current.map(item => item.id === failedMessage.id ? { ...item, failed: false } : item), { id: `msg-${Date.now()}-reply`, role: 'assistant', content: result.reply, source: result.source }]));
    } catch (cause: any) {
      setErrorNotice(cause?.response?.status === 429 ? 'You’ve reached the assistant limit of 20 messages per minute. Please try again shortly.' : cause?.response?.data?.message || (isColdStartOrNetworkError(cause) ? 'The assistant service is waking up or temporarily unreachable. Please retry shortly.' : 'The assistant could not complete that request. Please retry.'));
    } finally { setBusy(false); }
  };

  const regenerate = async () => {
    if (busy) return;
    const replyIndex = messages.map(message => message.role).lastIndexOf('assistant');
    if (replyIndex < 0) return;
    const userIndex = messages.slice(0, replyIndex).map(message => message.role).lastIndexOf('user');
    if (userIndex < 0) return;
    const sourceMessage = messages[userIndex];
    const history = messages.slice(0, userIndex).filter(message => !message.failed).map(({ role, content }) => ({ role, content })).slice(-10);
    const oldReply = messages[replyIndex];
    setBusy(true); setErrorNotice('');
    try {
      const result = await sendRequest(sourceMessage.content, history);
      setMessages(current => current.map(message => message.id === oldReply.id ? { ...message, content: result.reply, source: result.source, failed: false } : message));
    } catch (cause: any) {
      setErrorNotice(cause?.response?.status === 429 ? 'You’ve reached the assistant limit of 20 messages per minute. Please try again shortly.' : cause?.response?.data?.message || (isColdStartOrNetworkError(cause) ? 'The assistant service is waking up or temporarily unreachable. Please retry shortly.' : 'Could not regenerate the response. Please retry.'));
    } finally { setBusy(false); }
  };

  const copy = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(message.id); window.setTimeout(() => setCopied(''), 1500);
    } catch { setErrorNotice('Clipboard access is unavailable in this browser.'); }
  };

  const clear = () => {
    setMessages([]); setErrorNotice('');
    try { sessionStorage.removeItem(storageKey); } catch { /* Ignore storage restrictions. */ }
  };

  const submit = (event: FormEvent) => { event.preventDefault(); void sendNewMessage(input); };
  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendNewMessage(input); }
    if (event.key === 'Escape') onClose();
  };

  return <section ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="assistant-title" onKeyDown={handlePanelKeyDown} className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-surface text-text sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(560px,calc(100dvh-3rem))] sm:w-[380px] sm:rounded-2xl sm:border sm:border-border sm:shadow-2xl" data-tour="assistant-panel">
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3.5"><div className="flex min-w-0 items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Bot className="h-5 w-5"/></div><div className="min-w-0"><h2 id="assistant-title" className="truncate text-sm font-bold">RiskRadar Assistant</h2><p className="text-[11px] text-muted">Risk analytics guide · Ctrl/⌘ K</p></div></div><div className="flex items-center gap-1"><button onClick={onStartTour} aria-label="Start guided tour" title="Start guided tour" className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-text"><Compass className="h-4 w-4"/></button><button onClick={clear} aria-label="Clear chat" title="Clear chat" className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-text"><Trash2 className="h-4 w-4"/></button><button onClick={onClose} aria-label="Close assistant" className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-text"><X className="h-4 w-4"/></button></div></header>

    <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
      {messages.length===0&&<div className="space-y-4"><div className="rounded-2xl rounded-tl-sm border border-border bg-background p-3.5 text-sm leading-relaxed"><p className="font-semibold text-text">Hi{user?.username?`, ${user.username}`:''} — I can help you use RiskRadar.</p><p className="mt-1 text-xs text-muted">Ask about fraud scores, SHAP explanations, drift, model metrics, or a page workflow.</p></div><div className="flex flex-wrap gap-2">{actionLabels.map(label=><button key={label} disabled={busy} onClick={()=>void sendNewMessage(label==='Explain this page'?explainPagePrompt():label)} className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-left text-[11px] font-medium text-primary transition hover:bg-primary/10 disabled:opacity-50">{label}</button>)}</div></div>}
      {messages.map((message,index)=><article key={message.id} className={`group max-w-[94%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${message.role==='user'?'ml-auto rounded-br-sm bg-primary text-white':'rounded-bl-sm border border-border bg-background text-text'}`}>
        {message.role==='assistant'?<div className="assistant-markdown"><ReactMarkdown components={{p:({children})=><p className="mb-2 last:mb-0">{children}</p>,ul:({children})=><ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,ol:({children})=><ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,li:({children})=><li className="pl-0.5">{children}</li>,strong:({children})=><strong className="font-semibold text-text">{children}</strong>,code:({children})=><code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-[.9em]">{children}</code>,a:({href,children})=><a href={href} target="_blank" rel="noreferrer" className="text-primary underline">{children}</a>}}>{message.content}</ReactMarkdown></div>:<p className="whitespace-pre-wrap">{message.content}</p>}
        {message.failed&&<div className="mt-2 flex items-center justify-between gap-2 border-t border-red-400/30 pt-2 text-xs text-red-700"><span>{errorNotice||'Message failed to send.'}</span><button onClick={()=>void retry(index)} disabled={busy} className="inline-flex shrink-0 items-center gap-1 font-semibold underline disabled:opacity-50"><RefreshCw className="h-3 w-3"/>Retry</button></div>}
        {message.role==='assistant'&&<div className="mt-2 flex items-center justify-between gap-3 border-t border-border/70 pt-1.5 text-[10px] text-muted"><span>{message.source==='fallback'?'RiskRadar FAQ':'AI guidance'}</span><div className="flex items-center gap-1"><button onClick={()=>void copy(message)} className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-surface-muted" aria-label="Copy response"><Clipboard className="h-3 w-3"/>{copied===message.id?'Copied':''}</button>{index===messages.map(item=>item.role).lastIndexOf('assistant')&&<button onClick={()=>void regenerate()} disabled={busy} className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-surface-muted disabled:opacity-50"><RefreshCw className="h-3 w-3"/>Regenerate</button>}</div></div>}
      </article>)}
      {busy&&<div className="flex max-w-[78%] items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-background px-3.5 py-3 text-xs text-muted" role="status"><LoaderCircle className="h-4 w-4 animate-spin text-primary"/>Waiting for a response…</div>}
      {errorNotice&&!messages.some(message=>message.failed)&&<p role="alert" className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2.5 text-xs text-amber-800 dark:text-amber-300">{errorNotice}</p>}
    </div>

    <div className="shrink-0 border-t border-border bg-surface px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-2.5"><form onSubmit={submit} className="flex items-end gap-2 rounded-xl border border-border bg-background p-2 focus-within:border-primary/60"><textarea ref={inputRef} value={input} onChange={event=>setInput(event.target.value.slice(0,1500))} onKeyDown={handleInputKeyDown} maxLength={1500} rows={1} placeholder="Ask RiskRadar Assistant…" aria-label="Message RiskRadar Assistant" className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-text outline-none placeholder:text-muted"/><button type="submit" disabled={busy||!input.trim()} aria-label="Send message" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"><Send className="h-4 w-4"/></button></form><div className="mt-2 flex items-center justify-between gap-2 px-1"><p className="text-[10px] text-muted">AI guidance only, not financial or legal advice.</p><button type="button" onClick={onStartTour} className="inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline"><Sparkles className="h-3 w-3"/>Guided tour</button></div></div>
  </section>;
};
