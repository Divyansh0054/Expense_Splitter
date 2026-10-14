import { apiRequest } from './client.js';

export interface CategoryBreakdown {
  category: string;
  totalAmount: number;
  count: number;
  percentage: number;
}

export interface MonthlyTrend {
  monthKey: string;
  monthLabel: string;
  amount: number;
  count: number;
}

export interface MemberContribution {
  userId: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  totalPaid: number;
  totalShare: number;
  netBalance: number;
  contributionPercentage: number;
}

export interface GroupAnalytics {
  groupId: string;
  groupName: string;
  currency: string;
  totalSpending: number;
  totalSettled: number;
  expenseCount: number;
  categoryBreakdown: CategoryBreakdown[];
  monthlyTrend: MonthlyTrend[];
  memberContributions: MemberContribution[];
}

export const analyticsApi = {
  async getGroupAnalytics(groupId: string): Promise<GroupAnalytics> {
    return apiRequest<GroupAnalytics>(`/groups/${groupId}/analytics`);
  },
};
