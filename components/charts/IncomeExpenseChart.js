'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';

function CustomTooltip({ active, payload, label, symbol }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 shadow-xl text-sm">
      <p className="font-bold text-slate-700 dark:text-slate-200 mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-slate-500 dark:text-slate-400">{p.name}:</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {symbol}{(p.value ?? 0).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function IncomeExpenseChart({ data = [], height = 260 }) {
  const { user } = useAuth();
  const symbol = user?.currencySymbol || '$';

  const hasData = Array.isArray(data) && data.some(d => (d.income || 0) + (d.expenses || 0) > 0);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-slate-400" style={{ height }}>
        <span className="text-3xl">📊</span>
        <p className="text-sm">No data yet — add some transactions</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} barCategoryGap="25%" barGap={3} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.08)" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          axisLine={false}
          tickLine={false}
          width={58}
          tickFormatter={v => `${symbol}${v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v}`}
        />
        <Tooltip content={<CustomTooltip symbol={symbol} />} cursor={{ fill: 'rgba(100,116,139,0.05)' }} />
        <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} formatter={v => <span style={{ color: '#94a3b8' }}>{v}</span>} />
        <Bar dataKey="income"   name="Income"   fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={40} />
        <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[5, 5, 0, 0]} maxBarSize={40} fillOpacity={0.85} />
      </BarChart>
    </ResponsiveContainer>
  );
}
