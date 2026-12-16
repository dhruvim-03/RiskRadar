import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Cpu,
  Download,
  ExternalLink,
  Gauge,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Timer,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardApi } from '../api/dashboardApi';
import { driftApi } from '../api/driftApi';
import { transactionApi, TransactionFilterParams } from '../api/transactionApi';
import { ChartSkeleton, TableSkeleton } from '../components/LoadingSkeleton';
import { RiskBadge } from '../components/RiskBadge';
import { Tooltip } from '../components/ui';
import { DashboardSummary, DriftMetric, Transaction } from '../types';
import { downloadChartAsPng, downloadCsv } from '../lib/dashboardExports';

const REQUEST_TIMEOUT_MS = 240_000;
const PAGE_SIZE = 200;
const PSI_THRESHOLD = 0.20;
const SCORE_BUCKETS = [
  { label: '0.0–0.2', min: 0, max: 0.2, color: '#22c55e' },
  { label: '0.2–0.4', min: 0.2, max: 0.4, color: '#84cc16' },
  { label: '0.4–0.6', min: 0.4, max: 0.6, color: '#f59e0b' },
  { label: '0.6–0.8', min: 0.6, max: 0.8, color: '#f97316' },
  { label: '0.8–1.0', min: 0.8, max: 1.01, color: '#ef4444' },
];
const TIER_COLORS: Record<string, string> = {
  LOW: '#22c55e',
  MEDIUM: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};
const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--surface-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  color: 'var(--text)',
  boxShadow: '0 12px 30px rgba(2, 6, 23, 0.16)',
  fontSize: 12,
};

type DatePreset = '7d' | '30d' | 'custom';
interface DateWindow {
  startDate?: string;
  endDate?: string;
  label: string;
  error?: string;
}
interface TransactionWindow {
  rows: Transaction[];
  total: number;
}
interface DriftSeries {
  name: string;
  latest: DriftMetric;
  points: Array<{ date: string; psi: number }>;
}

function localDateInput(daysAgo = 0): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function makeDateWindow(preset: DatePreset, customStart: string, customEnd: string): DateWindow {
  if (preset === 'custom') {
    if (!customStart || !customEnd) {
      return { label: 'Custom range', error: 'Choose both a start and end date.' };
    }
    const start = new Date(`${customStart}T00:00:00`);
    const end = new Date(`${customEnd}T23:59:59.999`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return { label: 'Custom range', error: 'The start date must be on or before the end date.' };
    }
    return {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      label: `${start.toLocaleDateString()} – ${end.toLocaleDateString()}`,
    };
  }

  const end = new Date();
  const start = new Date(end);
  const days = preset === '7d' ? 7 : 30;
  start.setDate(start.getDate() - days);
  return {
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    label: `Last ${days} days`,
  };
}

async function fetchTransactionWindow(startDate: string, endDate: string): Promise<TransactionWindow> {
  const baseParams: TransactionFilterParams = { startDate, endDate, page: 0, size: PAGE_SIZE };
  const firstPage = await transactionApi.getTransactions(baseParams, REQUEST_TIMEOUT_MS);
  const rows = [...firstPage.content];

  for (let page = 1; page < firstPage.totalPages; page += 4) {
    const pageNumbers = Array.from(
      { length: Math.min(4, firstPage.totalPages - page) },
      (_, index) => page + index
    );
    const pages = await Promise.all(
      pageNumbers.map((pageNumber) =>
        transactionApi.getTransactions(
          { ...baseParams, page: pageNumber },
          REQUEST_TIMEOUT_MS
        )
      )
    );
    pages.forEach((result) => rows.push(...result.content));
  }

  return { rows, total: firstPage.totalElements };
}

function getScoreDistribution(rows: Transaction[]) {
  return SCORE_BUCKETS.map((bucket) => ({
    bucket: bucket.label,
    count: rows.filter((transaction) => {
      const score = Number(transaction.fraudProbability);
      return score >= bucket.min && score < bucket.max;
    }).length,
    color: bucket.color,
  }));
}

function getTierBreakdown(rows: Transaction[]) {
  const counts = rows.reduce<Record<string, number>>((result, transaction) => {
    const tier = String(transaction.riskTier || 'LOW').toUpperCase();
    result[tier] = (result[tier] || 0) + 1;
    return result;
  }, {});
  return Object.entries(counts)
    .sort((a, b) => (TIER_COLORS[a[0]] ? Object.keys(TIER_COLORS).indexOf(a[0]) : 99)
      - (TIER_COLORS[b[0]] ? Object.keys(TIER_COLORS).indexOf(b[0]) : 99))
    .map(([name, value]) => ({ name, value, color: TIER_COLORS[name] || '#64748b' }));
}

