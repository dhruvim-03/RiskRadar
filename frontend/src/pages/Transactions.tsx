import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, ChevronLeft, ChevronRight, Clock3, Plus, RefreshCw, Search, X } from 'lucide-react';
import { transactionApi } from '../api/transactionApi';
import { ShapFeature, Transaction, TransactionPageResponse } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import { FraudGauge } from '../components/FraudGauge';
import { ShapBarChart } from '../components/ShapBarChart';
import { TableSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Drawer, Modal, useToast } from '../components/ui';

const LONG_TIMEOUT = 240_000;
const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const relativeDate = (value: string) => {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400], ['hour', 3_600], ['minute', 60]];
  for (const [unit, size] of units) if (Math.abs(seconds) >= size) return relativeTime.format(Math.round(seconds / size), unit);
  return relativeTime.format(seconds, 'second');
};
const makeRef = () => `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const nowLocalInput = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export const Transactions: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const { toast } = useToast();
  const riskTier = params.get('riskTier') || 'ALL';
  const search = params.get('search') || '';
  const startDate = params.get('startDate') || '';
  const endDate = params.get('endDate') || '';
  const page = Math.max(0, Number(params.get('page') || 0) || 0);
  const pageSize = [10, 15, 25, 50].includes(Number(params.get('size'))) ? Number(params.get('size')) : 15;
  const [searchInput, setSearchInput] = useState(search);
  const [data, setData] = useState<TransactionPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState<Transaction | null>(null);
  const [form, setForm] = useState({ transactionRef: makeRef(), accountId: '', amount: '', merchantCategory: '', transactionTime: nowLocalInput() });

  const updateParams = useCallback((updates: Record<string, string | null>, resetPage = false) => {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
    if (resetPage) next.delete('page');
    setParams(next, { replace: true });
  }, [params, setParams]);

  useEffect(() => setSearchInput(search), [search]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== search) updateParams({ search: searchInput.trim() || null }, true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  const queryKey = useMemo(() => params.toString(), [params]);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const current = new URLSearchParams(queryKey);
      const response = await transactionApi.getTransactions({
        riskTier: current.get('riskTier') || undefined,
        search: current.get('search') || undefined,
        startDate: current.get('startDate') ? new Date(`${current.get('startDate')}T00:00:00`).toISOString() : undefined,
        endDate: current.get('endDate') ? new Date(`${current.get('endDate')}T23:59:59.999`).toISOString() : undefined,
        page: Math.max(0, Number(current.get('page') || 0) || 0),
        size: [10, 15, 25, 50].includes(Number(current.get('size'))) ? Number(current.get('size')) : 15,
      }, LONG_TIMEOUT);
      setData(response);
    } catch (cause: any) {
      setError(cause?.response?.data?.message || 'The transaction service did not respond. Free-tier services can take a few minutes to wake up.');
    } finally { setLoading(false); }
  }, [queryKey]);

  useEffect(() => { void load(); }, [load]);

  const applyDate = (key: 'startDate' | 'endDate', value: string) => {
    const nextStart = key === 'startDate' ? value : startDate;
    const nextEnd = key === 'endDate' ? value : endDate;
    if (nextStart && nextEnd && nextStart > nextEnd) {
      toast({ title: 'Date range is invalid', description: 'The end date must be on or after the start date.', variant: 'warning' });
      return;
    }
    updateParams({ [key]: value || null }, true);
  };

  const clearFilters = () => { setSearchInput(''); setParams({ size: String(pageSize) }); };
  const openNewForm = () => {
    setForm({ transactionRef: makeRef(), accountId: '', amount: '', merchantCategory: '', transactionTime: nowLocalInput() });
    setResult(null); setSubmitError(''); setModalOpen(true);
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.accountId.trim() || !form.transactionRef.trim() || !Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) return;
    setSubmitting(true); setSubmitError('');
    try {
      const scored = await transactionApi.submitTransaction({
        transactionRef: form.transactionRef.trim(), accountId: form.accountId.trim(), amount: Number(form.amount),
        merchantCategory: form.merchantCategory || undefined, transactionTime: new Date(form.transactionTime).toISOString(),
      }, LONG_TIMEOUT);
      setResult(scored);
      toast({ title: 'Transaction scored', description: `${scored.transactionRef} received a ${scored.riskTier} risk score.`, variant: 'success' });
      void load();
    } catch (cause: any) {
      setSubmitError(cause?.response?.data?.message || 'Scoring is taking longer than expected or the service is unavailable. You can retry.');
    } finally { setSubmitting(false); }
  };

  return <div className="space-y-6 animate-fade-in">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Investigation workspace</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-text">Transactions</h1><p className="mt-1 text-sm text-muted">Search and review scored payment activity.</p></div>
      <button onClick={openNewForm} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary/90" data-tour="submit-transaction"><Plus className="h-4 w-4"/>Submit new transaction</button>
    </header>

    <section className="sticky top-3 z-20 space-y-3 rounded-xl border border-border bg-surface/95 p-4 shadow-sm backdrop-blur" data-tour="transaction-filters">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter by risk tier">{['ALL','LOW','MEDIUM','HIGH'].map(tier => <button key={tier} onClick={() => updateParams({ riskTier: tier === 'ALL' ? null : tier }, true)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${riskTier === tier ? 'border-primary bg-primary text-white' : 'border-border bg-background text-muted hover:text-text'}`}>{tier === 'ALL' ? 'All tiers' : tier}</button>)}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(180px,1fr)_auto_auto]">
          <label className="relative"><span className="sr-only">Search transactions</span><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted"/><input value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder="Search reference or account" className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-text outline-none focus:border-primary"/></label>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-2 text-xs text-muted"><span>From</span><input aria-label="Start date" type="date" value={startDate} onChange={e => applyDate('startDate',e.target.value)} className="min-w-0 bg-transparent py-2 text-text"/></label>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-2 text-xs text-muted"><span>To</span><input aria-label="End date" type="date" value={endDate} onChange={e => applyDate('endDate',e.target.value)} className="min-w-0 bg-transparent py-2 text-text"/></label>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted"><span>{data?.totalElements ?? 0} matching transactions</span><div className="flex items-center gap-3"><button onClick={clearFilters} className="inline-flex items-center gap-1 hover:text-text"><X className="h-3.5 w-3.5"/>Clear filters</button><button onClick={() => void load()} aria-label="Refresh transactions" className="rounded-md p-1.5 hover:bg-surface-muted hover:text-text"><RefreshCw className="h-4 w-4"/></button></div></div>
    </section>

    <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm" data-tour="transactions-table">
      {error ? <ErrorState message={error} onRetry={() => void load()}/> : loading ? <TableSkeleton rows={7}/> : !data?.content.length ? <EmptyState title="No transactions found" description="Try another search or clear the active filters." actionLabel="Clear filters" onAction={clearFilters}/> : <div className="max-h-[68vh] overflow-auto"><table className="w-full min-w-[850px] border-collapse text-left text-sm"><thead className="sticky top-0 z-10 bg-surface-muted text-xs uppercase tracking-wide text-muted"><tr>{['Reference / account','Amount','Risk','Fraud probability','Transaction time',''].map((label,i)=><th key={`${label}-${i}`} className={`border-b border-border px-4 py-3 font-semibold ${i===1?'text-right':''}`}>{label}</th>)}</tr></thead><tbody className="divide-y divide-border">{data.content.map(tx=>{const probability=Math.max(0,Math.min(1,Number(tx.fraudProbability)||0));return <tr key={tx.transactionId} tabIndex={0} onClick={()=>setSelected(tx)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(tx);}}} className="cursor-pointer transition-colors hover:bg-surface-muted/60 focus:bg-surface-muted/60"><td className="px-4 py-3"><div className="font-mono font-semibold text-text">{tx.transactionRef}</div><div className="mt-0.5 text-xs text-muted">{tx.accountId}</div></td><td className="px-4 py-3 text-right font-mono font-semibold text-text">{currency.format(tx.amount)}</td><td className="px-4 py-3"><RiskBadge riskTier={tx.riskTier} size="sm"/></td><td className="px-4 py-3"><div className="flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted"><div className={`h-full rounded-full ${probability<.3?'bg-emerald-500':probability<=.7?'bg-amber-500':'bg-red-500'}`} style={{width:`${probability*100}%`}}/></div><span className="w-10 font-mono text-xs text-muted">{(probability*100).toFixed(1)}%</span></div></td><td className="px-4 py-3 text-xs text-muted"><time dateTime={tx.transactionTime} title={new Date(tx.transactionTime).toLocaleString()}>{relativeDate(tx.transactionTime)}</time></td><td className="px-4 py-3 text-right text-muted"><ChevronRight className="ml-auto h-4 w-4"/></td></tr>})}</tbody></table></div>}
      {!!data?.content.length && !loading && <footer className="flex flex-col gap-3 border-t border-border px-4 py-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"><span>Page {page+1} of {Math.max(data.totalPages,1)} · {data.totalElements} total</span><div className="flex items-center gap-3"><label className="flex items-center gap-2">Rows<select value={pageSize} onChange={e=>updateParams({size:e.target.value},true)} className="rounded-md border border-border bg-background px-2 py-1.5 text-text"><option>10</option><option>15</option><option>25</option><option>50</option></select></label><button aria-label="Previous page" disabled={page===0} onClick={()=>updateParams({page:String(page-1)})} className="rounded-md border border-border p-1.5 disabled:opacity-40"><ChevronLeft className="h-4 w-4"/></button><button aria-label="Next page" disabled={page>=data.totalPages-1} onClick={()=>updateParams({page:String(page+1)})} className="rounded-md border border-border p-1.5 disabled:opacity-40"><ChevronRight className="h-4 w-4"/></button></div></footer>}
    </section>

    <Drawer open={!!selected} onClose={()=>setSelected(null)} side="right" size="md" title="Transaction overview" description="Quick review of this scored event." footer={selected&&<Link to={`/transactions/${selected.transactionId}`} onClick={()=>setSelected(null)} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white">Open full transaction<ArrowUpRight className="h-4 w-4"/></Link>}>
      {selected&&<div className="space-y-5"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-lg font-bold text-text">{selected.transactionRef}</p><p className="mt-1 text-sm text-muted">Account {selected.accountId}</p></div><RiskBadge riskTier={selected.riskTier}/></div><div className="rounded-xl border border-border bg-background p-4"><p className="text-xs uppercase tracking-wide text-muted">Amount</p><p className="mt-1 text-2xl font-bold text-text">{currency.format(selected.amount)}</p></div><FraudGauge probability={Number(selected.fraudProbability)||0} riskTier={selected.riskTier}/><div className="flex items-center gap-2 text-sm text-muted"><Clock3 className="h-4 w-4"/><time dateTime={selected.transactionTime} title={new Date(selected.transactionTime).toLocaleString()}>{relativeDate(selected.transactionTime)} · {new Date(selected.transactionTime).toLocaleString()}</time></div><div><h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Top scoring factors</h3><ShapBarChart features={selected.shapTopFeatures||[]}/></div></div>}
    </Drawer>

    <Modal open={modalOpen} onClose={()=>!submitting&&setModalOpen(false)} size="lg" title={result?'Transaction scored':'Submit new transaction'} description={result?'The service returned this risk assessment.':'Send a transaction to the live scoring service.'} closeOnBackdrop={!submitting} closeOnEscape={!submitting}>
      {result ? <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-3"><div><p className="font-mono font-semibold text-text">{result.transactionRef}</p><p className="text-xs text-muted">{result.accountId} · {currency.format(result.amount)}</p></div><RiskBadge riskTier={result.riskTier}/></div><div data-tour="submit-result-gauge"><FraudGauge probability={Number(result.fraudProbability)||0} riskTier={result.riskTier}/></div><div data-tour="submit-result-shap"><h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Model explanation</h3><ShapBarChart features={result.shapTopFeatures||[]}/></div><div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4"><button onClick={()=>{setModalOpen(false);setResult(null);}} className="rounded-lg border border-border px-4 py-2 text-sm text-text">Close</button><Link to={`/transactions/${result.transactionId}`} onClick={()=>setModalOpen(false)} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">View details</Link></div></div> : <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted"><div className="flex items-center gap-2 font-semibold text-text"><AlertCircle className="h-4 w-4 text-primary"/>Scoring can take a few minutes</div><p className="mt-1">The free-tier API may need time to wake up. Keep this window open while the request runs.</p></div>
        {submitError&&<div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600">{submitError}</div>}
        <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-text">Transaction reference<input required value={form.transactionRef} onChange={e=>setForm({...form,transactionRef:e.target.value})} className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-mono"/></label><label className="text-xs font-medium text-text">Account ID<input required value={form.accountId} onChange={e=>setForm({...form,accountId:e.target.value})} placeholder="Enter account ID" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"/></label><label className="text-xs font-medium text-text">Amount<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="0.00" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"/></label><label className="text-xs font-medium text-text">Merchant category<select value={form.merchantCategory} onChange={e=>setForm({...form,merchantCategory:e.target.value})} className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"><option value="">Choose category (optional)</option>{['grocery','dining','travel','electronics','fuel','healthcare','fashion','other'].map(value=><option key={value} value={value}>{value[0].toUpperCase()+value.slice(1)}</option>)}</select></label><label className="text-xs font-medium text-text sm:col-span-2">Transaction time<input required type="datetime-local" value={form.transactionTime} onChange={e=>setForm({...form,transactionTime:e.target.value})} className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"/><span className="mt-1 block font-normal text-muted">Submitted as an ISO UTC timestamp.</span></label></div>
        <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={submitting} onClick={()=>setModalOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-text disabled:opacity-50">Cancel</button><button type="submit" disabled={submitting} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{submitting?'Waiting for scoring service…':'Score transaction'}</button></div>
      </form>}
    </Modal>
  </div>;
};
