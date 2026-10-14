import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { MemberContribution } from '../../api/analytics.js';
import { formatPaise, getBalanceColor } from '../../utils/money.js';

interface MemberContributionChartProps {
  data: MemberContribution[];
  currency: string;
}

export const MemberContributionChart: React.FC<MemberContributionChartProps> = ({
  data,
  currency,
}) => {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400 text-xs">
        No member contribution data available.
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: d.name,
    totalPaidRupees: d.totalPaid / 100,
    totalShareRupees: d.totalShare / 100,
    raw: d,
  }));

  return (
    <div className="space-y-4 pt-2">
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="name"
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
                  const item = payload[0].payload.raw as MemberContribution;
                  return (
                    <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-xl border border-slate-800 text-xs space-y-1">
                      <p className="font-bold text-sm text-white">{item.name}</p>
                      <div className="flex justify-between gap-4 pt-1">
                        <span className="text-slate-400">Total Paid:</span>
                        <span className="font-mono text-emerald-400 font-semibold">
                          {formatPaise(item.totalPaid, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-400">Total Share:</span>
                        <span className="font-mono text-rose-400 font-semibold">
                          {formatPaise(item.totalShare, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
                        <span className="text-slate-300 font-semibold">Net Balance:</span>
                        <span className={`font-mono font-bold ${getBalanceColor(item.netBalance)}`}>
                          {formatPaise(item.netBalance, currency)}
                        </span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
              iconType="circle"
            />
            <Bar
              name="Paid"
              dataKey="totalPaidRupees"
              fill="#10b981"
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
            />
            <Bar
              name="Share"
              dataKey="totalShareRupees"
              fill="#f43f5e"
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Contribution breakdown table */}
      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden text-xs">
        {data.map((m) => (
          <div key={m.userId} className="p-3 flex items-center justify-between">
            <span className="font-semibold text-slate-800">{m.name}</span>
            <div className="flex items-center gap-4">
              <span className="text-slate-500">
                Paid: <strong className="text-slate-900">{formatPaise(m.totalPaid, currency)}</strong>
              </span>
              <span className="text-slate-500">
                Share: <strong className="text-slate-900">{formatPaise(m.totalShare, currency)}</strong>
              </span>
              <span className={`font-bold font-mono ${getBalanceColor(m.netBalance)}`}>
                {m.netBalance > 0 ? `+${formatPaise(m.netBalance, currency)}` : formatPaise(m.netBalance, currency)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
