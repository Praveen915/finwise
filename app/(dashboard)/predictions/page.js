'use client';

import dynamic from 'next/dynamic';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { PageLoader, EmptyState } from '@/components/ui/index';
import { CATEGORY_META } from '@/lib/categories';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';

const TrendLineChart = dynamic(() => import('@/components/charts/TrendLineChart'), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />,
});

export default function PredictionsPage() {
  const { user } = useAuth();
  const symbol   = user?.currencySymbol || '$';
  const fmt      = n => `${symbol}${Math.round(n || 0).toLocaleString()}`;

  const { data, loading, error, refetch } = useApi('/api/predictions');

  if (loading) return <PageLoader text="Computing forecasts…" />;
  if (error)   return (
    <div className="text-center py-16">
      <p className="text-red-500 mb-3">{error}</p>
      <button className="btn-secondary" onClick={refetch}><RefreshCw className="w-4 h-4" /> Retry</button>
    </div>
  );

  const summary           = data?.summary           || {};
  const chart             = data?.chart             || {};
  const forecast          = data?.forecast          || {};
  const categoryForecasts = data?.categoryForecasts || [];

  const { percentageChange = 0, trend = 'stable', nextMonthPrediction = 0, lastMonthExpenses = 0 } = summary;

  const TrendIcon = trend === 'increasing' ? TrendingUp : trend === 'decreasing' ? TrendingDown : Minus;
  const trendColor = trend === 'increasing' ? 'text-red-500' : trend === 'decreasing' ? 'text-emerald-500' : 'text-amber-500';

  const chartData = (chart.labels || []).map((month, i) => ({
    month,
    expenses: chart.expenses?.[i] ?? null,
    income:   chart.income?.[i]   ?? null,
  }));

  const noData = !chart.labels?.length;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Last Month</p>
          <p className="font-display font-bold text-3xl text-slate-800 dark:text-white">{fmt(lastMonthExpenses)}</p>
          <p className="text-xs text-slate-400 mt-1">Actual expenses</p>
        </div>
        <div className="card p-5 text-center border-blue-200 dark:border-blue-800">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Next Month Forecast</p>
          <p className="font-display font-bold text-3xl text-blue-500">{fmt(nextMonthPrediction)}</p>
          <p className="text-xs text-slate-400 mt-1">AI prediction</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Trend</p>
          <div className="flex items-center justify-center gap-2">
            <TrendIcon className={cn('w-6 h-6', trendColor)} />
            <p className={cn('font-display font-bold text-3xl', trendColor)}>
              {Math.abs(percentageChange)}%
            </p>
          </div>
          <p className="text-xs text-slate-400 mt-1 capitalize">{trend} trend</p>
        </div>
      </div>

      {/* Forecast chart */}
      <div className="card p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display font-bold text-base">6-Month History + 3-Month Forecast</h3>
            <p className="text-xs text-slate-400 mt-0.5">Dotted section = predicted values via linear regression</p>
          </div>
          <span className="badge badge-info text-xs">AI Forecast</span>
        </div>
        {noData ? (
          <EmptyState icon="🔮" title="Not enough data yet" description="Add at least 2 months of transactions to generate forecasts." />
        ) : (
          <TrendLineChart data={chartData} height={280} showForecast forecastStart={6} />
        )}
      </div>

      {/* Next 3 months detail */}
      {(forecast.labels?.length ?? 0) > 0 && (
        <div className="card p-5">
          <h3 className="font-display font-bold text-base mb-4">3-Month Forecast Detail</h3>
          <div className="grid grid-cols-3 gap-4">
            {forecast.labels.map((label, i) => (
              <div key={label} className="text-center p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">{label}</p>
                <p className="font-display font-bold text-xl text-blue-500 mb-1">{fmt(forecast.expenses?.[i] ?? 0)}</p>
                <p className="text-xs text-slate-400">expenses</p>
                {(forecast.income?.[i] ?? 0) > 0 && (
                  <>
                    <div className="border-t border-slate-200 dark:border-slate-700 my-2" />
                    <p className="font-display font-bold text-base text-emerald-500">{fmt(forecast.income[i])}</p>
                    <p className="text-xs text-slate-400">income</p>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category forecasts */}
      {categoryForecasts.length > 0 && (
        <div className="card p-5">
          <h3 className="font-display font-bold text-base mb-1">Category Forecast (Next Month)</h3>
          <p className="text-xs text-slate-400 mb-5">Predicted spending per category</p>
          <div className="space-y-3">
            {categoryForecasts.slice(0, 8).map(c => {
              const meta  = CATEGORY_META[c.category] || { label: c.category, icon: '📦', color: '#94A3B8' };
              const total = categoryForecasts.reduce((s, x) => s + (x.predicted || 0), 0) || 1;
              const pct   = Math.round(((c.predicted || 0) / total) * 100);
              return (
                <div key={c.category}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <div className="flex items-center gap-2">
                      <span>{meta.icon}</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{meta.label}</span>
                    </div>
                    <span className="font-bold text-blue-500">{fmt(c.predicted)}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: meta.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs text-slate-400 text-center pb-2">
        * Forecasts use linear regression on your last 6 months. Actual results may vary.
      </p>
    </div>
  );
}
