import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../api/analytics.js';
import { groupsApi } from '../api/groups.js';
import { Card } from '../components/common/Card.js';
import { LoadingSpinner } from '../components/common/LoadingSpinner.js';
import { MonthlySpendingChart } from '../components/analytics/MonthlySpendingChart.js';
import { CategoryPieChart } from '../components/analytics/CategoryPieChart.js';
import { MemberContributionChart } from '../components/analytics/MemberContributionChart.js';
import { formatPaise } from '../utils/money.js';
import {
  TrendingUp,
  Receipt,
  HandCoins,
  ArrowLeft,
  PieChart as PieIcon,
  BarChart2,
  Users2,
  Award,
} from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();

  const { data: group } = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => groupsApi.getGroupById(groupId!),
    enabled: !!groupId,
  });

  const {
    data: analytics,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['analytics', groupId],
    queryFn: () => analyticsApi.getGroupAnalytics(groupId!),
    enabled: !!groupId,
  });

  if (isLoading) {
    return <LoadingSpinner fullPage message="Crunching group spending analytics..." />;
  }

  if (error || !analytics) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Could not load analytics</h3>
        <p className="text-xs text-slate-500">{(error as any)?.message || 'Something went wrong.'}</p>
        <Link to={`/groups/${groupId}`}>
          <span className="text-sm font-semibold text-indigo-600 hover:underline">
            Return to Group
          </span>
        </Link>
      </div>
    );
  }

  // Find top category and top spender
  const topCategory = analytics.categoryBreakdown.length
    ? [...analytics.categoryBreakdown].sort((a, b) => b.totalAmount - a.totalAmount)[0]
    : null;

  const topSpender = analytics.memberContributions.length
    ? [...analytics.memberContributions].sort((a, b) => b.totalPaid - a.totalPaid)[0]
    : null;

  return (
    <div className="space-y-6">
      {/* Header & Back link */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <Link
            to={`/groups/${groupId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {group?.name || 'Group'}
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Spending Analytics & Insights
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Visual breakdown of expenses, category habits, and member contributions
          </p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Expenses
            </p>
            <p className="text-xl font-extrabold font-mono text-slate-900 mt-0.5">
              {formatPaise(analytics.totalSpending, analytics.currency)}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <HandCoins className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Settled
            </p>
            <p className="text-xl font-extrabold font-mono text-emerald-600 mt-0.5">
              {formatPaise(analytics.totalSettled, analytics.currency)}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Top Category
            </p>
            <p className="text-sm font-bold text-slate-800 mt-0.5 truncate max-w-[140px]">
              {topCategory ? `${topCategory.category} (${topCategory.percentage}%)` : 'None'}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Top Contributor
            </p>
            <p className="text-sm font-bold text-slate-800 mt-0.5 truncate max-w-[140px]">
              {topSpender ? topSpender.name : 'None'}
            </p>
          </div>
        </Card>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Monthly Trend */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Monthly Spending Trend</h3>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Over time</span>
          </div>
          <MonthlySpendingChart
            data={analytics.monthlyTrend}
            currency={analytics.currency}
          />
        </Card>

        {/* Chart 2: Category Breakdown */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">Category Breakdown</h3>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">By percentage</span>
          </div>
          <CategoryPieChart
            data={analytics.categoryBreakdown}
            currency={analytics.currency}
          />
        </Card>
      </div>

      {/* Chart 3: Member Contributions */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users2 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Member Contributions</h3>
          </div>
          <span className="text-[11px] text-slate-400 font-medium">Amount paid vs share owed</span>
        </div>
        <MemberContributionChart
          data={analytics.memberContributions}
          currency={analytics.currency}
        />
      </Card>
    </div>
  );
};
