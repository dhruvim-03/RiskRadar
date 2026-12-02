import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  AlertTriangle,
  Cpu,
  Percent,
  ArrowUpRight,
  RefreshCw,
  ChevronRight,
  Radar,
  CircleCheck,
  Clock3
} from 'lucide-react';
import { dashboardApi } from '../api/dashboardApi';
import { transactionApi } from '../api/transactionApi';
import { DashboardSummary, Transaction } from '../types';
import { StatCard } from '../components/StatCard';
import { ScoreChart } from '../components/ScoreChart';
import { RiskBadge } from '../components/RiskBadge';
import { CardSkeleton, ChartSkeleton } from '../components/LoadingSkeleton';
import { ErrorState } from '../components/ErrorState';

export const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentHighRisk, setRecentHighRisk] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumData, highRiskData] = await Promise.all([
        dashboardApi.getSummary(),
        transactionApi.getTransactions({ riskTier: 'HIGH', size: 5 }),
      ]);
      setSummary(sumData);
      setRecentHighRisk(highRiskData.content);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-48 animate-pulse" />
          <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded w-28 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ChartSkeleton />
          </div>
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <ErrorState
        title="Couldn't load dashboard data"
        message={error || 'An unexpected error occurred while fetching system health metrics.'}
        onRetry={fetchData}
      />
    );
  }

  const flaggedPercentage = (summary.flaggedRate * 100).toFixed(1);
  const avgProbFormatted = (summary.avgFraudProbability * 100).toFixed(1);

  return (
    <div className="space-y-6 lg:space-y-7 animate-fade-in">
      <section className="dashboard-hero relative overflow-hidden rounded-[1.5rem] px-6 py-7 sm:px-9 sm:py-8 text-white">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/[0.08] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-100">
              <Radar className="h-3.5 w-3.5" /> Risk intelligence platform
            </div>
            <h1 className="mt-4 text-3xl sm:text-[2.6rem] leading-tight font-semibold tracking-tight">See the risk before it hits.</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">A clear view of transaction signals, fraud exposure, and model health across your network.</p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-xs text-blue-100/90">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-50" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" /></span>
              Data connection available
            </div>
          <button
            onClick={fetchData}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white/10 border border-white/15 text-white rounded-xl hover:bg-white/15 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <Link
            to="/transactions"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-cyan-300 text-[#11203b] rounded-xl hover:bg-cyan-200 transition-colors shadow-lg shadow-cyan-950/20"
          >
            <span>Open live feed</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          </div>
        </div>
        <div className="relative z-10 mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-blue-100/65">
          <span className="inline-flex items-center gap-1.5"><CircleCheck className="w-3.5 h-3.5 text-emerald-300" /> Model {summary.activeModelVersion} active</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="w-3.5 h-3.5 text-cyan-200" /> Updated {lastUpdated?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || '—'}</span>
          <span>Refresh to fetch the latest signals</span>
        </div>
      </section>

      {/* Top Row: 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Transactions"
          value={summary.totalTransactions.toLocaleString()}
          subtitle="All transactions ingested"
          icon={<CreditCard className="w-5 h-5" />}
        />
        <StatCard
          title="Flagged Rate"
          value={`${flaggedPercentage}%`}
          subtitle="Transactions flagged HIGH risk"
          icon={<AlertTriangle className="w-5 h-5" />}
          trend={{
            value: summary.flaggedRate > 0.05 ? 'Elevated' : 'Normal',
            isPositive: summary.flaggedRate <= 0.05,
          }}
        />
        <StatCard
          title="Active Model"
          value={summary.activeModelVersion}
          subtitle="XGBoost production pipeline"
          icon={<Cpu className="w-5 h-5" />}
          trend={{ value: 'Serving', isNeutral: true }}
        />
        <StatCard
          title="Avg Fraud Probability"
          value={`${avgProbFormatted}%`}
          subtitle="Population score mean"
          icon={<Percent className="w-5 h-5" />}
        />
      </div>

      {/* Main Grid: Chart & Recent High-Risk */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score Distribution Chart */}
        <div className="lg:col-span-2 bg-surface rounded-2xl p-5 sm:p-6 border border-border shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-text">Risk score distribution</h2>
              <p className="text-xs text-muted mt-0.5">Transaction counts grouped by fraud probability</p>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <span>Lower score</span>
              <span className="h-1.5 w-14 rounded-full bg-gradient-to-r from-indigo-200 via-indigo-500 to-indigo-900" aria-hidden="true" />
              <span>Higher score</span>
            </div>
          </div>
          <ScoreChart data={summary.scoreDistribution} />
        </div>

        {/* Recent High-Risk Transactions Panel */}
        <div className="bg-surface rounded-2xl p-5 sm:p-6 border border-border shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
              <div>
                <h2 className="text-base font-semibold text-text">Priority review</h2>
                <p className="text-xs text-muted mt-0.5">Latest transactions exceeding 0.70 threshold</p>
              </div>
              <Link
                to="/transactions?riskTier=HIGH"
                className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentHighRisk.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted">
                No high-risk transactions detected recently.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentHighRisk.map((tx) => (
                  <div
                    key={tx.transactionId}
                    onClick={() => navigate(`/transactions/${tx.transactionId}`)}
                    className="py-3 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 -mx-2 rounded-lg transition-colors group"
                  >
                    <div className="space-y-0.5">
                      <span className="font-mono text-xs font-semibold text-text group-hover:text-primary transition-colors block">
                        {tx.transactionRef}
                      </span>
                      <span className="text-[11px] text-muted block font-mono">
                        {tx.accountId} · {new Date(tx.transactionTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-right space-y-1">
                      <span className="font-mono text-xs font-semibold block text-text">
                        ${tx.amount.toFixed(2)}
                      </span>
                      <RiskBadge riskTier={tx.riskTier} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-border mt-4">
            <Link
              to="/transactions"
              className="w-full py-2 px-3 text-xs font-medium text-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-text rounded-lg block transition-colors"
            >
              Browse All Transactions →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
