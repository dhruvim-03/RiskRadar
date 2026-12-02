import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
    isNeutral?: boolean;
  };
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, subtitle, icon, trend }) => {
  return (
    <div className="metric-card bg-surface rounded-2xl p-5 lg:p-6 border border-border transition-all duration-200">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-muted uppercase tracking-[0.11em]">{title}</span>
        <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-400/10 text-primary ring-1 ring-primary/10">
          {icon}
        </div>
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <span className="text-[2rem] leading-none font-semibold tracking-tight font-mono">{value}</span>
        {trend && (
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              trend.isNeutral
                ? 'bg-slate-500/10 text-muted'
                : trend.isPositive
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-red-500/10 text-red-600 dark:text-red-400'
            }`}
          >
            {trend.value}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="mt-2 text-xs text-muted">{subtitle}</p>
      )}
    </div>
  );
};
