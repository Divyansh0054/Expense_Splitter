import { apiRequest } from './client.js';
import { User } from './auth.js';

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: 'ADMIN' | 'MEMBER';
  joinedAt: string;
  user: User;
}

export interface Group {
  id: string;
  name: string;
  description?: string | null;
  currency: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
  members: GroupMember[];
  userNetBalance?: number;
  _count?: {
    expenses: number;
  };
}

export interface MemberBalance {
  userId: string;
  user: User;
  netBalance: number;
  totalPaid: number;
  totalShare: number;
}

export interface SimplifiedDebt {
  from: string;
  to: string;
  amount: number;
  fromUser: User;
  toUser: User;
}

export interface ActivityLog {
  id: string;
  groupId: string;
  userId: string;
  action: string;
  metadata: any;
  createdAt: string;
  user: User;
}

export const groupsApi = {
  async getMyGroups(): Promise<Group[]> {
    return apiRequest<Group[]>('/groups');
  },

  async getGroupById(groupId: string): Promise<Group> {
    return apiRequest<Group>(`/groups/${groupId}`);
  },

  async createGroup(data: { name: string; description?: string; currency?: string }): Promise<Group> {
    return apiRequest<Group>('/groups', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateGroup(
    groupId: string,
    data: { name?: string; description?: string; currency?: string }
  ): Promise<Group> {
    return apiRequest<Group>(`/groups/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteGroup(groupId: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/groups/${groupId}`, {
      method: 'DELETE',
    });
  },

  async addMember(
    groupId: string,
    data: { email: string; role?: 'ADMIN' | 'MEMBER' }
  ): Promise<{ membership: GroupMember; user: User }> {
    return apiRequest<{ membership: GroupMember; user: User }>(`/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async joinByInvite(inviteCode: string): Promise<{ group: Group; alreadyMember: boolean }> {
    return apiRequest<{ group: Group; alreadyMember: boolean }>('/groups/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    });
  },

  async removeMember(groupId: string, userId: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/groups/${groupId}/members/${userId}`, {
      method: 'DELETE',
    });
  },

  async leaveGroup(groupId: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/groups/${groupId}/leave`, {
      method: 'POST',
    });
  },

  async getBalances(groupId: string): Promise<MemberBalance[]> {
    return apiRequest<MemberBalance[]>(`/groups/${groupId}/balances`);
  },

  async getSimplifiedDebts(groupId: string): Promise<SimplifiedDebt[]> {
    return apiRequest<SimplifiedDebt[]>(`/groups/${groupId}/simplified-debts`);
  },

  async getActivity(groupId: string): Promise<ActivityLog[]> {
    return apiRequest<ActivityLog[]>(`/groups/${groupId}/activity`);
  },
};
