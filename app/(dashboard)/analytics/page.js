'use client';

import dynamic from 'next/dynamic';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { PageLoader, EmptyState } from '@/components/ui/index';
import { cn } from '@/lib/utils';
import { RefreshCw } from 'lucide-react';

const IncomeExpenseChart = dynamic(() => import('@/components/charts/IncomeExpenseChart'), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />,
});
const TrendLineChart = dynamic(() => import('@/components/charts/TrendLineChart'), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />,
});
const CategoryPieChart = dynamic(() => import('@/components/charts/CategoryPieChart'), {
  ssr: false,
  loading: () => <div className="h-44 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />,
});

export default function AnalyticsPage() {
  const { user }  = useAuth();
  const symbol    = user?.currencySymbol || '$';
  const fmt       = n => `${symbol}${Math.round(n || 0).toLocaleString()}`;

  const { data, loading, error, refetch } = useApi('/api/analytics');

  if (loading) return <PageLoader text="Crunching your numbers…" />;
  if (error)   return (
    <div className="text-center py-16">
      <p className="text-red-500 mb-3">{error}</p>
      <button className="btn-secondary" onClick={refetch}><RefreshCw className="w-4 h-4" /> Retry</button>
    </div>
  );

  const monthlyTrend      = data?.monthlyTrend      || [];
  const categoryBreakdown = data?.categoryBreakdown || [];
  const currentMonth      = data?.currentMonth      || { income: 0, expenses: 0, savings: 0, savingsRate: 0 };
  const previousMonth     = data?.previousMonth     || { income: 0, expenses: 0 };
  const insights          = data?.insights          || [];

  const savRate = currentMonth.savingsRate || 0;
  const expDiff = previousMonth.expenses > 0
    ? Math.round(((currentMonth.expenses - previousMonth.expenses) / previousMonth.expenses) * 100)
    : null;

  return (
    <div className="space-y-6">
      {/* Summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Income',       value: fmt(currentMonth.income),   color: 'text-emerald-500' },
          { label: 'Expenses',     value: fmt(currentMonth.expenses),  color: 'text-red-500' },
          { label: 'Savings',      value: fmt(currentMonth.savings),   color: 'text-blue-500' },
          { label: 'Savings Rate', value: `${savRate}%`,               color: savRate >= 20 ? 'text-emerald-500' : savRate < 10 ? 'text-red-500' : 'text-amber-500' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">{s.label}</p>
            <p className={cn('font-display font-bold text-2xl', s.color)}>{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">This month</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="font-display font-bold text-base mb-1">12-Month Overview</h3>
          <p className="text-slate-400 text-xs mb-4">Income vs Expenses trend</p>
          <IncomeExpenseChart data={monthlyTrend} height={270} />
        </div>
        <div className="card p-5">
          <h3 className="font-display font-bold text-base mb-1">Spending by Category</h3>
          <p className="text-slate-400 text-xs mb-4">Current month breakdown</p>
          <CategoryPieChart data={categoryBreakdown} height={230} />
        </div>
      </div>

      {/* Category breakdown bars */}
      <div className="card p-5">
        <h3 className="font-display font-bold text-base mb-1">Category Deep Dive</h3>
        <p className="text-slate-400 text-xs mb-5">Spending per category this month</p>
        {categoryBreakdown.length ? (
          <div className="space-y-3">
            {categoryBreakdown.map(cat => (
              <div key={cat.category}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <div className="flex items-center gap-2">
                    <span>{cat.icon}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{cat.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{fmt(cat.total)}</span>
                    <span className="w-10 text-right text-slate-400 text-xs">{cat.percentage}%</span>
                  </div>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${cat.percentage}%`, background: cat.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="📦" title="No categories yet" description="Add expense transactions to see per-category breakdown." />
        )}
      </div>

      {/* AI insights */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-400 to-blue-500 flex items-center justify-center">🤖</div>
          <div>
            <h3 className="font-display font-bold text-base">AI Analysis</h3>
            <p className="text-slate-400 text-xs">Server-computed pattern detection</p>
          </div>
        </div>
        {insights.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {insights.map((ins, i) => (
              <div key={i} className={cn('insight-card', `insight-${ins.type}`)}>
                <p className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-1">{ins.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{ins.text}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="💡" title="More data needed" description="Add at least a month of transactions to generate insights." />
        )}
        {expDiff !== null && (
          <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-sm text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Month-over-month: </span>
            Expenses {expDiff >= 0 ? 'up' : 'down'}{' '}
            <span className={cn('font-bold', expDiff > 0 ? 'text-red-500' : 'text-emerald-500')}>
              {Math.abs(expDiff)}%
            </span>{' '}
            vs last month ({fmt(previousMonth.expenses)} → {fmt(currentMonth.expenses)})
          </div>
        )}
      </div>
    </div>
  );
}
