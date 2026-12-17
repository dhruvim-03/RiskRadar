import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clipboard, Clock3, Copy, ShieldCheck, UserRound } from 'lucide-react';
import { transactionApi } from '../api/transactionApi';
import { ShapFeature, Transaction } from '../types';
import { useAuth } from '../context/AuthContext';
import { RiskBadge } from '../components/RiskBadge';
import { FraudGauge } from '../components/FraudGauge';
import { ShapBarChart } from '../components/ShapBarChart';
import { CardSkeleton } from '../components/LoadingSkeleton';
import { ErrorState } from '../components/ErrorState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/ui';
import { useAssistantPageContext } from '../context/AssistantPageContext';
import { formatDateTime } from '../lib/dateTime';

const LONG_TIMEOUT = 240_000;
const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });

export const TransactionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const { setTransaction } = useAssistantPageContext();
  const [tx, setTx] = useState<Transaction | null>(null);
  const [features, setFeatures] = useState<ShapFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedbackAction, setFeedbackAction] = useState<boolean | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    const numericId = Number(id);
    if (!id || !Number.isSafeInteger(numericId) || numericId <= 0) { setError('The transaction ID is invalid.'); setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const detail = await transactionApi.getTransactionDetail(numericId, LONG_TIMEOUT);
      setTx(detail);
      if (detail.shapTopFeatures?.length) setFeatures(detail.shapTopFeatures);
      else {
        try { const explanation = await transactionApi.getTransactionExplanation(numericId, LONG_TIMEOUT); setFeatures(explanation.shapTopFeatures || []); }
        catch { setFeatures([]); }
      }
    } catch (cause: any) {
      setError(cause?.response?.data?.message || 'The transaction could not be loaded. Please retry.');
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    setTransaction(tx ? {
      riskTier: tx.riskTier,
      fraudProbability: Number(tx.fraudProbability) || 0,
      shapTopFeatures: features.slice(0, 10).map(feature => ({
        feature: feature.feature,
        value: Number(feature.value) || 0,
        contribution: Number(feature.contribution) || 0,
      })),
    } : undefined);
  }, [features, setTransaction, tx]);

  const sendFeedback = async () => {
    if (!tx || feedbackAction === null) return;
    setUpdating(true);
    try {
      await transactionApi.updateFeedback(tx.transactionId, feedbackAction, LONG_TIMEOUT);
      setTx(current => current ? { ...current, isConfirmedFraud: feedbackAction } : current);
      toast({ title: 'Feedback saved', description: feedbackAction ? 'Marked as confirmed fraud.' : 'Marked as legitimate.', variant: 'success' });
      setFeedbackAction(null);
    } catch (cause: any) {
      toast({ title: 'Could not save feedback', description: cause?.response?.data?.message || 'Please try saving your feedback again.', variant: 'danger', duration: 7000 });
    } finally { setUpdating(false); }
  };

  const copyReference = async () => {
    if (!tx) return;
    try { await navigator.clipboard.writeText(tx.transactionRef); toast({ title: 'Reference copied', variant: 'success' }); }
    catch { toast({ title: 'Clipboard unavailable', description: 'Copy the reference manually from the header.', variant: 'warning' }); }
  };

  if (loading) return <div className="space-y-5"><div className="h-7 w-56 animate-pulse rounded bg-surface-muted"/><div className="grid gap-5 lg:grid-cols-2"><CardSkeleton/><CardSkeleton/></div></div>;
  if (error || !tx) return <ErrorState title="Transaction unavailable" message={error || 'No transaction data was returned.'} onRetry={() => void load()}/>;
  const orderedFeatures = [...features].sort((a,b)=>Math.abs(b.contribution)-Math.abs(a.contribution));
  const strongest = orderedFeatures[0];
  const reviewLabel = tx.isConfirmedFraud === true ? 'Confirmed fraud' : tx.isConfirmedFraud === false ? 'Marked legitimate' : 'Awaiting analyst review';

  return <div className="space-y-6 animate-fade-in">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3"><button onClick={()=>navigate(-1)} aria-label="Back" className="rounded-lg border border-border bg-surface p-2 text-muted hover:text-text"><ArrowLeft className="h-4 w-4"/></button><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h1 className="truncate font-mono text-xl font-bold text-text" data-tour="transaction-reference">{tx.transactionRef}</h1><button onClick={()=>void copyReference()} title="Copy transaction reference" aria-label="Copy transaction reference" className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-text"><Copy className="h-4 w-4"/></button><RiskBadge riskTier={tx.riskTier} size="lg"/></div><p className="mt-1 text-xs text-muted">Transaction #{tx.transactionId}</p></div></div>
      <Link to="/transactions" className="text-sm font-medium text-primary hover:underline">All transactions</Link>
    </div>

    <section className="grid gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-4" data-tour="transaction-summary">
      <div><p className="text-xs uppercase tracking-wide text-muted">Account</p><p className="mt-1 flex items-center gap-2 font-mono font-semibold text-text"><UserRound className="h-4 w-4 text-muted"/>{tx.accountId}</p></div>
      <div><p className="text-xs uppercase tracking-wide text-muted">Amount</p><p className="mt-1 text-xl font-bold text-text">{currency.format(tx.amount)}</p></div>
      <div><p className="text-xs uppercase tracking-wide text-muted">Transaction time</p><time dateTime={tx.transactionTime} title={formatDateTime(tx.transactionTime)} className="mt-1 block text-sm text-text">{formatDateTime(tx.transactionTime)}</time></div>
      <div><p className="text-xs uppercase tracking-wide text-muted">Merchant category</p><p className="mt-1 text-sm capitalize text-text">{tx.merchantCategory || 'Not provided'}</p></div>
    </section>

    <div className="grid gap-5 xl:grid-cols-[minmax(280px,.8fr)_minmax(0,1.5fr)]">
      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="transaction-gauge"><div className="flex items-center justify-between"><div><h2 className="font-semibold text-text">Fraud probability</h2><p className="mt-1 text-xs text-muted">Score returned by the active model</p></div><ShieldCheck className="h-5 w-5 text-primary"/></div><FraudGauge probability={Number(tx.fraudProbability)||0} riskTier={tx.riskTier}/><div className="rounded-lg bg-background p-3 text-xs text-muted">Model version <span className="font-mono font-semibold text-text">{tx.modelVersion || 'Not reported'}</span></div></section>
      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="transaction-shap"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold text-text">Why the model scored it this way</h2><p className="mt-1 text-xs text-muted">SHAP contributions show each feature’s direction and impact.</p></div>{isAdmin&&tx.modelVersion&&<Link to="/admin" className="text-xs text-primary hover:underline">Model details</Link>}</div>{strongest&&<p className="mt-4 rounded-lg border border-border bg-background px-3 py-2 text-sm text-text"><span className="font-mono font-semibold">{strongest.feature}</span> {strongest.contribution>0?'raised':'lowered'} the fraud risk the most.</p>}<div className="mt-4"><ShapBarChart features={orderedFeatures}/></div><p className="mt-3 text-[11px] text-muted">Positive contributions move the score toward fraud; negative contributions move it away.</p></section>
    </div>

    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="transaction-feedback"><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold text-text">Analyst feedback</h2><p className="mt-1 text-xs text-muted">Record the review outcome for this transaction.</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tx.isConfirmedFraud===true?'bg-red-500/10 text-red-600':tx.isConfirmedFraud===false?'bg-emerald-500/10 text-emerald-600':'bg-surface-muted text-muted'}`}>{reviewLabel}</span></div><div className="mt-5 flex flex-wrap gap-2"><button disabled={updating} onClick={()=>setFeedbackAction(true)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">Confirm fraud</button><button disabled={updating} onClick={()=>setFeedbackAction(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-text hover:bg-surface-muted disabled:opacity-50">Mark legitimate</button></div></section>
      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm"><div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary"/><h2 className="font-semibold text-text">Event timeline</h2></div><ol className="mt-4 space-y-4 border-l border-border pl-4 text-sm"><li><p className="font-medium text-text">Received</p><p className="text-xs text-muted">Receipt timestamp is not provided by the API.</p></li><li><p className="font-medium text-text">Scored</p><time dateTime={tx.scoredAt || undefined} className="text-xs text-muted">{tx.scoredAt ? formatDateTime(tx.scoredAt) : 'Scoring time not reported'}</time></li><li><p className="font-medium text-text">Reviewed</p><p className="text-xs text-muted">{tx.isConfirmedFraud===null||tx.isConfirmedFraud===undefined?'No review recorded':`${reviewLabel}. Review timestamp is not provided by the API.`}</p></li></ol></section>
    </div>

    <ConfirmDialog isOpen={feedbackAction!==null} title={feedbackAction?'Confirm fraud classification?':'Mark as legitimate?'} message={feedbackAction?'This records the analyst outcome as confirmed fraud.':'This records the analyst outcome as legitimate.'} confirmLabel={feedbackAction?'Confirm fraud':'Mark legitimate'} isDestructive={feedbackAction===true} isLoading={updating} onConfirm={()=>void sendFeedback()} onCancel={()=>!updating&&setFeedbackAction(null)}/>
  </div>;
};
