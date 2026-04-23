'use client';

import { useState, useCallback } from 'react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import TransactionList from '@/components/transactions/TransactionList';
import TransactionModal from '@/components/transactions/TransactionModal';
import { PageLoader, EmptyState } from '@/components/ui/index';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, CATEGORY_META } from '@/lib/categories';
import { Plus, Download, Search, Filter } from 'lucide-react';

const ALL_CATS = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export default function TransactionsPage() {
  const { user } = useAuth();
  const symbol   = user?.currencySymbol || '$';

  const [modalOpen, setModalOpen]  = useState(false);
  const [editTx,    setEditTx]     = useState(null);
  const [version,   setVersion]    = useState(0);

  // Filter state
  const [search,    setSearch]     = useState('');
  const [typeF,     setTypeF]      = useState('');
  const [catF,      setCatF]       = useState('');
  const [startDate, setStartDate]  = useState('');
  const [endDate,   setEndDate]    = useState('');

  // Build query string
  const params = new URLSearchParams({ limit: '200' });
  if (typeF)     params.set('type', typeF);
  if (catF)      params.set('category', catF);
  if (startDate) params.set('startDate', startDate);
  if (endDate)   params.set('endDate', endDate);
  if (search)    params.set('search', search);

  const { data, loading, refetch } = useApi(
    `/api/transactions?${params.toString()}`,
    { dependencies: [version, typeF, catF, startDate, endDate, search] }
  );

  const transactions = data?.transactions || [];

  // Computed totals
  const totalIncome   = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const fmt = n => `${symbol}${Math.round(n).toLocaleString()}`;

  function handleSaved() {
    setVersion(v => v + 1);
    setModalOpen(false);
    setEditTx(null);
  }

  // CSV Export
  function exportCSV() {
    const rows = [
      ['Date', 'Type', 'Category', 'Description', 'Amount', 'Notes'],
      ...transactions.map(t => [
        new Date(t.date).toLocaleDateString(),
        t.type,
        CATEGORY_META[t.category]?.label || t.category,
        `"${t.description}"`,
        t.amount,
        t.notes || '',
      ])
    ];
    const csv  = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `finwise-transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display font-bold text-2xl">Transactions</h2>
          <p className="text-slate-400 text-sm mt-0.5">All your income and expense records</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary gap-2" onClick={exportCSV}>
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button className="btn-primary" onClick={() => { setEditTx(null); setModalOpen(true); }}>
            <Plus className="w-4 h-4" /> Add Transaction
          </button>
        </div>
      </div>

      {/* Summary pills */}
      {!loading && transactions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <span className="badge badge-success">↑ Income: {fmt(totalIncome)}</span>
          <span className="badge badge-danger">↓ Expenses: {fmt(totalExpenses)}</span>
          <span className="badge badge-info">
            Net: {totalIncome >= totalExpenses ? '+' : ''}{fmt(totalIncome - totalExpenses)}
          </span>
          <span className="badge badge-purple">{transactions.length} records</span>
        </div>
      )}

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search transactions…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-base pl-9"
            />
          </div>
          {/* Type filter */}
          <select
            value={typeF}
            onChange={e => setTypeF(e.target.value)}
            className="input-base w-36"
          >
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          {/* Category filter */}
          <select
            value={catF}
            onChange={e => setCatF(e.target.value)}
            className="input-base w-44"
          >
            <option value="">All Categories</option>
            {ALL_CATS.map(id => (
              <option key={id} value={id}>
                {CATEGORY_META[id]?.icon} {CATEGORY_META[id]?.label}
              </option>
            ))}
          </select>
          {/* Date range */}
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="input-base w-36"
            title="Start date"
          />
          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className="input-base w-36"
            title="End date"
          />
          {/* Clear filters */}
          {(search || typeF || catF || startDate || endDate) && (
            <button
              className="btn-secondary text-xs"
              onClick={() => { setSearch(''); setTypeF(''); setCatF(''); setStartDate(''); setEndDate(''); }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="card p-5">
        {loading ? (
          <PageLoader text="Loading transactions…" />
        ) : transactions.length ? (
          <TransactionList
            transactions={transactions}
            onEdit={tx => { setEditTx(tx); setModalOpen(true); }}
            onDeleted={() => setVersion(v => v + 1)}
          />
        ) : (
          <EmptyState
            icon="🔍"
            title="No transactions found"
            description={(search || typeF || catF) ? 'Try clearing your filters' : 'Add your first transaction to get started'}
            action={
              !search && !typeF && !catF && (
                <button className="btn-primary" onClick={() => setModalOpen(true)}>
                  <Plus className="w-4 h-4" /> Add Transaction
                </button>
              )
            }
          />
        )}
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
