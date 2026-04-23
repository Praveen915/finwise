'use client';

/**
 * Goals page — uses the analytics API for real spend data
 * and localStorage ONLY for goal limits (no sensitive data stored).
 * A production version would persist goals to MongoDB via /api/goals.
 * This implementation stores goal limits in a user-scoped key so
 * different users don't share goals on the same browser.
 */

import { useState, useEffect } from 'react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/ui/index';
import { CATEGORY_META, EXPENSE_CATEGORIES } from '@/lib/categories';
import { cn } from '@/lib/utils';
import { Target, Plus, Trash2 } from 'lucide-react';

export default function GoalsPage() {
  const { user } = useAuth();
  const symbol   = user?.currencySymbol || '$';
  const fmt      = n => `${symbol}${Math.round(n || 0).toLocaleString()}`;

  const GOALS_KEY = `finwise_goals_${user?.id || 'guest'}`;

  const [goals,       setGoals]      = useState([]);
  const [modalOpen,   setModalOpen]  = useState(false);
  const [newCategory, setNewCat]     = useState('food');
  const [newLimit,    setNewLimit]   = useState('');
  const [formError,   setFormError]  = useState('');

  // Load goals from localStorage on mount
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GOALS_KEY) || '[]');
      setGoals(saved);
    } catch { setGoals([]); }
  }, [GOALS_KEY]);

  function persistGoals(updated) {
    setGoals(updated);
    localStorage.setItem(GOALS_KEY, JSON.stringify(updated));
  }

  function addGoal() {
    setFormError('');
    const limit = parseFloat(newLimit);
    if (!limit || limit <= 0) { setFormError('Enter a valid amount'); return; }
    const updated = goals.filter(g => g.category !== newCategory);
    updated.push({ id: Date.now(), category: newCategory, limit });
    persistGoals(updated);
    setModalOpen(false);
    setNewLimit('');
  }

  function deleteGoal(id) {
    persistGoals(goals.filter(g => g.id !== id));
  }

  // Get real spend data from analytics API
  const { data: analytics, loading } = useApi('/api/analytics');
  const catSpend = {};
  (analytics?.categoryBreakdown || []).forEach(c => { catSpend[c.category] = c.total; });

  const totalBudget = goals.reduce((s, g) => s + g.limit, 0);
  const totalSpent  = goals.reduce((s, g) => s + (catSpend[g.category] || 0), 0);
  const overCount   = goals.filter(g => (catSpend[g.category] || 0) > g.limit).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display font-bold text-2xl">Budget Goals</h2>
          <p className="text-slate-400 text-sm mt-0.5">Set monthly spending limits per category</p>
        </div>
        <button className="btn-primary" onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add Goal
        </button>
      </div>

      {/* Summary */}
      {goals.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Total Budget</p>
            <p className="font-display font-bold text-2xl text-slate-800 dark:text-white">{fmt(totalBudget)}</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Total Spent</p>
            <p className={cn('font-display font-bold text-2xl', totalSpent > totalBudget ? 'text-red-500' : 'text-emerald-500')}>
              {fmt(totalSpent)}
            </p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Goals Over Budget</p>
            <p className={cn('font-display font-bold text-2xl', overCount > 0 ? 'text-red-500' : 'text-emerald-500')}>
              {overCount}/{goals.length}
            </p>
          </div>
        </div>
      )}

      {/* Goals list */}
      {goals.length === 0 ? (
        <div className="card p-12 text-center">
          <Target className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="font-display font-bold text-slate-600 dark:text-slate-400 mb-1">No goals set yet</h3>
          <p className="text-slate-400 text-sm mb-5">Set monthly spending limits to track your budget</p>
          <button className="btn-primary mx-auto" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Add your first goal
          </button>
        </div>
      ) : (
        <div className="card p-5 space-y-4">
          {goals.map(goal => {
            const meta  = CATEGORY_META[goal.category] || { label: goal.category, icon: '📦', color: '#94A3B8' };
            const spent = catSpend[goal.category] || 0;
            const pct   = Math.min(100, Math.round((spent / goal.limit) * 100));
            const over  = spent > goal.limit;
            const remaining = goal.limit - spent;

            return (
              <div key={goal.id} className="group">
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
                    style={{ background: meta.color + '20' }}
                  >
                    {meta.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">{meta.label}</span>
                      <div className="flex items-center gap-2">
                        {over ? (
                          <span className="badge badge-danger text-xs">Over by {fmt(spent - goal.limit)}</span>
                        ) : (
                          <span className="badge badge-success text-xs">{fmt(remaining)} left</span>
                        )}
                        <button
                          onClick={() => deleteGoal(goal.id)}
                          className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg flex items-center justify-center text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mt-0.5">
                      <span>Spent: {loading ? '…' : fmt(spent)}</span>
                      <span>Limit: {fmt(goal.limit)}</span>
                    </div>
                  </div>
                </div>
                <div className="h-2.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden ml-12">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${pct}%`,
                      background: over ? '#ef4444' : pct > 80 ? '#f59e0b' : meta.color,
                    }}
                  />
                </div>
                <p className="text-right text-xs text-slate-400 mt-0.5 ml-12">{pct}% used</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Goal Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Budget Goal" width="max-w-md">
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 text-sm">
            {formError}
          </div>
        )}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Category</label>
            <select value={newCategory} onChange={e => setNewCat(e.target.value)} className="input-base">
              {EXPENSE_CATEGORIES.map(id => (
                <option key={id} value={id}>
                  {CATEGORY_META[id]?.icon} {CATEGORY_META[id]?.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
              Monthly Limit ({symbol})
            </label>
            <input
              type="number"
              placeholder="e.g. 500"
              value={newLimit}
              onChange={e => setNewLimit(e.target.value)}
              className="input-base"
              min="1"
              step="1"
            />
          </div>
          <button className="btn-primary w-full py-3" onClick={addGoal}>Save Goal</button>
        </div>
      </Modal>
    </div>
  );
}