function getTransactionsOverTime(rows: Transaction[], startDate?: string, endDate?: string) {
  if (!startDate || !endDate) return [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  const dayMs = 24 * 60 * 60 * 1000;
  const spanDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / dayMs));
  const bucketDays = spanDays > 90 ? 7 : 1;
  const startOfDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const count = Math.ceil(spanDays / bucketDays);
  const buckets = Array.from({ length: count }, (_, index) => {
    const date = new Date(startOfDay.getTime() + index * bucketDays * dayMs);
    return {
      key: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString([], { month: 'short', day: 'numeric' }),
      transactions: 0,
    };
  });

  rows.forEach((transaction) => {
    const time = new Date(transaction.transactionTime).getTime();
    if (!Number.isFinite(time)) return;
    const index = Math.floor((time - startOfDay.getTime()) / (bucketDays * dayMs));
    if (index >= 0 && index < buckets.length) buckets[index].transactions += 1;
  });
  return buckets;
}

function getDriftSeries(metrics: DriftMetric[]): DriftSeries[] {
  const grouped = metrics.reduce<Record<string, DriftMetric[]>>((result, metric) => {
    (result[metric.featureName] ||= []).push(metric);
    return result;
  }, {});
  return Object.entries(grouped)
    .map(([name, values]) => {
      const ordered = [...values].sort(
        (a, b) => new Date(a.windowEnd).getTime() - new Date(b.windowEnd).getTime()
      );
      return {
        name,
        latest: ordered[ordered.length - 1],
        points: ordered.map((metric) => ({
          date: metric.windowEnd,
          psi: Number(metric.driftScore),
        })),
      };
    })
    .sort((a, b) => Number(b.latest.thresholdBreached) - Number(a.latest.thresholdBreached)
      || Number(b.latest.driftScore) - Number(a.latest.driftScore));
}

