import { expenseRepository } from '../repositories/expense.repository.js';
import { groupRepository } from '../repositories/group.repository.js';
import { settlementRepository } from '../repositories/settlement.repository.js';
import { NotFoundError } from '../utils/response.js';

export class AnalyticsService {
  async getGroupAnalytics(groupId: string) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found');
    }

    const expenses = await expenseRepository.findAllActiveForGroup(groupId);
    const settlements = await settlementRepository.findAllForGroup(groupId);

    // 1. Total Spending
    const totalSpending = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalSettled = settlements.reduce((sum, st) => sum + st.amount, 0);

    // 2. Category Breakdown
    const categoryTotals: Record<string, { totalAmount: number; count: number }> = {};
    for (const exp of expenses) {
      if (!categoryTotals[exp.category]) {
        categoryTotals[exp.category] = { totalAmount: 0, count: 0 };
      }
      categoryTotals[exp.category].totalAmount += exp.amount;
      categoryTotals[exp.category].count += 1;
    }

    const categoryBreakdown = Object.entries(categoryTotals).map(([category, data]) => ({
      category,
      totalAmount: data.totalAmount,
      count: data.count,
      percentage: totalSpending > 0 ? Number(((data.totalAmount / totalSpending) * 100).toFixed(1)) : 0,
    }));

    // 3. Monthly Spending Trend
    const monthlyMap: Record<string, { monthKey: string; monthLabel: string; amount: number; count: number }> = {};
    for (const exp of expenses) {
      const date = new Date(exp.expenseDate);
      const year = date.getFullYear();
      const month = date.getMonth(); // 0-11
      const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
      const monthLabel = date.toLocaleString('default', { month: 'short', year: 'numeric' });

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { monthKey, monthLabel, amount: 0, count: 0 };
      }
      monthlyMap[monthKey].amount += exp.amount;
      monthlyMap[monthKey].count += 1;
    }

    const monthlyTrend = Object.values(monthlyMap).sort((a, b) => a.monthKey.localeCompare(b.monthKey));

    // 4. Per-Member Contributions
    const memberStatsMap = new Map<
      string,
      {
        userId: string;
        name: string;
        email: string;
        avatarUrl?: string | null;
        totalPaid: number;
        totalShare: number;
        netBalance: number;
      }
    >();

    for (const member of group.members) {
      memberStatsMap.set(member.userId, {
        userId: member.userId,
        name: member.user.name,
        email: member.user.email,
        avatarUrl: member.user.avatarUrl,
        totalPaid: 0,
        totalShare: 0,
        netBalance: 0,
      });
    }

    for (const exp of expenses) {
      if (memberStatsMap.has(exp.paidById)) {
        memberStatsMap.get(exp.paidById)!.totalPaid += exp.amount;
        memberStatsMap.get(exp.paidById)!.netBalance += exp.amount;
      }
      for (const split of exp.splits) {
        if (memberStatsMap.has(split.userId)) {
          memberStatsMap.get(split.userId)!.totalShare += split.amount;
          memberStatsMap.get(split.userId)!.netBalance -= split.amount;
        }
      }
    }

    for (const st of settlements) {
      if (memberStatsMap.has(st.payerId)) {
        memberStatsMap.get(st.payerId)!.netBalance += st.amount;
      }
      if (memberStatsMap.has(st.payeeId)) {
        memberStatsMap.get(st.payeeId)!.netBalance -= st.amount;
      }
    }

    const memberContributions = Array.from(memberStatsMap.values()).map((m) => ({
      ...m,
      contributionPercentage:
        totalSpending > 0 ? Number(((m.totalPaid / totalSpending) * 100).toFixed(1)) : 0,
    }));

    return {
      groupId,
      groupName: group.name,
      currency: group.currency,
      totalSpending,
      totalSettled,
      expenseCount: expenses.length,
      categoryBreakdown,
      monthlyTrend,
      memberContributions,
    };
  }
}

export const analyticsService = new AnalyticsService();
