'use client';

import { useState } from 'react';
import { CATEGORY_META } from '@/lib/categories';
import { useApiMutation } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { Pencil, Trash2 } from 'lucide-react';
import { Toast } from '@/components/ui/index';
import { cn } from '@/lib/utils';

/**
 * Renders a list of transaction rows with edit/delete actions.
 */
export default function TransactionList({ transactions = [], onEdit, onDeleted, compact = false }) {
  const { user } = useAuth();
  const { mutate, loading: deleting } = useApiMutation();
  const [deletingId, setDeletingId] = useState(null);
  const [toast,      setToast]      = useState(null);

  const symbol = user?.currencySymbol || '$';

  async function handleDelete(tx) {
    if (!confirm(`Delete "${tx.description}"? This cannot be undone.`)) return;
    setDeletingId(tx._id);
    const { error } = await mutate(`/api/transactions/${tx._id}`, { method: 'DELETE' });
    setDeletingId(null);
    if (error) {
      setToast({ message: `Error: ${error}`, type: 'error' });
    } else {
      setToast({ message: 'Transaction deleted', type: 'success' });
      onDeleted?.(tx._id);
    }
  }

  if (!transactions.length) return null;

  return (
    <>
      <div className="space-y-2">
        {transactions.map(tx => {
          const meta = CATEGORY_META[tx.category] || { label: tx.category, icon: '📦', color: '#94A3B8' };
          const date = new Date(tx.date);

          return (
            <div
              key={tx._id}
              className={cn(
                'group flex items-center gap-3 p-3.5 rounded-xl',
                'bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50',
                'hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all',
                deletingId === tx._id && 'opacity-50 pointer-events-none'
              )}
            >
              {/* Category icon */}
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                style={{ background: meta.color + '20' }}
              >
                {meta.icon}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-slate-800 dark:text-slate-200 truncate">
                  {tx.description}
                </p>
                {!compact && (
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {meta.label} · {date.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                )}
              </div>

              {/* Amount */}
              <div className={cn(
                'font-display font-bold text-sm flex-shrink-0',
                tx.type === 'income' ? 'text-emerald-500' : 'text-red-500'
              )}>
                {tx.type === 'income' ? '+' : '-'}{symbol}{tx.amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </div>

              {/* Actions — visible on hover */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                <button
                  onClick={() => onEdit?.(tx)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-50 dark:bg-blue-900/20 text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                  title="Edit"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(tx)}
                  disabled={!!deletingId}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </>
  );
}
