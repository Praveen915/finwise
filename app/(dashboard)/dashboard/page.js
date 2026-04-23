'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import StatCard from '@/components/ui/StatCard';
import TransactionList from '@/components/transactions/TransactionList';
import TransactionModal from '@/components/transactions/TransactionModal';
import { PageLoader, EmptyState } from '@/components/ui/index';
import { Wallet, TrendingUp, TrendingDown, PiggyBank, Plus, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Dynamically import Recharts components (no SSR) ──────────
// This is the fix for the white screen crash.
// Recharts uses browser-only APIs (ResizeObserver, SVG) that crash
// when Next.js tries to render them on the server.
const IncomeExpenseChart = dynamic(
  () => import('@/components/charts/IncomeExpenseChart'),
  { ssr: false, loading: () => <div className="h-56 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" /> }
);

const CategoryPieChart = dynamic(
  () => import('@/components/charts/CategoryPieChart'),
  { ssr: false, loading: () => <div className="h-44 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" /> }
);

export default function DashboardPage() {
  const { user } = useAuth();
  const symbol = user?.currencySymbol || '$';

  const [modalOpen, setModalOpen] = useState(false);
  const [editTx,    setEditTx]    = useState(null);
  const [txVersion, setTxVersion] = useState(0);

  const { data: analytics, loading: loadingAnalytics, error: analyticsError, refetch: refetchAnalytics } =
    useApi('/api/analytics', { dependencies: [txVersion] });

  const { data: txData, loading: loadingTx, refetch: refetchTx } =
    useApi('/api/transactions?limit=8&page=1', { dependencies: [txVersion] });

  // Safe defaults — never let undefined reach child components
  const stats = analytics?.currentMonth  || { income: 0, expenses: 0, savings: 0, savingsRate: 0 };
  const prev  = analytics?.previousMonth || { income: 0, expenses: 0, savings: 0 };
  const monthlyTrend       = analytics?.monthlyTrend       || [];
  const categoryBreakdown  = analytics?.categoryBreakdown  || [];
  const insights           = analytics?.insights           || [];

  const fmt = n => `${symbol}${Math.round(n || 0).toLocaleString()}`;

  function expenseChange() {
    if (!prev.expenses || !stats.expenses) return null;
    return Math.round(((stats.expenses - prev.expenses) / prev.expenses) * 100);
  }

  function handleSaved() {
    setTxVersion(v => v + 1);
    setModalOpen(false);
    setEditTx(null);
    refetchAnalytics();
    refetchTx();
  }

  if (loadingAnalytics) return <PageLoader text="Loading your dashboard…" />;

  if (analyticsError) return (
    <div className="text-center py-16">
      <p className="text-red-500 mb-3">Failed to load dashboard: {analyticsError}</p>
      <button className="btn-secondary" onClick={refetchAnalytics}>
        <RefreshCw className="w-4 h-4" /> Retry
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display font-bold text-2xl">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
            {user?.name?.split(' ')[0]} 👋
          </h2>
          <p className="text-slate-400 text-sm mt-0.5">
            Here's your financial overview for{' '}
            {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <button className="btn-primary" onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add Transaction
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Balance"
          value={fmt(stats.income - stats.expenses)}
          icon={Wallet}
          iconBg="bg-brand-500/10"
          iconColor="text-brand-500"
          subValue="This month net"
        />
        <StatCard
          label="Monthly Income"
          value={fmt(stats.income)}
          change={prev.income > 0 ? Math.round(((stats.income - prev.income) / prev.income) * 100) : null}
          icon={TrendingUp}
          iconBg="bg-emerald-500/10"
          iconColor="text-emerald-500"
          accent="income"
        />
        <StatCard
          label="Monthly Expenses"
          value={fmt(stats.expenses)}
          change={expenseChange()}
          icon={TrendingDown}
          iconBg="bg-red-500/10"
          iconColor="text-red-500"
          accent="danger"
        />
        <StatCard
          label="Savings"
          value={fmt(stats.savings)}
          subValue={`${stats.savingsRate || 0}% savings rate`}
          icon={PiggyBank}
          iconBg="bg-amber-500/10"
          iconColor="text-amber-500"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-base">Income vs Expenses</h3>
              <p className="text-slate-400 text-xs mt-0.5">Last 6 months trend</p>
            </div>
          </div>
          <IncomeExpenseChart data={monthlyTrend.slice(-6)} />
        </div>

        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-base">Spending Breakdown</h3>
              <p className="text-slate-400 text-xs mt-0.5">This month by category</p>
            </div>
          </div>
          <CategoryPieChart data={categoryBreakdown} />
        </div>
      </div>

      {/* Recent transactions + Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-base">Recent Transactions</h3>
            <a href="/transactions" className="text-brand-500 text-sm font-semibold hover:text-brand-400 transition-colors">
              View all →
            </a>
          </div>

          {loadingTx ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : txData?.transactions?.length ? (
            <TransactionList
              transactions={txData.transactions}
              onEdit={tx => { setEditTx(tx); setModalOpen(true); }}
              onDeleted={() => setTxVersion(v => v + 1)}
              compact
            />
          ) : (
            <EmptyState
              icon="💳"
              title="No transactions yet"
              description="Add your first income or expense to get started"
              action={
                <button className="btn-primary" onClick={() => setModalOpen(true)}>
                  <Plus className="w-4 h-4" /> Add your first transaction
                </button>
              }
            />
          )}
        </div>

        {/* AI Insights */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-400 to-blue-500 flex items-center justify-center text-sm">
              🤖
            </div>
            <div>
              <h3 className="font-display font-bold text-base">AI Insights</h3>
              <p className="text-slate-400 text-xs">Based on your real data</p>
            </div>
          </div>

          {insights.length ? (
            <div>
              {insights.map((ins, i) => (
                <div key={i} className={cn('insight-card', `insight-${ins.type}`)}>
                  <p className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-0.5">{ins.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{ins.text}</p>
                </div>
              ))}
              <a
                href="/advisor"
                className="flex items-center justify-center gap-1.5 mt-3 text-sm text-brand-500 font-semibold hover:text-brand-400 transition-colors"
              >
                Ask AI Advisor for detailed advice →
              </a>
            </div>
          ) : (
            <EmptyState
              icon="💡"
              title="Add transactions to get insights"
              description="Your AI insights will appear here once you have some data."
            />
          )}
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditTx(null); }}
        onSaved={handleSaved}
        tx={editTx}
      />
    </div>
  );
}
