'use client';

import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * StatCard — summary metric card for the dashboard.
 */
export default function StatCard({
  label,
  value,
  subValue,
  change,        // number — percentage change vs last month
  changeLabel,   // custom label instead of auto "% vs last month"
  icon: Icon,
  iconBg = 'bg-brand-500/10',
  iconColor = 'text-brand-500',
  accent = 'brand',
  loading = false,
  className,
}) {
  const isUp   = change > 0;
  const isDown = change < 0;

  const trendColor =
    accent === 'danger'
      ? isUp ? 'text-red-500' : 'text-emerald-500'  // for expenses: up = bad
      : isUp ? 'text-emerald-500' : 'text-red-500'; // for income/savings: up = good

  const TrendIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;

  return (
    <div className={cn('card p-5 relative overflow-hidden', className)}>
      {/* Background glow */}
      <div className={cn('absolute -top-8 -right-8 w-28 h-28 rounded-full opacity-50 blur-2xl', iconBg)} />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
            {label}
          </p>

          {loading ? (
            <div className="space-y-2">
              <div className="h-8 w-28 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
              <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            </div>
          ) : (
            <>
              <p className="font-display font-bold text-3xl text-slate-900 dark:text-white leading-none">
                {value}
              </p>
              {subValue && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{subValue}</p>
              )}
              {(change !== undefined && change !== null) && (
                <div className={cn('flex items-center gap-1 mt-2 text-xs font-semibold', trendColor)}>
                  <TrendIcon className="w-3.5 h-3.5" />
                  <span>
                    {changeLabel || `${Math.abs(change)}% vs last month`}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {Icon && (
          <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', iconBg)}>
            <Icon className={cn('w-5 h-5', iconColor)} />
          </div>
        )}
      </div>
    </div>
  );
}
