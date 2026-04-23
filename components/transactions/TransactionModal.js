'use client';

import { useState, useEffect } from 'react';
import { Modal, Toast } from '@/components/ui/index';
import { CATEGORY_META, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/categories';
import { useApiMutation } from '@/hooks/useApi';

const today = () => new Date().toISOString().split('T')[0];

const DEFAULT_FORM = {
  type:        'expense',
  amount:      '',
  category:    'food',
  description: '',
  date:        today(),
  notes:       '',
};

/**
 * TransactionModal
 * Used for both ADD (no tx prop) and EDIT (tx prop provided).
 */
export default function TransactionModal({ open, onClose, onSaved, tx = null }) {
  const { mutate, loading } = useApiMutation();
  const [form,  setForm]  = useState(DEFAULT_FORM);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const isEdit = !!tx;

  // Populate form when editing
  useEffect(() => {
    if (tx) {
      setForm({
        type:        tx.type,
        amount:      tx.amount.toString(),
        category:    tx.category,
        description: tx.description,
        date:        new Date(tx.date).toISOString().split('T')[0],
        notes:       tx.notes || '',
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setError('');
  }, [tx, open]);

  const update = key => e => setForm(p => ({ ...p, [key]: e.target.value }));

  // When type changes, reset category to a valid one for that type
  function setType(type) {
    const defaultCat = type === 'income' ? 'salary' : 'food';
    setForm(p => ({ ...p, type, category: defaultCat }));
  }

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const payload = {
      type:        form.type,
      amount:      parseFloat(form.amount),
      category:    form.category,
      description: form.description.trim(),
      date:        form.date,
      notes:       form.notes.trim() || undefined,
    };

    if (!payload.description) { setError('Description is required'); return; }
    if (isNaN(payload.amount) || payload.amount <= 0) { setError('Enter a valid amount'); return; }

    const url    = isEdit ? `/api/transactions/${tx._id}` : '/api/transactions';
    const method = isEdit ? 'PUT' : 'POST';

    const { data, error: apiErr } = await mutate(url, {
      method,
      body: JSON.stringify(payload),
    });

    if (apiErr) { setError(apiErr); return; }

    setToast(isEdit ? 'Transaction updated!' : 'Transaction added!');
    onSaved?.(data.transaction);
    if (!isEdit) setForm({ ...DEFAULT_FORM, date: today() });
    setTimeout(onClose, 600);
  }

  return (
    <>
      <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Transaction' : 'Add Transaction'}>
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type toggle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Type</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {['expense', 'income'].map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                    form.type === t
                      ? t === 'income'
                        ? 'bg-white dark:bg-navy-800 text-emerald-600 shadow-sm'
                        : 'bg-white dark:bg-navy-800 text-red-500 shadow-sm'
                      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  {t === 'income' ? '📥 Income' : '📤 Expense'}
                </button>
              ))}
            </div>
          </div>

          {/* Amount + Date row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Amount</label>
              <input
                type="number"
                placeholder="0.00"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={update('amount')}
                className="input-base"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={update('date')}
                className="input-base"
                required
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Description</label>
            <input
              type="text"
              placeholder="e.g. Grocery shopping"
              value={form.description}
              onChange={update('description')}
              className="input-base"
              maxLength={200}
              required
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Category</label>
            <select value={form.category} onChange={update('category')} className="input-base">
              {categories.map(id => (
                <option key={id} value={id}>
                  {CATEGORY_META[id]?.icon} {CATEGORY_META[id]?.label || id}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
              Notes <span className="normal-case font-normal">(optional)</span>
            </label>
            <textarea
              placeholder="Any extra details…"
              value={form.notes}
              onChange={update('notes')}
              rows={2}
              className="input-base resize-none"
              maxLength={500}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving…
              </span>
            ) : isEdit ? 'Update Transaction' : 'Add Transaction'}
          </button>
        </form>
      </Modal>

      {toast && <Toast message={`✅ ${toast}`} onClose={() => setToast(null)} />}
    </>
  );
}
