import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Cpu, Database, Plus, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { modelApi } from '../api/modelApi';
import { ModelVersion } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TableSkeleton } from '../components/LoadingSkeleton';
import { ErrorState } from '../components/ErrorState';
import { Modal, useToast } from '../components/ui';

const LONG_TIMEOUT = 240_000;
type VersionForm = { version: string; prAuc: string; precision: string; recall: string; artifactPath: string; activate: boolean };
const emptyForm = (): VersionForm => ({ version: '', prAuc: '', precision: '', recall: '', artifactPath: '', activate: true });

export const Admin: React.FC = () => {
  const { toast } = useToast();
  const [versions, setVersions] = useState<ModelVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [form, setForm] = useState<VersionForm>(emptyForm);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [retrainConfirm, setRetrainConfirm] = useState(false);
  const [isRetraining, setIsRetraining] = useState(false);
  const [jobId, setJobId] = useState('');
  const [jobStatus, setJobStatus] = useState('');

  const loadVersions = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(''); setForbidden(false);
    try {
      const response = await modelApi.getVersions(LONG_TIMEOUT);
      setVersions(Array.isArray(response) ? response : []);
    } catch (cause: any) {
      if (cause?.response?.status === 403) { setForbidden(true); setError(''); }
      else setError(cause?.response?.data?.message || 'Model versions could not be loaded. The API may still be waking up.');
    } finally { if (showLoading) setLoading(false); }
  }, []);

  useEffect(() => { void loadVersions(); }, [loadVersions]);

  useEffect(() => {
    if (!isRetraining || !jobId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const result = await modelApi.getJobStatus(jobId, LONG_TIMEOUT);
        if (cancelled) return;
        setJobStatus(result.status || 'RUNNING');
        if (result.status === 'COMPLETED') {
          setIsRetraining(false); setJobId('');
          toast({ title: 'Retraining completed', description: 'The model service completed its job. Refreshing the version registry.', variant: 'success' });
          await loadVersions(false);
          return;
        }
        if (result.status === 'FAILED') {
          setIsRetraining(false); setJobId('');
          toast({ title: 'Retraining failed', description: result.error || 'The training service reported a failure.', variant: 'danger', duration: 8000 });
          return;
        }
      } catch (cause: any) {
        if (cancelled) return;
        if (cause?.response?.status === 403) {
          setIsRetraining(false); setJobId(''); setForbidden(true);
          toast({ title: 'Access denied', description: 'Your account cannot check this training job.', variant: 'danger' });
          return;
        }
        setJobStatus('Waiting for service');
      }
      if (!cancelled) timer = setTimeout(poll, 5000);
    };
    timer = setTimeout(poll, 2500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [isRetraining, jobId, loadVersions, toast]);

  const sortedVersions = useMemo(() => [...versions].sort((a,b)=>new Date(b.trainedAt).getTime()-new Date(a.trainedAt).getTime()), [versions]);
  const activeVersion = versions.find(version=>version.isActive);
  const chartVersions = [...versions].sort((a,b)=>a.version.localeCompare(b.version,undefined,{numeric:true}));

  const registerVersion = async (event: React.FormEvent) => {
    event.preventDefault(); setRegisterError('');
    const numbers = [form.prAuc,form.precision,form.recall].map(Number);
    if (numbers.some(value=>!Number.isFinite(value)||value<0||value>1)) { setRegisterError('Enter PR-AUC, precision, and recall as decimal values from 0 to 1.'); return; }
    setRegistering(true);
    try {
      await modelApi.registerVersion({ version: form.version.trim(), prAuc: numbers[0], precision: numbers[1], recall: numbers[2], artifactPath: form.artifactPath.trim(), activate: form.activate }, LONG_TIMEOUT);
      setRegisterOpen(false); setForm(emptyForm());
      toast({ title: 'Model version registered', description: `${form.version.trim()} was added to the version registry.`, variant: 'success' });
      await loadVersions(false);
    } catch (cause: any) {
      if (cause?.response?.status === 403) setForbidden(true);
      setRegisterError(cause?.response?.data?.message || (cause?.response?.status===403?'Your account does not have permission to register model versions.':'Could not register this version. The service may be waking up.'));
    } finally { setRegistering(false); }
  };

  const triggerRetrain = async () => {
    setRetrainConfirm(false); setIsRetraining(true); setJobStatus('Starting');
    try {
      const response = await modelApi.triggerRetrain(LONG_TIMEOUT);
      setJobId(response.jobId); setJobStatus(response.status || 'Started');
      toast({ title: 'Retraining started', description: 'The job is running. This page will update when it finishes.', variant: 'info', duration: 6000 });
    } catch (cause: any) {
      setIsRetraining(false);
      if (cause?.response?.status === 403) setForbidden(true);
      toast({ title: cause?.response?.status===403?'Access denied':'Could not start retraining', description: cause?.response?.data?.message || 'The service may be waking up. Please try again.', variant: 'danger', duration: 8000 });
    }
  };

  if (loading) return <div className="space-y-5"><div className="h-28 animate-pulse rounded-xl bg-surface-muted"/><TableSkeleton rows={5}/></div>;
  if (forbidden) return <div className="mx-auto grid min-h-[55vh] max-w-lg place-items-center"><div className="rounded-2xl border border-red-500/20 bg-surface p-7 text-center shadow-sm"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-500/10 text-red-600"><ShieldAlert className="h-6 w-6"/></div><p className="mt-4 text-xs font-bold uppercase tracking-widest text-red-600">403 · No access</p><h1 className="mt-2 text-xl font-bold text-text">Admin permission required</h1><p className="mt-2 text-sm text-muted">Your current session is not allowed to access model lifecycle controls.</p><button onClick={()=>void loadVersions()} className="mt-5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-text hover:bg-surface-muted">Check access again</button></div></div>;
  if (error) return <ErrorState message={error} onRetry={()=>void loadVersions()}/>;

  return <div className="space-y-6 animate-fade-in">
    <header className="flex flex-col gap-4 rounded-2xl border border-indigo-400/20 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-5 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between sm:p-7" data-tour="admin-header"><div className="flex items-center gap-4"><div className="rounded-xl border border-indigo-400/30 bg-indigo-400/10 p-3 text-indigo-200"><Cpu className="h-6 w-6"/></div><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-indigo-200">Admin control room</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Model lifecycle</h1><p className="mt-1 text-sm text-slate-300">Review registered model performance and manage training.</p></div></div><div className="flex flex-wrap gap-2"><button onClick={()=>{setRegisterError('');setForm(emptyForm());setRegisterOpen(true);}} className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15" data-tour="register-model"><Plus className="h-4 w-4"/>Register version</button><button onClick={()=>setRetrainConfirm(true)} disabled={isRetraining} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60" data-tour="retrain-model"><Sparkles className="h-4 w-4"/>{isRetraining?'Retraining…':'Retrain model'}</button></div></header>

    {isRetraining&&<section className="rounded-xl border border-primary/20 bg-primary/5 p-4" role="status" data-tour="retrain-progress"><div className="flex items-center gap-3"><div className="h-5 w-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary"/><div className="min-w-0"><p className="text-sm font-semibold text-text">Training job in progress</p><p className="mt-0.5 break-all text-xs text-muted">Status: {jobStatus||'Starting'}{jobId?` · Job ${jobId}`:''}</p></div></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary/10"><div className="h-full w-1/3 animate-pulse rounded-full bg-primary"/></div><p className="mt-2 text-xs text-muted">This can take a while on a free-tier service. Keep this page open to see status updates.</p></section>}

    <section className="grid gap-4 sm:grid-cols-3" data-tour="model-summary"><article className="rounded-xl border border-border bg-surface p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Registered versions</p><p className="mt-3 text-3xl font-bold text-text">{versions.length}</p><p className="mt-1 text-xs text-muted">Available in the version registry</p></article><article className="rounded-xl border border-border bg-surface p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Active model</p><p className="mt-3 truncate font-mono text-2xl font-bold text-text">{activeVersion?.version||'None reported'}</p><p className="mt-1 text-xs text-muted">{activeVersion?`PR-AUC ${Number(activeVersion.prAuc).toFixed(4)}`:'No active version in the registry'}</p></article><article className="rounded-xl border border-border bg-surface p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Latest registered</p><p className="mt-3 truncate font-mono text-xl font-bold text-text">{sortedVersions[0]?.version||'None'}</p><p className="mt-1 text-xs text-muted">{sortedVersions[0]?.trainedAt?new Date(sortedVersions[0].trainedAt).toLocaleString():'No training date reported'}</p></article></section>

    <section className="rounded-xl border border-border bg-surface p-5 shadow-sm" data-tour="version-comparison"><div><h2 className="font-semibold text-text">Version performance comparison</h2><p className="mt-1 text-xs text-muted">PR-AUC, precision, and recall reported for each registered version.</p></div>{versions.length===0?<p className="py-12 text-center text-sm text-muted">No model versions have been registered yet.</p>:<div className="mt-5 h-72 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartVersions} margin={{top:8,right:12,bottom:12,left:0}}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="version" stroke="var(--muted)" fontSize={11} tickLine={false}/><YAxis stroke="var(--muted)" fontSize={11} tickLine={false} domain={[0,1]} tickFormatter={value=>Number(value).toFixed(1)} label={{value:'Metric value (0–1)',angle:-90,position:'insideLeft',fill:'var(--muted)',fontSize:10}}/><Tooltip contentStyle={{backgroundColor:'var(--surface)',borderColor:'var(--border)',borderRadius:10,color:'var(--text)'}} formatter={(value:any,name:string)=>[Number(value).toFixed(4),name]}/><Bar dataKey="prAuc" name="PR-AUC" fill="#6366f1" radius={[4,4,0,0]}>{chartVersions.map(version=><Cell key={version.version} fill={version.isActive?'#10b981':'#6366f1'}/>)}</Bar><Bar dataKey="precision" name="Precision" fill="#0ea5e9" radius={[4,4,0,0]}/><Bar dataKey="recall" name="Recall" fill="#f59e0b" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div>}</section>

    <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm" data-tour="version-registry"><div className="flex items-center justify-between gap-3 border-b border-border p-5"><div><h2 className="font-semibold text-text">Model version registry</h2><p className="mt-1 text-xs text-muted">Metrics and artifact references reported by the backend.</p></div><button onClick={()=>void loadVersions()} aria-label="Refresh model versions" className="rounded-lg border border-border p-2 text-muted hover:bg-surface-muted hover:text-text"><RefreshCw className="h-4 w-4"/></button></div>{versions.length===0?<div className="py-12 text-center"><Database className="mx-auto h-8 w-8 text-muted"/><p className="mt-2 text-sm font-medium text-text">No versions registered</p><p className="mt-1 text-xs text-muted">Register a model version to populate this page.</p></div>:<div className="overflow-x-auto"><table className="w-full min-w-[740px] text-left text-sm"><thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted"><tr>{['Version','PR-AUC','Precision','Recall','Trained at','Status'].map(label=><th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-border">{sortedVersions.map(version=><tr key={version.version} className={version.isActive?'bg-emerald-500/5':''}><td className="px-4 py-3"><span className="inline-flex items-center gap-2 font-mono font-semibold text-text"><Cpu className="h-4 w-4 text-primary"/>{version.version}</span></td><td className="px-4 py-3 font-mono text-text">{Number(version.prAuc).toFixed(4)}</td><td className="px-4 py-3 font-mono text-text">{(Number(version.precision)*100).toFixed(1)}%</td><td className="px-4 py-3 font-mono text-text">{(Number(version.recall)*100).toFixed(1)}%</td><td className="px-4 py-3 text-xs text-muted">{version.trainedAt?new Date(version.trainedAt).toLocaleString():'—'}</td><td className="px-4 py-3">{version.isActive?<span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><Check className="h-3.5 w-3.5"/>ACTIVE</span>:<span className="text-xs text-muted">Archived</span>}</td></tr>)}</tbody></table></div>}</section>

    <Modal open={registerOpen} onClose={()=>!registering&&setRegisterOpen(false)} title="Register model version" description="Add the evaluation metrics and artifact path for a model." size="lg" closeOnBackdrop={!registering} closeOnEscape={!registering}>
      <form onSubmit={event=>void registerVersion(event)} className="space-y-4" data-tour="register-version-form">{registerError&&<div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600">{registerError}</div>}<div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-text">Version<input required value={form.version} onChange={event=>setForm({...form,version:event.target.value})} placeholder="e.g. xgb_v2" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"/></label><label className="text-xs font-medium text-text">Artifact path<input required value={form.artifactPath} onChange={event=>setForm({...form,artifactPath:event.target.value})} placeholder="models/version/model.joblib" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm"/></label>{(['prAuc','precision','recall'] as const).map(field=><label key={field} className="text-xs font-medium capitalize text-text">{field==='prAuc'?'PR-AUC':field}<input required type="number" min="0" max="1" step="0.0001" value={form[field]} onChange={event=>setForm({...form,[field]:event.target.value})} placeholder="0.0000" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm"/></label>)}</div><label className="flex items-start gap-2 rounded-lg border border-border bg-background p-3 text-sm text-text"><input type="checkbox" checked={form.activate} onChange={event=>setForm({...form,activate:event.target.checked})} className="mt-0.5 accent-primary"/><span>Activate this version after registration<p className="mt-0.5 text-xs font-normal text-muted">When active, this model becomes the production selection.</p></span></label><div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={registering} onClick={()=>setRegisterOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-text disabled:opacity-50">Cancel</button><button type="submit" disabled={registering} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{registering?'Registering…':'Register version'}</button></div></form>
    </Modal>
    <ConfirmDialog isOpen={retrainConfirm} title="Start model retraining?" message="This starts the backend training job. It may take several minutes; the page will poll the job status and refresh the model registry when complete." confirmLabel="Start retraining" isLoading={isRetraining} onConfirm={()=>void triggerRetrain()} onCancel={()=>setRetrainConfirm(false)}/>
  </div>;
};
