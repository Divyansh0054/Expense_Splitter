import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { MonthlyTrend } from '../../api/analytics.js';
import { formatPaise } from '../../utils/money.js';

interface MonthlySpendingChartProps {
  data: MonthlyTrend[];
  currency: string;
}

export const MonthlySpendingChart: React.FC<MonthlySpendingChartProps> = ({
  data,
  currency,
}) => {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400 text-xs">
        No spending trend data available yet.
      </div>
    );
  }

  // Format amount to rupees for chart axis
  const chartData = data.map((d) => ({
    ...d,
    amountRupees: d.amount / 100,
  }));

  return (
    <div className="h-72 w-full pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis
            dataKey="monthLabel"
            stroke="#94a3b8"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#94a3b8"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload as MonthlyTrend;
                return (
                  <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800 text-xs">
                    <p className="font-semibold text-slate-300">{item.monthLabel}</p>
                    <p className="text-sm font-extrabold text-white mt-1">
                      {formatPaise(item.amount, currency)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {item.count} expense{item.count > 1 ? 's' : ''}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar
            dataKey="amountRupees"
            fill="#6366f1"
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
