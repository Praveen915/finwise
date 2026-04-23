'use client';

import { useState } from 'react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { PageLoader, EmptyState } from '@/components/ui/index';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp, Shield, TrendingUp, Zap, RefreshCw } from 'lucide-react';

const RISK_STYLES = {
  low:    { badge: 'badge-success', dot: 'bg-emerald-500', border: 'border-t-emerald-500', label: '🟢 Low Risk' },
  medium: { badge: 'badge-warning', dot: 'bg-amber-500',   border: 'border-t-amber-500',   label: '🟡 Medium Risk' },
  high:   { badge: 'badge-danger',  dot: 'bg-red-500',     border: 'border-t-red-500',     label: '🔴 High Risk' },
};

const RISK_ICONS = { low: Shield, medium: TrendingUp, high: Zap };

function InvestmentCard({ product, symbol }) {
  const [expanded, setExpanded] = useState(false);
  const styles  = RISK_STYLES[product.risk];
  const RiskIcon = RISK_ICONS[product.risk];

  return (
    <div className={cn(
      'card border-t-4 p-5 flex flex-col gap-3 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md',
      styles.border
    )} onClick={() => setExpanded(v => !v)}>

      <div className="flex items-start justify-between gap-2">
        <div>
          <span className={cn('badge mb-2 text-xs', styles.badge)}>{styles.label}</span>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{product.icon}</span>
            <h3 className="font-display font-bold text-base">{product.title}</h3>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-slate-400 flex-shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0 mt-1" />}
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{product.description}</p>

      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3">
          <p className="text-xs text-slate-400 mb-0.5">Expected Returns</p>
          <p className="font-display font-bold text-sm text-slate-800 dark:text-slate-200">{product.expectedReturns}</p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3">
          <p className="text-xs text-slate-400 mb-0.5">Time Horizon</p>
          <p className="font-display font-bold text-sm text-slate-800 dark:text-slate-200">{product.timeHorizon}</p>
        </div>
      </div>

      {product.monthlyAmount > 0 && (
        <div className="flex items-center gap-2 p-2.5 bg-brand-500/8 dark:bg-brand-500/10 rounded-xl">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
          <span className="text-xs text-brand-600 dark:text-brand-400 font-semibold">
            Suggested monthly: {symbol}{product.monthlyAmount.toLocaleString()}
          </span>
        </div>
      )}

      {/* Expanded steps */}
      {expanded && product.steps?.length > 0 && (
        <div className="border-t border-slate-100 dark:border-slate-700 pt-3 mt-1">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">How to get started</p>
          <ol className="space-y-2">
            {product.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-400">
                <span className="w-5 h-5 rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default function InvestmentsPage() {
  const { user } = useAuth();
  const symbol   = user?.currencySymbol || '$';
  const fmt      = n => `${symbol}${Math.round(n || 0).toLocaleString()}`;

  const [filter, setFilter] = useState('all');
  const { data, loading, error, refetch } = useApi('/api/investments');

  if (loading) return <PageLoader text="Building your investment profile…" />;
  if (error)   return (
    <div className="text-center py-16">
      <p className="text-red-500 mb-3">{error}</p>
      <button className="btn-secondary" onClick={refetch}><RefreshCw className="w-4 h-4" /> Retry</button>
    </div>
  );

  const { suggestions = [], profile = {} } = data || {};
  const filtered = filter === 'all' ? suggestions : suggestions.filter(s => s.risk === filter);

  const savingsRateColor =
    profile.savingsRate >= 20 ? 'text-emerald-500'
    : profile.savingsRate >= 10 ? 'text-amber-500'
    : 'text-red-500';

  return (
    <div className="space-y-6">
      {/* Investor profile card */}
      <div className="card p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-60">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-400 to-blue-500 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="font-display font-bold text-base">{profile.label || 'Investor Profile'}</p>
                <p className="text-xs text-slate-400">Based on your last 3 months of data</p>
              </div>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mt-2">
              {profile.description}
            </p>
          </div>
          <div className="flex gap-3 flex-wrap">
            {[
              { label: 'Savings Rate',     value: `${profile.savingsRate || 0}%`,      color: savingsRateColor },
              { label: 'Monthly Income',   value: fmt(profile.monthlyIncome),           color: 'text-emerald-500' },
              { label: 'Investable/mo',    value: fmt(profile.investableAmount),        color: 'text-blue-500' },
            ].map(s => (
              <div key={s.label} className="text-center px-4 py-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400 mb-0.5">{s.label}</p>
                <p className={cn('font-display font-bold text-xl', s.color)}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Risk filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm text-slate-400 font-medium">Filter by risk:</span>
        {['all', 'low', 'medium', 'high'].map(r => (
          <button
            key={r}
            onClick={() => setFilter(r)}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all',
              filter === r
                ? r === 'low'    ? 'bg-emerald-500 text-white border-emerald-500'
                  : r === 'medium' ? 'bg-amber-500 text-white border-amber-500'
                  : r === 'high'   ? 'bg-red-500 text-white border-red-500'
                  : 'bg-slate-700 text-white border-slate-700'
                : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-400'
            )}
          >
            {r === 'all' ? 'All' : r.charAt(0).toUpperCase() + r.slice(1) + ' Risk'}
          </button>
        ))}
        <span className="text-xs text-slate-400 ml-1">{filtered.length} suggestions</span>
      </div>

      {/* Investment cards grid */}
      {filtered.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(product => (
            <InvestmentCard key={product.id} product={product} symbol={symbol} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="📈"
          title="No suggestions for this filter"
          description="Try a different risk level or add more transactions to improve your profile."
        />
      )}

      {/* Disclaimer */}
      <p className="text-xs text-slate-400 text-center pb-2 max-w-xl mx-auto">
        ⚠️ Investment suggestions are educational and rule-based. They do not constitute licensed financial advice. Always consult a qualified financial advisor before investing.
      </p>
    </div>
  );
}
