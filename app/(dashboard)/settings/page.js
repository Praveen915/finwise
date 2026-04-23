'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useApiMutation } from '@/hooks/useApi';
import { Toast } from '@/components/ui/index';
import { User, Palette, Shield, Download, LogOut } from 'lucide-react';

const CURRENCIES = [
  { code: 'USD', symbol: '$',  label: 'US Dollar' },
  { code: 'EUR', symbol: '€',  label: 'Euro' },
  { code: 'GBP', symbol: '£',  label: 'British Pound' },
  { code: 'INR', symbol: '₹',  label: 'Indian Rupee' },
  { code: 'JPY', symbol: '¥',  label: 'Japanese Yen' },
  { code: 'CAD', symbol: 'CA$', label: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar' },
];

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { mutate, loading } = useApiMutation();

  const [name,     setName]     = useState(user?.name     || '');
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [toast,    setToast]    = useState(null);
  const [error,    setError]    = useState('');

  async function saveProfile() {
    setError('');
    if (!name.trim()) { setError('Name cannot be empty'); return; }
    const selectedCurrency = CURRENCIES.find(c => c.code === currency);
    const { data, error: apiErr } = await mutate('/api/me', {
      method: 'PATCH',
      body:   JSON.stringify({
        name:           name.trim(),
        currency:       currency,
        currencySymbol: selectedCurrency?.symbol || '$',
      }),
    });
    if (apiErr) { setError(apiErr); return; }
    updateUser(data.user);
    setToast({ message: '✅ Profile updated!', type: 'success' });
  }

  function exportAllData() {
    setToast({ message: '📄 Go to Transactions → Export CSV', type: 'info' });
  }

  const initials = (user?.name || 'U').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Profile card */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <User className="w-5 h-5 text-brand-500" />
          <h3 className="font-display font-bold text-base">Profile Settings</h3>
        </div>

        {/* Avatar */}
        <div className="flex items-center gap-4 mb-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-400 to-blue-500 flex items-center justify-center text-white font-bold text-xl">
            {initials}
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{user?.name}</p>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <p className="text-xs text-slate-400 mt-0.5">Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="input-base"
              maxLength={60}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="input-base opacity-60 cursor-not-allowed"
            />
            <p className="text-xs text-slate-400 mt-1">Email cannot be changed</p>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Currency</label>
            <select value={currency} onChange={e => setCurrency(e.target.value)} className="input-base">
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.label} ({c.code})
                </option>
              ))}
            </select>
          </div>
          <button onClick={saveProfile} disabled={loading} className="btn-primary w-full py-3">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving…
              </span>
            ) : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <Shield className="w-5 h-5 text-brand-500" />
          <h3 className="font-display font-bold text-base">Account Actions</h3>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
            <div>
              <p className="font-semibold text-sm text-slate-700 dark:text-slate-300">Export Data</p>
              <p className="text-xs text-slate-400 mt-0.5">Download all transactions as CSV</p>
            </div>
            <button onClick={exportAllData} className="btn-secondary text-xs py-1.5 px-3">
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
            <div>
              <p className="font-semibold text-sm text-slate-700 dark:text-slate-300">Sign Out</p>
              <p className="text-xs text-slate-400 mt-0.5">Log out of your account</p>
            </div>
            <button onClick={logout} className="btn-danger text-xs py-1.5 px-3">
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* App info */}
      <div className="text-center text-xs text-slate-400 pb-2 space-y-0.5">
        <p className="font-display font-bold text-slate-500">FinWise v1.0.0</p>
        <p>Next.js 14 · MongoDB · Anthropic Claude · JWT Auth</p>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
