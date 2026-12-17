import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Info, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { driftApi } from '../api/driftApi';
import { DriftMetric } from '../types';
import { ChartSkeleton, CardSkeleton } from '../components/LoadingSkeleton';
import { ErrorState } from '../components/ErrorState';
import { useToast } from '../components/ui';
import { formatDate, formatDateTime, formatChartDate } from '../lib/dateTime';

const LONG_TIMEOUT = 240_000;
const featureLabel = (feature: string) => {
  if (/^v\d+$/i.test(feature)) return `${feature.toUpperCase()} (PCA component)`;
  const labels: Record<string, string> = {
    amount_log: 'Amount (log)',
    hour_of_day: 'Hour of day',
    tx_count_last_1h_per_account: 'Transactions per account · 1h',
    tx_count_last_24h_per_account: 'Transactions per account · 24h',
    avg_amount_last_24h_per_account: 'Average amount · 24h',
    time_since_last_tx_per_account: 'Time since prior transaction',
  };
  return labels[feature] || `Legacy feature · ${feature}`;
};
const heatStyle = (score: number | null | undefined, threshold: number) => {
  if (score == null) return { backgroundColor: 'var(--surface-muted)' };
  if (score >= threshold) return { backgroundColor: '#991b1b' };
  if (score >= threshold * 0.5) return { backgroundColor: '#92400e' };
  return { backgroundColor: '#166534' };
};

