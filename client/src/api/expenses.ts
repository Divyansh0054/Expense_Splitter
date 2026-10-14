import { apiRequest } from './client.js';
import { User } from './auth.js';

export type SplitType = 'EQUAL' | 'EXACT' | 'PERCENTAGE' | 'SHARES';
export type ExpenseCategory = 'FOOD' | 'TRANSPORT' | 'UTILITIES' | 'ENTERTAINMENT' | 'SHOPPING' | 'OTHER';

export interface ExpenseSplit {
  id: string;
  expenseId: string;
  userId: string;
  amount: number;
  percentage?: number | null;
  shares?: number | null;
  user: User;
}

export interface Expense {
  id: string;
  groupId: string;
  paidById: string;
  amount: number; // in paise
  description: string;
  category: ExpenseCategory;
  splitType: SplitType;
  expenseDate: string;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  paidBy: User;
  splits: ExpenseSplit[];
}

export interface ExpenseFilterParams {
  search?: string;
  category?: ExpenseCategory;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedExpenses {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  expenses: Expense[];
}

export interface CreateExpensePayload {
  description: string;
  amount: number; // in paise
  category: ExpenseCategory;
  splitType: SplitType;
  paidById: string;
  expenseDate?: string;
  splits: {
    userId: string;
    amount?: number;
    percentage?: number;
    shares?: number;
  }[];
}

export const expensesApi = {
  async getExpenses(groupId: string, params: ExpenseFilterParams = {}): Promise<PaginatedExpenses> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    if (params.page) query.set('page', params.page.toString());
    if (params.limit) query.set('limit', params.limit.toString());

    const qs = query.toString();
    return apiRequest<PaginatedExpenses>(`/groups/${groupId}/expenses${qs ? `?${qs}` : ''}`);
  },

  async getExpenseById(groupId: string, expenseId: string): Promise<Expense> {
    return apiRequest<Expense>(`/groups/${groupId}/expenses/${expenseId}`);
  },

  async createExpense(groupId: string, data: CreateExpensePayload): Promise<Expense> {
    return apiRequest<Expense>(`/groups/${groupId}/expenses`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateExpense(
    groupId: string,
    expenseId: string,
    data: Partial<CreateExpensePayload>
  ): Promise<Expense> {
    return apiRequest<Expense>(`/groups/${groupId}/expenses/${expenseId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteExpense(groupId: string, expenseId: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/groups/${groupId}/expenses/${expenseId}`, {
      method: 'DELETE',
    });
  },
};
