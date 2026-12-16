import React from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

const tooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--surface-elevated)', border: '1px solid var(--border)',
  borderRadius: 10, color: 'var(--text)', boxShadow: '0 12px 30px rgba(2, 6, 23, 0.16)', fontSize: 12,
};
const numberFormat = new Intl.NumberFormat();
const formatNumber = (value: number) => numberFormat.format(value);

export interface ScoreBucket { bucket: string; count: number; color: string }
export interface RiskTierCount { name: string; value: number; color: string }
export interface TimePoint { label: string; transactions: number }

export const ScoreDistributionChart = React.memo(({ data }: { data: ScoreBucket[] }) => (
  <div aria-label="Risk score distribution chart" role="img">
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 22 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="bucket" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} label={{ value: 'Fraud probability', position: 'insideBottom', offset: -12, fill: 'var(--muted)', fontSize: 10 }} />
        <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} width={38} label={{ value: 'Transactions', angle: -90, position: 'insideLeft', fill: 'var(--muted)', fontSize: 10 }} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatNumber(Number(value)), 'Transactions']} labelFormatter={(label) => `Score ${label}`} />
        <Bar dataKey="count" name="Transactions" radius={[7, 7, 0, 0]} maxBarSize={64}>
          {data.map((bucket) => <Cell key={bucket.bucket} fill={bucket.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </div>
));
ScoreDistributionChart.displayName = 'ScoreDistributionChart';

export const RiskTierChart = React.memo(({ data, total }: { data: RiskTierCount[]; total: number }) => (
  <div className="relative h-[250px]" aria-label="Risk tier breakdown chart" role="img">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="82%" paddingAngle={3} stroke="var(--surface)" strokeWidth={3}>
          {data.map((tier) => <Cell key={tier.name} fill={tier.color} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [formatNumber(Number(value)), name]} />
      </PieChart>
    </ResponsiveContainer>
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-5">
      <span className="font-mono text-2xl font-semibold text-text">{formatNumber(total)}</span>
      <span className="text-[10px] uppercase tracking-widest text-muted">transactions</span>
    </div>
    <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-x-4 gap-y-1">
      {data.map((tier) => <span key={tier.name} className="inline-flex items-center gap-1.5 text-[10px] text-muted"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: tier.color }} />{tier.name} {formatNumber(tier.value)}</span>)}
    </div>
  </div>
));
RiskTierChart.displayName = 'RiskTierChart';

export const TransactionTimelineChart = React.memo(({ data }: { data: TimePoint[] }) => (
  <div aria-label="Transactions over time chart" role="img">
    <ResponsiveContainer width="100%" height={270}>
      <AreaChart data={data} margin={{ top: 12, right: 14, left: 2, bottom: 18 }}>
        <defs><linearGradient id="transactionVolumeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38bdf8" stopOpacity={0.34} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} /></linearGradient></defs>
        <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} minTickGap={14} label={{ value: data.length && data.length < 10 ? 'Date' : 'Date range', position: 'insideBottom', offset: -12, fill: 'var(--muted)', fontSize: 10 }} />
        <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} width={42} label={{ value: 'Transactions', angle: -90, position: 'insideLeft', fill: 'var(--muted)', fontSize: 10 }} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatNumber(Number(value)), 'Transactions']} labelFormatter={(label) => `Period: ${label}`} />
        <Legend verticalAlign="top" align="right" height={24} wrapperStyle={{ fontSize: 11, color: 'var(--muted)' }} />
        <Area type="monotone" name="Transactions" dataKey="transactions" stroke="#38bdf8" strokeWidth={2.5} fill="url(#transactionVolumeFill)" activeDot={{ r: 5, strokeWidth: 0 }} />
      </AreaChart>
    </ResponsiveContainer>
  </div>
));
TransactionTimelineChart.displayName = 'TransactionTimelineChart';
