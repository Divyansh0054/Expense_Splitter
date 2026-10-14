import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { CategoryBreakdown } from '../../api/analytics.js';
import { formatPaise } from '../../utils/money.js';

interface CategoryPieChartProps {
  data: CategoryBreakdown[];
  currency: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  FOOD: '#f59e0b', // amber
  TRANSPORT: '#3b82f6', // blue
  UTILITIES: '#6366f1', // indigo
  ENTERTAINMENT: '#a855f7', // purple
  SHOPPING: '#10b981', // emerald
  OTHER: '#64748b', // slate
};

export const CategoryPieChart: React.FC<CategoryPieChartProps> = ({
  data,
  currency,
}) => {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400 text-xs">
        No category data available yet.
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: d.category.charAt(0) + d.category.slice(1).toLowerCase(),
    value: d.totalAmount,
    color: CATEGORY_COLORS[d.category] || '#64748b',
    percentage: d.percentage,
    count: d.count,
  }));

  return (
    <div className="flex flex-col md:flex-row items-center gap-6 h-72">
      <div className="h-64 w-full md:w-1/2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={4}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  return (
                    <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800 text-xs">
                      <p className="font-semibold text-slate-300">{item.name}</p>
                      <p className="text-sm font-extrabold text-white mt-0.5">
                        {formatPaise(item.value, currency)} ({item.percentage}%)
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
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="w-full md:w-1/2 space-y-2 pr-2">
        {chartData.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-medium text-slate-700">{item.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-slate-900 font-semibold">
                {formatPaise(item.value, currency)}
              </span>
              <span className="text-slate-400 font-medium text-[11px] w-10 text-right">
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
