import { apiRequest } from './client.js';
import { User } from './auth.js';

export interface Settlement {
  id: string;
  groupId: string;
  payerId: string;
  payeeId: string;
  amount: number; // in paise
  note?: string | null;
  settledAt: string;
  createdAt: string;
  payer: User;
  payee: User;
}

export interface RecordSettlementPayload {
  payerId: string;
  payeeId: string;
  amount: number; // in paise
  note?: string;
  settledAt?: string;
}

export const settlementsApi = {
  async getSettlements(groupId: string): Promise<Settlement[]> {
    return apiRequest<Settlement[]>(`/groups/${groupId}/settlements`);
  },

  async recordSettlement(groupId: string, data: RecordSettlementPayload): Promise<Settlement> {
    return apiRequest<Settlement>(`/groups/${groupId}/settlements`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
