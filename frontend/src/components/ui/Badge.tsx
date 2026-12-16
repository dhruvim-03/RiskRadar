import React from 'react';
import { cn } from '../../lib/cn';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'orange' | 'danger';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  pulse?: boolean;
}

const badgeVariants: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-muted text-text-secondary border-border',
  primary: 'bg-primary-subtle text-primary border-primary/25',
  success: 'bg-risk-low-bg text-risk-low border-risk-low-border',
  warning: 'bg-risk-medium-bg text-risk-medium border-risk-medium-border',
  orange: 'bg-risk-high-bg text-risk-high border-risk-high-border',
  danger: 'bg-risk-critical-bg text-risk-critical border-risk-critical-border',
};

const dotVariants: Record<BadgeVariant, string> = {
  neutral: 'bg-muted',
  primary: 'bg-primary',
  success: 'bg-risk-low',
  warning: 'bg-risk-medium',
  orange: 'bg-risk-high',
  danger: 'bg-risk-critical',
};

const badgeSizes: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-2xs gap-1.5',
  md: 'px-2.5 py-0.5 text-xs gap-1.5',
  lg: 'px-3 py-1 text-sm gap-2',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  dot = false,
  pulse = false,
  className,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full border tracking-wide whitespace-nowrap',
        badgeVariants[variant],
        badgeSizes[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0',
            dotVariants[variant],
            pulse && 'animate-pulse'
          )}
        />
      )}
      {children}
    </span>
  );
};

export type RiskTier = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string;

export interface RiskBadgeProps extends Omit<BadgeProps, 'variant' | 'dot'> {
  riskTier: RiskTier;
  showDot?: boolean;
}

const riskTierVariantMap: Record<string, BadgeVariant> = {
  LOW: 'success',
  MEDIUM: 'warning',
  HIGH: 'orange',
  CRITICAL: 'danger',
};

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  riskTier,
  size = 'md',
  showDot = true,
  className,
  ...props
}) => {
  const normalized = (riskTier || 'LOW').toUpperCase();
  const variant = riskTierVariantMap[normalized] || 'neutral';

  return (
    <Badge
      variant={variant}
      size={size}
      dot={showDot}
      pulse={normalized === 'CRITICAL' || normalized === 'HIGH'}
      role="status"
      aria-label={`Risk tier: ${normalized}`}
      className={cn('font-semibold uppercase', className)}
      {...props}
    >
      {normalized}
    </Badge>
  );
};
