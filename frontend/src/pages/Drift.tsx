import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Info, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { driftApi } from '../api/driftApi';
import { DriftMetric } from '../types';
import { ChartSkeleton, CardSkeleton } from '../components/LoadingSkeleton';
import { ErrorState } from '../components/ErrorState';
import { useToast } from '../components/ui';

const THRESHOLD = 0.2;
const LONG_TIMEOUT = 240_000;
const formatWindow = (value: string) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const heatColor = (score: number) => {
  const ratio = Math.max(0, Math.min(1, score / (THRESHOLD * 1.8)));
  const hue = Math.round(130 * (1 - ratio));
  return `hsl(${hue} 72% ${ratio > .72 ? 47 : 42}% / ${0.2 + ratio * .68})`;
};

export const Drift: React.FC = () => {
  const { toast } = useToast();
  const [metrics, setMetrics] = useState<DriftMetric[]>([]);
  const [selectedFeature, setSelectedFeature] = useState('');
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await driftApi.getMetrics(undefined, LONG_TIMEOUT);
      setMetrics(Array.isArray(response) ? response : []);
      setSelectedFeature(current => current && response.some(metric => metric.featureName === current) ? current : response[0]?.featureName || '');
    } catch (cause: any) {
      setError(cause?.response?.data?.message || 'Drift metrics could not be loaded. The free-tier API may still be waking up.');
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
  const worstFeature = [...latestByFeature.values()].sort((a,b)=>b.driftScore-a.driftScore)[0];
  const chartData = metrics.filter(metric=>metric.featureName===selectedFeature).sort((a,b)=>new Date(a.windowStart).getTime()-new Date(b.windowStart).getTime()).map(metric=>({
    label: formatWindow(metric.windowEnd), fullWindow: `${new Date(metric.windowStart).toLocaleDateString()} – ${new Date(metric.windowEnd).toLocaleDateString()}`, psi: Number(metric.driftScore), breached: metric.thresholdBreached,
  }));

  const compute = async () => {
    setComputing(true);
    try {
      const response = await driftApi.computeDrift(LONG_TIMEOUT);
      setMetrics(Array.isArray(response) ? response : []);
      setSelectedFeature(current=>current&&response.some(metric=>metric.featureName===current)?current:response[0]?.featureName||'');
      toast({ title: 'Drift analysis complete', description: 'The latest metrics have been refreshed.', variant: 'success' });
    } catch (cause: any) {
      toast({ title: 'Drift analysis failed', description: cause?.response?.data?.message || 'The service may be waking up. Retry when it is available.', variant: 'danger', duration: 7000 });
    } finally { setComputing(false); }
  };

  if (loading) return <div className="space-y-5"><div className="h-8 w-56 animate-pulse rounded bg-surface-muted"/><div className="grid gap-4 md:grid-cols-3"><CardSkeleton/><CardSkeleton/><CardSkeleton/></div><ChartSkeleton/></div>;
  if (error) return <ErrorState message={error} onRetry={()=>void load()}/>;

  const latestForCell = (feature: string, windowStart: string, windowEnd: string) => metrics.find(metric=>metric.featureName===feature&&metric.windowStart===windowStart&&metric.windowEnd===windowEnd);
  return <div className="space-y-6 animate-fade-in">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Model health</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-text">Data drift</h1><p className="mt-1 text-sm text-muted">Monitor changes in incoming feature distributions.</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text hover:bg-surface-muted"><RefreshCw className="h-4 w-4"/>Refresh</button><button onClick={()=>void compute()} disabled={computing} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"><Activity className={`h-4 w-4 ${computing?'animate-pulse':''}`}/>{computing?'Calculating…':'Run drift analysis'}</button></div></header>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-tour="drift-summary">
      <article className="rounded-xl border border-border bg-surface p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Features monitored</p><p className="mt-3 text-3xl font-bold text-text">{featureNames.length}</p><p className="mt-1 text-xs text-muted">Distinct features with reported PSI windows</p></article>
      <article className={`rounded-xl border p-5 shadow-sm ${thisWeekBreaches?'border-red-500/30 bg-red-500/5':'border-border bg-surface'}`}><p className="text-xs font-semibold uppercase tracking-wide text-muted">Breaching windows this week</p><p className={`mt-3 text-3xl font-bold ${thisWeekBreaches?'text-red-600 dark:text-red-400':'text-text'}`}>{thisWeekBreaches}</p><p className="mt-1 text-xs text-muted">Rows marked above the 0.20 PSI threshold since Monday</p></article>
      <article className="rounded-xl border border-border bg-surface p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Worst latest feature</p><p className="mt-3 truncate font-mono text-xl font-bold text-text">{worstFeature?.featureName || 'No data'}</p><p className="mt-1 text-xs text-muted">{worstFeature?`PSI ${Number(worstFeature.driftScore).toFixed(3)} · ${worstFeature.thresholdBreached?'threshold breached':'below threshold'}`:'Metrics have not been reported'}</p></article>
    </section>

    <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="drift-heatmap"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-text">Drift by feature and window</h2><p className="mt-1 text-xs text-muted">Each cell shows the PSI score for a feature in that reporting window.</p></div><div className="flex items-center gap-2 text-xs text-muted"><span className="h-3 w-3 rounded bg-emerald-500/60"/>Low<span className="h-3 w-3 rounded bg-amber-500/70"/>Near limit<span className="h-3 w-3 rounded bg-red-500/80"/>Above 0.20</div></div>
      {metrics.length===0?<div className="py-12 text-center text-sm text-muted">No drift windows have been reported yet.</div>:<div className="mt-4 overflow-auto"><table className="w-full min-w-[640px] border-separate border-spacing-1 text-left text-xs"><thead><tr><th className="sticky left-0 z-10 min-w-36 bg-surface px-3 py-2 text-muted">Feature</th>{windows.map(window=><th key={`${window.start}-${window.end}`} className="min-w-24 px-2 py-2 text-center font-medium text-muted"><span title={`${new Date(window.start).toLocaleDateString()} – ${new Date(window.end).toLocaleDateString()}`}>{formatWindow(window.end)}</span></th>)}</tr></thead><tbody>{featureNames.map(feature=><tr key={feature}><th className="sticky left-0 z-[1] bg-surface px-3 py-1.5 font-mono font-medium text-text">{feature}</th>{windows.map(window=>{const metric=latestForCell(feature,window.start,window.end);return <td key={`${window.start}-${window.end}`} className="p-0.5"><button type="button" onClick={()=>setSelectedFeature(feature)} disabled={!metric} title={metric?`${feature}: PSI ${Number(metric.driftScore).toFixed(4)} · ${new Date(window.start).toLocaleDateString()}–${new Date(window.end).toLocaleDateString()}${metric.thresholdBreached?' · threshold breached':''}`:'No value reported'} aria-label={metric?`${feature} PSI ${Number(metric.driftScore).toFixed(4)}${metric.thresholdBreached?', threshold breached':''}`:`${feature}, no value`} className={`relative flex h-9 w-full items-center justify-center rounded-md font-mono text-[11px] text-slate-950 transition hover:ring-2 hover:ring-primary ${metric?.thresholdBreached?'ring-2 ring-red-600 ring-inset':''}`} style={{background:metric?heatColor(Number(metric.driftScore)):'var(--surface-muted)'}}>{metric?Number(metric.driftScore).toFixed(2):'—'}{metric?.thresholdBreached&&<AlertTriangle className="absolute right-1 top-1 h-3 w-3 text-red-950"/>}</button></td>})}</tr>)}</tbody></table></div>}
      <p className="mt-3 text-[11px] text-muted">Threshold line: PSI 0.20. Cells with an alert outline were marked as breaches by the API.</p>
    </section>

    <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="drift-trend"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-text">Feature trend <span className="font-mono text-primary">{selectedFeature||'—'}</span></h2><p className="mt-1 text-xs text-muted">PSI over the available reporting windows.</p></div><label className="flex items-center gap-2 text-xs text-muted"><SlidersHorizontal className="h-4 w-4"/><span className="sr-only">Selected feature</span><select value={selectedFeature} onChange={event=>setSelectedFeature(event.target.value)} disabled={!featureNames.length} className="max-w-56 rounded-lg border border-border bg-background px-3 py-2 text-text">{featureNames.map(feature=><option key={feature}>{feature}</option>)}</select></label></div>
      <div className="mt-5 h-72 w-full">{chartData.length===0?<div className="grid h-full place-items-center text-sm text-muted">No trend points available for this feature.</div>:<ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{top:16,right:16,bottom:8,left:0}}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="label" stroke="var(--muted)" fontSize={11} tickLine={false}/><YAxis stroke="var(--muted)" fontSize={11} tickLine={false} domain={[0,(max:number)=>Math.max(.3,Math.ceil(max*10)/10)]} label={{value:'PSI',angle:-90,position:'insideLeft',fill:'var(--muted)',fontSize:11}}/><Tooltip contentStyle={{backgroundColor:'var(--surface)',borderColor:'var(--border)',borderRadius:10,color:'var(--text)'}} labelFormatter={(_,payload)=>payload?.[0]?.payload?.fullWindow||''} formatter={(value:any)=>[Number(value).toFixed(4),'PSI']}/><ReferenceLine y={THRESHOLD} stroke="#ef4444" strokeDasharray="6 4" strokeWidth={2} label={{value:'Threshold 0.20',position:'insideTopRight',fill:'#ef4444',fontSize:11}}/><Line type="monotone" dataKey="psi" name="PSI" stroke="#6366f1" strokeWidth={2.5} dot={(props:any)=>props.payload.breached?<circle cx={props.cx} cy={props.cy} r={5} fill="#ef4444" stroke="var(--surface)" strokeWidth={2}/>:<circle cx={props.cx} cy={props.cy} r={4} fill="#6366f1" stroke="var(--surface)" strokeWidth={2}/>} activeDot={{r:6}}/></LineChart></ResponsiveContainer>}</div>
    </section>

    <aside className="rounded-xl border border-primary/20 bg-primary/5 p-5" data-tour="drift-guidance"><h2 className="flex items-center gap-2 font-semibold text-text"><Info className="h-4 w-4 text-primary"/>Understanding drift</h2><p className="mt-2 text-sm leading-relaxed text-muted"><strong className="text-text">What is drift?</strong> It means the distribution of incoming data has shifted from the reference distribution used by the model. PSI summarizes how large that shift is.</p><p className="mt-2 text-sm leading-relaxed text-muted"><strong className="text-text">What should I do?</strong> A PSI at or above 0.20 is a signal to investigate the feature, data pipeline, and recent fraud outcomes. Confirm the change with domain context before deciding whether to retrain or adjust monitoring.</p><p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600"/>The threshold used here is 0.20.</p></aside>
  </div>;
};
