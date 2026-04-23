'use client';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { useAuth } from '@/context/AuthContext';

function CustomTooltip({ active, payload, label, symbol }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 shadow-xl text-sm">
      <p className="font-bold text-slate-700 dark:text-slate-200 mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-slate-500 dark:text-slate-400">{p.name}:</span>
          <span className="font-semibold" style={{ color: p.color }}>
            {p.value != null ? `${symbol}${p.value.toLocaleString()}` : '—'}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function TrendLineChart({
  data = [],
  height = 280,
  showForecast = false,
  forecastStart = 6,
}) {
  const { user } = useAuth();
  const symbol = user?.currencySymbol || '$';

  const safeData = Array.isArray(data) ? data : [];
  const hasData = safeData.some(d => (d.income || 0) + (d.expenses || 0) > 0);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-slate-400" style={{ height }}>
        <span className="text-3xl">📈</span>
        <p className="text-sm">Not enough data yet</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={safeData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.08)" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 10, fill: '#94a3b8' }}
          axisLine={false}
          tickLine={false}
          width={56}
          tickFormatter={v => v > 0 ? `${symbol}${v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v}` : ''}
        />
        <Tooltip content={<CustomTooltip symbol={symbol} />} />
        <Legend
          wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
          formatter={v => <span style={{ color: '#94a3b8' }}>{v}</span>}
        />
        {showForecast && safeData[forecastStart - 1]?.month && (
          <ReferenceLine
            x={safeData[forecastStart - 1].month}
            stroke="#94a3b8"
            strokeDasharray="4 4"
            label={{ value: 'Forecast →', position: 'insideTopRight', fontSize: 10, fill: '#94a3b8' }}
          />
        )}
        <Line type="monotone" dataKey="income"   name="Income"   stroke="#10b981" strokeWidth={2.5} dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }} activeDot={{ r: 5 }} connectNulls={false} />
        <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 3, fill: '#ef4444', strokeWidth: 0 }} activeDot={{ r: 5 }} connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