function getErrorMessage(error: unknown): string {
  const responseMessage = (error as { response?: { data?: { message?: string } } })
    ?.response?.data?.message;
  if (responseMessage) return responseMessage;
  return 'The API did not respond. Free-tier services can take a few minutes to wake; retry after the connection returns.';
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString();
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatTimestamp(value?: string | null): string {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function useReducedMotionPreference(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

interface CountValueProps {
  value: number;
  format: (value: number) => string;
  reducedMotion: boolean;
}

const CountValue: React.FC<CountValueProps> = ({ value, format, reducedMotion }) => {
  const [displayValue, setDisplayValue] = useState(reducedMotion ? value : 0);
  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      return;
    }
    const started = performance.now();
    const duration = 650;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(value * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [format, reducedMotion, value]);

  return <span className="tabular-nums">{format(displayValue)}</span>;
};

interface KpiCardProps {
  label: string;
  help: string;
  icon: React.ReactNode;
  value: number | string | null;
  format?: (value: number) => string;
  loading: boolean;
  colorClass: string;
  footnote: string;
  reducedMotion: boolean;
}

const KpiCard: React.FC<KpiCardProps> = ({
  label,
  help,
  icon,
  value,
  format = formatNumber,
  loading,
  colorClass,
  footnote,
  reducedMotion,
}) => (
  <article className="metric-card rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5" aria-label={label}>
    {loading ? (
      <div className="animate-pulse space-y-4" aria-label={`Loading ${label}`}>
        <div className="flex justify-between"><div className="h-3 w-28 rounded bg-surface-muted" /><div className="h-9 w-9 rounded-xl bg-surface-muted" /></div>
        <div className="h-8 w-32 rounded bg-surface-muted" />
        <div className="h-3 w-24 rounded bg-surface-muted" />
      </div>
    ) : (
      <>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <h2 className="truncate text-[10px] font-bold uppercase tracking-[0.13em] text-muted sm:text-[11px]">{label}</h2>
            <Tooltip content={help} placement="top">
              <button type="button" aria-label={`About ${label}`} className="rounded-full text-muted hover:text-primary focus:text-primary">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </Tooltip>
          </div>
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${colorClass}`} aria-hidden="true">
            {icon}
          </div>
        </div>
        <div className="mt-4 min-h-9 truncate font-mono text-[1.65rem] font-semibold leading-tight tracking-tight text-text sm:text-3xl">
          {typeof value === 'number' ? <CountValue value={value} format={format} reducedMotion={reducedMotion} /> : value || '—'}
        </div>
        <p className="mt-2 truncate text-[11px] text-muted">{footnote}</p>
      </>
    )}
  </article>
);

interface ChartPanelProps {
  title: string;
  description: string;
  tour: string;
  chartRef: React.RefObject<HTMLDivElement>;
  onExport: () => void;
  children: React.ReactNode;
  className?: string;
}

const ChartPanel: React.FC<ChartPanelProps> = ({
  title,
  description,
  tour,
  chartRef,
  onExport,
  children,
  className = '',
}) => (
  <section className={`rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 ${className}`} data-tour={tour}>
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-semibold text-text">{title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>
      </div>
      <button
        type="button"
        onClick={onExport}
        aria-label={`Download ${title} chart as PNG`}
        title="Download chart as PNG"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">PNG</span>
      </button>
    </div>
    <div ref={chartRef} data-chart-surface className="min-h-[250px] rounded-xl bg-surface">
      {children}
    </div>
  </section>
);

const ChartEmpty: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex min-h-[250px] flex-col items-center justify-center gap-2 px-4 text-center text-muted">
    <Activity className="h-6 w-6 opacity-50" aria-hidden="true" />
    <p className="text-sm">{message}</p>
  </div>
);

const PanelFailure: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 px-4 text-center" role="alert">
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-risk-medium-bg text-risk-medium">
      <AlertCircle className="h-5 w-5" aria-hidden="true" />
    </span>
    <p className="max-w-sm text-sm text-muted">{message}</p>
    <button type="button" onClick={onRetry} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-subtle">
      Retry dashboard data
    </button>
  </div>
);

export const Dashboard: React.FC = () => {
  const [preset, setPreset] = useState<DatePreset>('7d');
  const [customStart, setCustomStart] = useState(() => localDateInput(6));
  const [customEnd, setCustomEnd] = useState(() => localDateInput());
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionTotal, setTransactionTotal] = useState(0);
  const [driftMetrics, setDriftMetrics] = useState<DriftMetric[]>([]);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [transactionsError, setTransactionsError] = useState<string | null>(null);
  const [driftError, setDriftError] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [loadingDrift, setLoadingDrift] = useState(true);
  const [slowStart, setSlowStart] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const requestId = useRef(0);
  const scoreChartRef = useRef<HTMLDivElement>(null);
  const tierChartRef = useRef<HTMLDivElement>(null);
  const timeChartRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotionPreference();

  const dateWindow = useMemo(
    () => makeDateWindow(preset, customStart, customEnd),
    [customEnd, customStart, preset]
  );

  const fetchData = useCallback(async () => {
    const id = ++requestId.current;
    if (dateWindow.error || !dateWindow.startDate || !dateWindow.endDate) return;

    setLoadingSummary(true);
    setLoadingTransactions(true);
    setLoadingDrift(true);
    setSummaryError(null);
    setTransactionsError(null);
    setDriftError(null);
    setSlowStart(false);
    const slowTimer = window.setTimeout(() => setSlowStart(true), 12_000);

    const [summaryResult, transactionResult, driftResult] = await Promise.allSettled([
      dashboardApi.getSummary(REQUEST_TIMEOUT_MS),
      fetchTransactionWindow(dateWindow.startDate, dateWindow.endDate),
      driftApi.getMetrics(undefined, REQUEST_TIMEOUT_MS),
    ]);
    window.clearTimeout(slowTimer);
    if (id !== requestId.current) return;

    if (summaryResult.status === 'fulfilled') {
      setSummary(summaryResult.value);
      setSummaryError(null);
    } else {
      setSummaryError(getErrorMessage(summaryResult.reason));
    }

    if (transactionResult.status === 'fulfilled') {
      setTransactions(transactionResult.value.rows);
      setTransactionTotal(transactionResult.value.total);
      setTransactionsError(null);
    } else {
      setTransactionsError(getErrorMessage(transactionResult.reason));
    }

    if (driftResult.status === 'fulfilled') {
      setDriftMetrics(driftResult.value);
      setDriftError(null);
    } else {
      setDriftError(getErrorMessage(driftResult.reason));
    }

    setLastUpdated(new Date());
    setLoadingSummary(false);
    setLoadingTransactions(false);
    setLoadingDrift(false);
    setSlowStart(false);
  }, [dateWindow]);

  useEffect(() => {
    void fetchData();
    return () => {
      requestId.current += 1;
    };
  }, [fetchData]);

  const scoreDistribution = useMemo(() => getScoreDistribution(transactions), [transactions]);
  const tierBreakdown = useMemo(() => getTierBreakdown(transactions), [transactions]);
  const timeSeries = useMemo(
    () => getTransactionsOverTime(transactions, dateWindow.startDate, dateWindow.endDate),
    [dateWindow.endDate, dateWindow.startDate, transactions]
  );
  const driftSeries = useMemo(() => getDriftSeries(driftMetrics), [driftMetrics]);
  const alertCount = transactions.filter((transaction) =>
    ['HIGH', 'CRITICAL'].includes(String(transaction.riskTier).toUpperCase())
  ).length;
  const flaggedRate = transactionTotal > 0 ? alertCount / transactionTotal : 0;
  const averageProbability = transactions.length > 0
    ? transactions.reduce((sum, transaction) => sum + Number(transaction.fraudProbability || 0), 0) / transactions.length
    : 0;
  const latestScoredAt = transactions
    .map((transaction) => transaction.scoredAt)
    .filter((value): value is string => Boolean(value))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];
  const riskiestTransactions = useMemo(
    () => [...transactions]
      .sort((a, b) => Number(b.fraudProbability) - Number(a.fraudProbability))
      .slice(0, 8),
    [transactions]
  );
  const recentActivity = useMemo(
    () => [...transactions]
      .sort((a, b) => new Date(b.scoredAt || b.transactionTime).getTime() - new Date(a.scoredAt || a.transactionTime).getTime())
      .slice(0, 6),
    [transactions]
  );
  const breachedFeatureCount = driftSeries.filter((series) => series.latest.thresholdBreached).length;
  const dateRangeError = dateWindow.error;

  const exportChart = useCallback(async (ref: React.RefObject<HTMLDivElement>, filename: string) => {
    if (!ref.current) return;
    const background = getComputedStyle(ref.current).backgroundColor || 'white';
    await downloadChartAsPng(ref.current, filename, background);
  }, []);

  const exportTransactionsCsv = () => {
    downloadCsv(`riskradar-riskiest-${preset}.csv`, [
      ['Transaction ref', 'Account ID', 'Amount', 'Risk tier', 'Fraud probability', 'Transaction time'],
      ...riskiestTransactions.map((transaction) => [
        transaction.transactionRef,
        transaction.accountId,
        Number(transaction.amount).toFixed(2),
        transaction.riskTier,
        Number(transaction.fraudProbability).toFixed(5),
        transaction.transactionTime,
      ]),
    ]);
  };

  return (
    <div className="space-y-5 pb-8 sm:space-y-6" data-tour="dashboard-page">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#101c35] via-[#172b4d] to-[#244a70] p-5 text-white shadow-lg shadow-slate-950/10 sm:rounded-3xl sm:p-7 lg:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10 shadow-[0_0_0_32px_rgba(255,255,255,0.025),0_0_0_64px_rgba(255,255,255,0.02)]" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/[0.08] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-100">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Live fraud operations
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl">Risk, in focus.</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">
              A current view of scored transactions, emerging alerts, and feature drift.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-xs text-blue-100/90">
              <span className={`h-2 w-2 rounded-full ${slowStart ? 'animate-pulse bg-amber-300' : 'bg-emerald-300'}`} />
              {slowStart ? 'Waiting for API to wake' : 'Live API data'}
            </div>
            <button
              type="button"
              onClick={() => void fetchData()}
              disabled={loadingSummary || loadingTransactions || loadingDrift || Boolean(dateRangeError)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${(loadingSummary || loadingTransactions || loadingDrift) ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh data
            </button>
            <Link
              to="/transactions"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-xs font-bold text-[#10203a] shadow-lg shadow-cyan-950/20 transition-colors hover:bg-cyan-200"
            >
              Open transactions <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="relative mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-blue-100/70">
          <span className="inline-flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" /> Model {summary?.activeModelVersion || 'unavailable'}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" /> Refreshed {lastUpdated?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || '—'}</span>
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" /> {dateWindow.label}</span>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-3 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-4" data-tour="date-range">
        <div className="mb-2 flex items-center gap-2 sm:mb-0">
          <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-xs font-semibold text-text">Dashboard window</span>
          <span className="hidden text-[11px] text-muted md:inline">Applied to transaction queries; summary model version remains current.</span>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-xl bg-surface-muted p-1" role="group" aria-label="Select dashboard date range">
            {(['7d', '30d', 'custom'] as DatePreset[]).map((range) => (
              <button
                key={range}
                type="button"
                aria-pressed={preset === range}
                onClick={() => setPreset(range)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${preset === range ? 'bg-surface text-primary shadow-sm' : 'text-muted hover:text-text'}`}
              >
                {range === 'custom' ? 'Custom' : range.toUpperCase()}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="dashboard-start-date">Start date</label>
              <input id="dashboard-start-date" type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} className="min-w-0 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-text" />
              <span className="text-xs text-muted">to</span>
              <label className="sr-only" htmlFor="dashboard-end-date">End date</label>
              <input id="dashboard-end-date" type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} className="min-w-0 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-text" />
            </div>
          )}
        </div>
        {dateRangeError && <p className="mt-2 text-xs text-risk-critical sm:mt-0" role="alert">{dateRangeError}</p>}
      </section>

      {slowStart && (
        <div className="flex items-start gap-3 rounded-xl border border-risk-medium-border bg-risk-medium-bg p-3 text-sm text-text" role="status" aria-live="polite">
          <Timer className="mt-0.5 h-4 w-4 shrink-0 text-risk-medium" aria-hidden="true" />
          <p>The free-tier API is taking longer to wake. This page will keep waiting for the live response; typical cold starts can take 2–3 minutes.</p>
        </div>
      )}

      {(summaryError || transactionsError || driftError) && (
        <div className="flex flex-col gap-2 rounded-xl border border-risk-medium-border bg-risk-medium-bg p-3 text-xs text-text sm:flex-row sm:items-center sm:justify-between" role="status">
          <span className="inline-flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-risk-medium" aria-hidden="true" /> Some live panels could not be refreshed. {summaryError || transactionsError || driftError}</span>
          <button type="button" onClick={() => void fetchData()} className="shrink-0 font-semibold text-primary underline underline-offset-2">Retry all panels</button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6" data-tour="kpi-row" aria-label="Key performance indicators">
        <KpiCard
          label="Total transactions"
          help="Transactions returned by the backend for the selected date window."
          icon={<Activity className="h-4 w-4" />}
          value={transactionsError ? null : transactionTotal}
          loading={loadingTransactions}
          colorClass="bg-indigo-500/10 text-indigo-500"
          footnote={dateWindow.label}
          reducedMotion={reducedMotion}
        />
        <KpiCard
          label="Flagged rate"
          help="HIGH or CRITICAL rows divided by all transactions in the selected date window."
          icon={<AlertTriangle className="h-4 w-4" />}
          value={transactionsError ? null : flaggedRate}
          format={formatPercent}
          loading={loadingTransactions}
          colorClass="bg-risk-high-bg text-risk-high"
          footnote={`${formatNumber(alertCount)} high-risk alerts`}
          reducedMotion={reducedMotion}
        />
        <KpiCard
          label="Avg fraud probability"
          help="Mean fraud probability across transactions returned for the selected date window."
          icon={<Gauge className="h-4 w-4" />}
          value={transactionsError || transactions.length === 0 ? (transactionsError ? null : 0) : averageProbability}
          format={formatPercent}
          loading={loadingTransactions}
          colorClass="bg-risk-medium-bg text-risk-medium"
          footnote="Average model score"
          reducedMotion={reducedMotion}
        />
        <KpiCard
          label="Active model version"
          help="Currently active model version reported by the dashboard summary endpoint."
          icon={<Cpu className="h-4 w-4" />}
          value={summary?.activeModelVersion || null}
          loading={loadingSummary}
          colorClass="bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"
          footnote={summaryError ? 'Model status unavailable' : 'Reported by the backend'}
          reducedMotion={reducedMotion}
        />
        <KpiCard
          label="High / critical alerts"
          help="Count of HIGH or CRITICAL tier transactions in the selected date window."
          icon={<ShieldAlert className="h-4 w-4" />}
          value={transactionsError ? null : alertCount}
          loading={loadingTransactions}
          colorClass="bg-red-500/10 text-red-500"
          footnote="Review priority queue"
          reducedMotion={reducedMotion}
        />
        <KpiCard
          label="Last scored"
          help="Most recent scoredAt timestamp returned for transactions in the selected date window."
          icon={<Clock3 className="h-4 w-4" />}
          value={transactionsError ? null : latestScoredAt ? formatTimestamp(latestScoredAt) : 'No score time'}
          loading={loadingTransactions}
          colorClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
          footnote="From transaction scoring time"
          reducedMotion={reducedMotion}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2" data-tour="risk-charts">
        <ChartPanel
          title="Risk score distribution"
          description="Live transaction counts by predicted fraud probability. Lower scores are green; higher scores move to red."
          tour="risk-chart"
          chartRef={scoreChartRef}
          onExport={() => void exportChart(scoreChartRef, 'risk-score-distribution.png')}
        >
          {loadingTransactions ? <ChartSkeleton /> : transactionsError ? <PanelFailure message={transactionsError} onRetry={() => void fetchData()} /> : scoreDistribution.length === 0 || transactionTotal === 0 ? <ChartEmpty message="No transactions in this date window." /> : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={scoreDistribution} margin={{ top: 10, right: 12, left: 0, bottom: 22 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} label={{ value: 'Fraud probability', position: 'insideBottom', offset: -12, fill: 'var(--muted)', fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} width={38} label={{ value: 'Transactions', angle: -90, position: 'insideLeft', fill: 'var(--muted)', fontSize: 10 }} />
                <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value) => [formatNumber(Number(value)), 'Transactions']} labelFormatter={(label) => `Score ${label}`} />
                <Bar dataKey="count" name="Transactions" radius={[7, 7, 0, 0]} maxBarSize={64}>
                  {scoreDistribution.map((bucket) => <Cell key={bucket.bucket} fill={bucket.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>

        <ChartPanel
          title="Risk tier breakdown"
          description="Share of live transactions by the risk tier assigned by the scoring service."
          tour="risk-tier-chart"
          chartRef={tierChartRef}
          onExport={() => void exportChart(tierChartRef, 'risk-tier-breakdown.png')}
        >
          {loadingTransactions ? <ChartSkeleton /> : transactionsError ? <PanelFailure message={transactionsError} onRetry={() => void fetchData()} /> : tierBreakdown.length === 0 ? <ChartEmpty message="No scored transactions in this date window." /> : (
            <div className="relative h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={tierBreakdown} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="82%" paddingAngle={3} stroke="var(--surface)" strokeWidth={3}>
                    {tierBreakdown.map((tier) => <Cell key={tier.name} fill={tier.color} />)}
                  </Pie>
                  <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value, name) => [formatNumber(Number(value)), name]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-5">
                <span className="font-mono text-2xl font-semibold text-text">{formatNumber(transactions.length)}</span>
                <span className="text-[10px] uppercase tracking-widest text-muted">transactions</span>
              </div>
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-x-4 gap-y-1">
                {tierBreakdown.map((tier) => (
                  <span key={tier.name} className="inline-flex items-center gap-1.5 text-[10px] text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tier.color }} />{tier.name} {formatNumber(tier.value)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartPanel>

        <ChartPanel
          title="Transactions over time"
          description="Transaction volume from the selected date window, grouped by day or week."
          tour="transactions-over-time"
          chartRef={timeChartRef}
          onExport={() => void exportChart(timeChartRef, 'transactions-over-time.png')}
          className="xl:col-span-2"
        >
          {loadingTransactions ? <ChartSkeleton /> : transactionsError ? <PanelFailure message={transactionsError} onRetry={() => void fetchData()} /> : transactions.length === 0 ? <ChartEmpty message="No transaction activity for this date window." /> : (
            <ResponsiveContainer width="100%" height={270}>
              <AreaChart data={timeSeries} margin={{ top: 12, right: 14, left: 2, bottom: 18 }}>
                <defs>
                  <linearGradient id="transactionVolumeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} minTickGap={14} label={{ value: timeSeries.length && timeSeries.length < 10 ? 'Date' : 'Date range', position: 'insideBottom', offset: -12, fill: 'var(--muted)', fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} width={42} label={{ value: 'Transactions', angle: -90, position: 'insideLeft', fill: 'var(--muted)', fontSize: 10 }} />
                <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value) => [formatNumber(Number(value)), 'Transactions']} labelFormatter={(label) => `Period: ${label}`} />
                <Legend verticalAlign="top" align="right" height={24} wrapperStyle={{ fontSize: 11, color: 'var(--muted)' }} />
                <Area type="monotone" name="Transactions" dataKey="transactions" stroke="#38bdf8" strokeWidth={2.5} fill="url(#transactionVolumeFill)" activeDot={{ r: 5, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>
      </div>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 xl:col-span-2" data-tour="riskiest-table">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-text">Highest-risk transactions</h2>
                <Tooltip content="Sorted by fraud probability from transactions returned for the selected date window." placement="top">
                  <button type="button" aria-label="About highest-risk transaction ordering" className="text-muted hover:text-primary"><Info className="h-3.5 w-3.5" aria-hidden="true" /></button>
                </Tooltip>
              </div>
              <p className="mt-0.5 text-xs text-muted">The riskiest records in the live result set · {dateWindow.label}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={exportTransactionsCsv} disabled={loadingTransactions || transactionsError !== null || riskiestTransactions.length === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted hover:bg-surface-muted hover:text-text disabled:opacity-40">
                <Download className="h-3.5 w-3.5" aria-hidden="true" /> CSV
              </button>
              <Link to="/transactions?riskTier=HIGH" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">All alerts <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
            </div>
          </div>

          {loadingTransactions ? <TableSkeleton rows={5} /> : transactionsError ? <PanelFailure message={transactionsError} onRetry={() => void fetchData()} /> : riskiestTransactions.length === 0 ? (
            <div className="py-6"><div className="rounded-xl border border-dashed border-border p-6 text-center"><ShieldCheck className="mx-auto h-6 w-6 text-risk-low" aria-hidden="true" /><p className="mt-2 text-sm font-medium text-text">No transactions to review</p><p className="mt-1 text-xs text-muted">New scores will appear here for this date window.</p></div></div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead className="bg-surface-muted/70 text-[10px] uppercase tracking-wider text-muted">
                  <tr><th className="px-3 py-3 font-semibold">Reference</th><th className="px-3 py-3 font-semibold">Account</th><th className="px-3 py-3 text-right font-semibold">Amount</th><th className="px-3 py-3 text-right font-semibold">Probability</th><th className="px-3 py-3 font-semibold">Tier</th><th className="px-3 py-3 font-semibold">Scored</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {riskiestTransactions.map((transaction) => (
                    <tr key={transaction.transactionId} className="transition-colors hover:bg-surface-muted/50">
                      <td className="px-3 py-3 font-mono font-semibold"><Link to={`/transactions/${transaction.transactionId}`} className="text-primary hover:underline">{transaction.transactionRef}</Link></td>
                      <td className="max-w-[140px] truncate px-3 py-3 font-mono text-muted">{transaction.accountId}</td>
                      <td className="px-3 py-3 text-right font-mono text-text">${Number(transaction.amount).toFixed(2)}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-text">{formatPercent(Number(transaction.fraudProbability))}</td>
                      <td className="px-3 py-3"><RiskBadge riskTier={transaction.riskTier} size="sm" /></td>
                      <td className="whitespace-nowrap px-3 py-3 text-muted">{formatTimestamp(transaction.scoredAt || transaction.transactionTime)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5" data-tour="activity-feed">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-text">Recent activity</h2>
              <p className="mt-0.5 text-xs text-muted">Latest scoring events in this window</p>
            </div>
            <span className="rounded-full bg-primary-subtle px-2 py-1 text-[10px] font-bold text-primary">LIVE FEED</span>
          </div>
          {loadingTransactions ? (
            <div className="space-y-4 animate-pulse">{Array.from({ length: 5 }).map((_, index) => <div key={index} className="flex gap-3"><div className="h-8 w-8 rounded-full bg-surface-muted" /><div className="flex-1 space-y-2"><div className="h-3 w-32 rounded bg-surface-muted" /><div className="h-3 w-full rounded bg-surface-muted" /></div></div>)}</div>
          ) : transactionsError ? <PanelFailure message={transactionsError} onRetry={() => void fetchData()} /> : recentActivity.length === 0 ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center text-center"><Sparkles className="h-6 w-6 text-muted/60" aria-hidden="true" /><p className="mt-2 text-sm font-medium text-text">Nothing new yet</p><p className="mt-1 text-xs text-muted">Scored transactions will show up here.</p></div>
          ) : (
            <ol className="space-y-0">
              {recentActivity.map((transaction, index) => {
                const tier = String(transaction.riskTier || 'LOW').toUpperCase();
                const flagged = ['HIGH', 'CRITICAL'].includes(tier);
                return (
                  <li key={transaction.transactionId} className="relative flex gap-3 pb-4 last:pb-0">
                    {index < recentActivity.length - 1 && <span className="absolute bottom-0 left-[15px] top-8 w-px bg-border" aria-hidden="true" />}
                    <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${flagged ? 'bg-risk-high-bg text-risk-high' : 'bg-primary-subtle text-primary'}`}>
                      {flagged ? <ShieldAlert className="h-4 w-4" aria-hidden="true" /> : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/transactions/${transaction.transactionId}`} className="truncate text-xs font-semibold text-text hover:text-primary">{transaction.transactionRef}</Link>
                        <span className="shrink-0 text-[10px] text-muted">{new Date(transaction.scoredAt || transaction.transactionTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted">{flagged ? 'Flagged for priority review' : 'Transaction scored'} · {formatPercent(Number(transaction.fraudProbability))} probability</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5" data-tour="drift-overview">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-text">Drift overview</h2>
              <Tooltip content={`Population Stability Index across monitored features. An alert triggers when PSI exceeds ${PSI_THRESHOLD.toFixed(2)}.`} placement="top">
                <button type="button" aria-label="About population stability index" className="text-muted hover:text-primary"><Info className="h-3.5 w-3.5" aria-hidden="true" /></button>
              </Tooltip>
            </div>
            <p className="mt-0.5 text-xs text-muted">Feature PSI history · alert threshold {PSI_THRESHOLD.toFixed(2)}</p>
          </div>
          {!loadingDrift && !driftError && (
            <div className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${breachedFeatureCount ? 'border-risk-high-border bg-risk-high-bg text-risk-high' : 'border-risk-low-border bg-risk-low-bg text-risk-low'}`}>
              {breachedFeatureCount ? <AlertTriangle className="h-4 w-4" aria-hidden="true" /> : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              {breachedFeatureCount} {breachedFeatureCount === 1 ? 'feature' : 'features'} breaching threshold
            </div>
          )}
        </div>
        {loadingDrift ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-20 animate-pulse rounded-xl border border-border bg-surface-muted/50" />)}</div>
        ) : driftError ? <PanelFailure message={driftError} onRetry={() => void fetchData()} /> : driftSeries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center"><TrendingUp className="mx-auto h-6 w-6 text-muted/60" aria-hidden="true" /><p className="mt-2 text-sm font-medium text-text">No drift history yet</p><p className="mt-1 text-xs text-muted">The backend will show feature PSI after drift metrics are recorded.</p></div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {driftSeries.map((series) => <DriftFeatureRow key={series.name} series={series} onExport={exportChart} />)}
          </div>
        )}
      </section>
    </div>
  );
};

interface DriftFeatureRowProps {
  series: DriftSeries;
  onExport: (ref: React.RefObject<HTMLDivElement>, filename: string) => Promise<void>;
}

const DriftFeatureRow: React.FC<DriftFeatureRowProps> = ({ series, onExport }) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const breached = series.latest.thresholdBreached;
  return (
    <article className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background/50 p-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-mono text-xs font-semibold text-text">{series.name}</span>
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${breached ? 'bg-risk-high' : 'bg-risk-low'}`} />
        </div>
        <div className={`mt-1 font-mono text-[11px] ${breached ? 'text-risk-high' : 'text-muted'}`}>
          PSI {Number(series.latest.driftScore).toFixed(3)}
          {breached && <ArrowUpRight className="ml-1 inline h-3 w-3" aria-hidden="true" />}
        </div>
      </div>
      <div ref={chartRef} data-chart-surface className="h-9 w-[90px] shrink-0">
        {series.points.length > 1 ? (
          <LineChart width={90} height={36} data={series.points}>
            <Line type="monotone" dataKey="psi" stroke={breached ? '#f97316' : '#22c55e'} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        ) : (
          <div className="flex h-full items-center justify-end pr-2"><span className={`h-1.5 w-1.5 rounded-full ${breached ? 'bg-risk-high' : 'bg-risk-low'}`} /></div>
        )}
      </div>
      <button type="button" onClick={() => void onExport(chartRef, `drift-${series.name}.png`)} disabled={series.points.length < 2} title={`Export ${series.name} drift sparkline as PNG`} aria-label={`Export ${series.name} drift sparkline as PNG`} className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-text disabled:opacity-30">
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </article>
  );
};