export const Drift: React.FC = () => {
  const { toast } = useToast();
  const [metrics, setMetrics] = useState<DriftMetric[]>([]);
  const [selectedFeature, setSelectedFeature] = useState('');
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState('');
  const threshold = metrics.find(metric => typeof metric.threshold === 'number')?.threshold ?? 0.20;
  const hasDemoData = metrics.some(metric => metric.isDemo);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await driftApi.getMetrics(undefined, LONG_TIMEOUT);
      setMetrics(Array.isArray(response) ? response : []);
      setSelectedFeature(current => current && response.some(metric => metric.featureName === current) ? current : response[0]?.featureName || '');
    } catch (cause: any) {
      setError(cause?.response?.data?.message || 'Drift metrics could not be loaded. Please retry.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const windows = useMemo(() => [...new Map(metrics.map(metric => [`${metric.windowStart}|${metric.windowEnd}`, { start: metric.windowStart, end: metric.windowEnd }])).values()].sort((a,b)=>new Date(a.start).getTime()-new Date(b.start).getTime()), [metrics]);
  const featureNames = useMemo(() => [...new Set(metrics.map(metric => metric.featureName))].sort((a,b)=>a.localeCompare(b)), [metrics]);
  const latestByFeature = useMemo(() => {
    const latest = new Map<string, DriftMetric>();
    metrics.forEach(metric => {
      const prior = latest.get(metric.featureName);
      if (!prior || new Date(metric.windowEnd).getTime() > new Date(prior.windowEnd).getTime()) latest.set(metric.featureName, metric);
    });
    return latest;
  }, [metrics]);
  const currentWeekStart = useMemo(() => {
    const start = new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate() - ((start.getDay()+6)%7)); return start.getTime();
  }, []);
  const thisWeekBreaches = metrics.filter(metric => metric.thresholdBreached && new Date(metric.windowEnd).getTime() >= currentWeekStart).length;
  const worstFeature = [...latestByFeature.values()].filter(metric => metric.driftScore != null)
    .sort((a,b)=>Number(b.driftScore)-Number(a.driftScore))[0];
  const chartData = metrics.filter(metric=>metric.featureName===selectedFeature&&!metric.insufficientData&&metric.driftScore!=null).sort((a,b)=>new Date(a.windowStart).getTime()-new Date(b.windowStart).getTime()).map(metric=>({
    label: formatChartDate(metric.windowEnd), fullWindow: `${formatDate(metric.windowStart)} – ${formatDate(metric.windowEnd)}`, psi: Number(metric.driftScore), breached: metric.thresholdBreached,
  }));

  const compute = async () => {
    setComputing(true);
    try {
      const response = await driftApi.computeDrift(LONG_TIMEOUT);
      setMetrics(Array.isArray(response) ? response : []);
      setSelectedFeature(current=>current&&response.some(metric=>metric.featureName===current)?current:response[0]?.featureName||'');
      toast({ title: 'Drift analysis complete', description: 'The latest metrics have been refreshed.', variant: 'success' });
    } catch (cause: any) {
      toast({ title: 'Drift analysis failed', description: cause?.response?.data?.message || 'The analysis could not be completed. Please retry.', variant: 'danger', duration: 7000 });
    } finally { setComputing(false); }
  };

  if (loading) return <div className="space-y-5"><div className="h-8 w-56 animate-pulse rounded bg-surface-muted"/><div className="grid gap-4 md:grid-cols-3"><CardSkeleton/><CardSkeleton/><CardSkeleton/></div><ChartSkeleton/></div>;
  if (error) return <ErrorState message={error} onRetry={()=>void load()}/>;

  const latestForCell = (feature: string, windowStart: string, windowEnd: string) => metrics.find(metric=>metric.featureName===feature&&metric.windowStart===windowStart&&metric.windowEnd===windowEnd);
  return <div className="space-y-6 animate-fade-in">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Model health</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-text">Data drift</h1><p className="mt-1 text-sm text-muted">Monitor changes in incoming feature distributions.</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text hover:bg-surface-muted"><RefreshCw className="h-4 w-4"/>Refresh</button><button onClick={()=>void compute()} disabled={computing} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"><Activity className={`h-4 w-4 ${computing?'animate-pulse':''}`}/>{computing?'Calculating…':'Run drift analysis'}</button></div></header>

    {hasDemoData&&<div className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200" role="status">Demo data · illustrative only</div>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-tour="drift-summary">
      <article className="rounded-xl border border-border bg-surface p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Features monitored</p><p className="mt-3 text-3xl font-bold text-text">{featureNames.length}</p><p className="mt-1 text-xs text-muted">Distinct features with reported PSI windows</p></article>
      <article className={`rounded-xl border p-5 shadow-sm ${thisWeekBreaches?'border-red-500/30 bg-red-500/5':'border-border bg-surface'}`}><p className="text-xs font-semibold uppercase tracking-wide text-muted">Breaching windows this week</p><p className={`mt-3 text-3xl font-bold ${thisWeekBreaches?'text-red-600 dark:text-red-400':'text-text'}`}>{thisWeekBreaches}</p><p className="mt-1 text-xs text-muted">Windows at or above the {threshold.toFixed(2)} PSI threshold since Monday</p></article>
      <article className="rounded-xl border border-border bg-surface p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Worst latest feature</p><p className="mt-3 truncate font-mono text-xl font-bold text-text">{worstFeature?.featureName || 'No data'}</p><p className="mt-1 text-xs text-muted">{worstFeature?`PSI ${Number(worstFeature.driftScore).toFixed(3)} · ${worstFeature.thresholdBreached?'threshold breached':'below threshold'}`:'Metrics have not been reported'}</p></article>
    </section>

    <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="drift-heatmap"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-text">Drift by feature and window</h2><p className="mt-1 text-xs text-muted">PSI uses three discrete bands against the {threshold.toFixed(2)} threshold.</p></div><div className="flex flex-wrap items-center gap-2 text-xs text-muted"><span className="h-3 w-3 rounded bg-[#166534]"/>Low (&lt; { (threshold*.5).toFixed(2) })<span className="h-3 w-3 rounded bg-[#92400e]"/>Near limit<span className="h-3 w-3 rounded bg-[#991b1b]"/>At / above {threshold.toFixed(2)}</div></div>
      {metrics.length===0?<div className="py-12 text-center text-sm text-muted">No drift windows have been reported yet.</div>:<div className="mt-4 overflow-auto"><table className="w-full min-w-[640px] border-separate border-spacing-1 text-left text-xs"><thead><tr><th className="sticky left-0 z-10 min-w-44 bg-surface px-3 py-2 text-muted">Feature</th>{windows.map(window=><th key={`${window.start}-${window.end}`} className="min-w-24 px-2 py-2 text-center font-medium text-muted"><span title={`${formatDate(window.start)} – ${formatDate(window.end)}`}>{formatChartDate(window.end)}</span></th>)}</tr></thead><tbody>{featureNames.map(feature=><tr key={feature}><th title={feature} className="sticky left-0 z-[1] bg-surface px-3 py-1.5 font-medium text-text">{featureLabel(feature)}</th>{windows.map(window=>{const metric=latestForCell(feature,window.start,window.end);const psi=metric?.driftScore;const pending=metric?.insufficientData||psi==null;const minimum=metric?.minimumSampleSize??100;const text=pending?`Not enough data yet (${metric?.sampleCount??0}/${minimum})`: `PSI ${Number(psi).toFixed(4)}`;return <td key={`${window.start}-${window.end}`} className="p-0.5"><button type="button" onClick={()=>setSelectedFeature(feature)} disabled={!metric} title={metric?`${featureLabel(feature)} · ${text} · ${formatDateTime(window.start)} – ${formatDateTime(window.end)}${metric.thresholdBreached?' · threshold breached':''}${metric.isDemo?' · Demo data':''}`:'No value reported'} aria-label={metric?`${featureLabel(feature)}, ${text}${metric.thresholdBreached?', threshold breached':''}`:`${featureLabel(feature)}, no value`} className={`relative flex h-10 w-full items-center justify-center rounded-md font-mono text-[11px] font-semibold text-white transition hover:ring-2 hover:ring-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:text-muted ${metric?.thresholdBreached?'ring-2 ring-red-600 ring-inset':''}`} style={heatStyle(psi,threshold)}>{pending?`n=${metric?.sampleCount??0}`:Number(psi).toFixed(2)}{metric?.thresholdBreached&&<AlertTriangle className="absolute right-1 top-1 h-3 w-3 text-white"/>}</button></td>})}</tr>)}</tbody></table></div>}
      <p className="mt-3 text-[11px] text-muted">Metrics use a minimum sample guard. Alert outlines are returned by the API at or above PSI {threshold.toFixed(2)}.</p>
    </section>

    <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="drift-trend"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-text">Feature trend <span className="font-mono text-primary">{selectedFeature?featureLabel(selectedFeature):'—'}</span></h2><p className="mt-1 text-xs text-muted">PSI over the available reporting windows.</p></div><label className="flex items-center gap-2 text-xs text-muted"><SlidersHorizontal className="h-4 w-4"/><span className="sr-only">Selected feature</span><select value={selectedFeature} onChange={event=>setSelectedFeature(event.target.value)} disabled={!featureNames.length} className="max-w-56 rounded-lg border border-border bg-background px-3 py-2 text-text">{featureNames.map(feature=><option key={feature} value={feature}>{featureLabel(feature)}</option>)}</select></label></div>
      <div className="mt-2 inline-flex rounded-md bg-surface-muted px-2 py-1 text-xs font-medium text-text">Dashed line: threshold {threshold.toFixed(2)}</div>
      <div className="mt-3 h-72 w-full">{chartData.length===0?<div className="grid h-full place-items-center text-sm text-muted">No trend points available for this feature. If data is below the configured minimum, the heatmap shows its sample count.</div>:<ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{top:20,right:16,bottom:8,left:0}}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="label" stroke="var(--muted)" fontSize={11} tickLine={false}/><YAxis stroke="var(--muted)" fontSize={11} tickLine={false} domain={[0,(max:number)=>Math.max(threshold*1.5,Math.ceil(max*10)/10)]} label={{value:'PSI',angle:-90,position:'insideLeft',fill:'var(--muted)',fontSize:11}}/><Tooltip contentStyle={{backgroundColor:'var(--surface)',borderColor:'var(--border)',borderRadius:10,color:'var(--text)'}} labelFormatter={(_,payload)=>payload?.[0]?.payload?.fullWindow||''} formatter={(value:any)=>[Number(value).toFixed(4),'PSI']}/><ReferenceLine y={threshold} stroke="#ef4444" strokeDasharray="6 4" strokeWidth={2}/><Line type="monotone" dataKey="psi" name="PSI" stroke="#6366f1" strokeWidth={2.5} dot={(props:any)=>props.payload.breached?<circle cx={props.cx} cy={props.cy} r={5} fill="#ef4444" stroke="var(--surface)" strokeWidth={2}/>:<circle cx={props.cx} cy={props.cy} r={4} fill="#6366f1" stroke="var(--surface)" strokeWidth={2}/>} activeDot={{r:6}}/></LineChart></ResponsiveContainer>}</div>
    </section>

    <aside tabIndex={0} className="rounded-xl border border-border bg-surface p-5 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" data-tour="drift-guidance"><h2 className="flex items-center gap-2 font-semibold text-text"><Info className="h-4 w-4 text-primary"/>Understanding drift</h2><p className="mt-2 text-sm leading-relaxed text-muted"><strong className="text-text">What is drift?</strong> It means the distribution of incoming data has shifted from the reference distribution used by the model. PSI summarizes how large that shift is.</p><p className="mt-2 text-sm leading-relaxed text-muted"><strong className="text-text">What should I do?</strong> A PSI at or above {threshold.toFixed(2)} is a signal to investigate the feature, data pipeline, and recent fraud outcomes. Confirm the change with domain context before deciding whether to retrain or adjust monitoring.</p><p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600"/>The threshold used here is {threshold.toFixed(2)}.</p></aside>
  </div>;
};
