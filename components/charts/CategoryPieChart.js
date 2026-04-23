'use client';

import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer
} from 'recharts';
import { useAuth } from '@/context/AuthContext';

function CustomTooltip({ active, payload, symbol }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 shadow-xl text-sm">
      <p className="font-bold text-slate-800 dark:text-slate-200">{p.name}</p>
      <p className="text-slate-500 mt-0.5">
        {symbol}{(p.value ?? 0).toLocaleString()} · {p.payload?.percentage ?? 0}%
      </p>
    </div>
  );
}

export default function CategoryPieChart({ data = [], height = 200 }) {
  const { user } = useAuth();
  const symbol = user?.currencySymbol || '$';

  const safeData = Array.isArray(data) ? data.filter(d => d && d.total > 0) : [];

  if (!safeData.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-slate-400" style={{ height }}>
        <span className="text-3xl">🥧</span>
        <p className="text-sm">No expense data this month</p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <div style={{ width: 160, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={safeData}
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={72}
              dataKey="total"
              paddingAngle={2}
              stroke="none"
            >
              {safeData.map((entry, i) => (
                <Cell key={i} fill={entry.color || '#94A3B8'} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip symbol={symbol} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="flex-1 min-w-0 space-y-2">
        {safeData.slice(0, 6).map(cat => (
          <div key={cat.category} className="flex items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color || '#94A3B8' }} />
              <span className="text-slate-600 dark:text-slate-400 truncate text-xs">{cat.label || cat.category}</span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                {symbol}{(cat.total ?? 0).toLocaleString()}
              </span>
              <span className="text-slate-400 text-xs w-8 text-right">{cat.percentage ?? 0}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
