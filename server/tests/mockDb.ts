import { vi } from 'vitest';

export interface MockDataStore {
  users: any[];
  groups: any[];
  groupMembers: any[];
  expenses: any[];
  expenseSplits: any[];
  settlements: any[];
  activityLogs: any[];
  refreshTokens: any[];
}

export function createMockStore(): MockDataStore {
  return {
    users: [],
    groups: [],
    groupMembers: [],
    expenses: [],
    expenseSplits: [],
    settlements: [],
    activityLogs: [],
    refreshTokens: [],
  };
}

let currentStore = createMockStore();

export function getMockStore() {
  return currentStore;
}

export function resetMockStore() {
  currentStore = createMockStore();
}

export const mockPrisma = {
  user: {
    findUnique: vi.fn(async ({ where }: any) => {
      if (where.id) return currentStore.users.find((u) => u.id === where.id) || null;
      if (where.email) return currentStore.users.find((u) => u.email.toLowerCase() === where.email.toLowerCase()) || null;
      return null;
    }),
    create: vi.fn(async ({ data }: any) => {
      const newUser = {
        id: `user-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        createdAt: new Date(),
        updatedAt: new Date(),
        avatarUrl: null,
        ...data,
      };
      currentStore.users.push(newUser);
      return newUser;
    }),
    update: vi.fn(async ({ where, data }: any) => {
      const user = currentStore.users.find((u) => u.id === where.id);
      if (!user) throw new Error('User not found');
      Object.assign(user, data, { updatedAt: new Date() });
      return user;
    }),
  },
  refreshToken: {
    create: vi.fn(async ({ data }: any) => {
      const record = {
        id: `rt-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        createdAt: new Date(),
        ...data,
      };
      currentStore.refreshTokens.push(record);
      return record;
    }),
    findUnique: vi.fn(async ({ where }: any) => {
      return currentStore.refreshTokens.find((r) => r.token === where.token) || null;
    }),
    deleteMany: vi.fn(async ({ where }: any) => {
      if (where?.token) {
        currentStore.refreshTokens = currentStore.refreshTokens.filter((r) => r.token !== where.token);
      } else if (where?.userId) {
        currentStore.refreshTokens = currentStore.refreshTokens.filter((r) => r.userId !== where.userId);
      }
      return { count: 1 };
    }),
  },
  group: {
    create: vi.fn(async ({ data }: any) => {
      const groupId = `group-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      const newGroup = {
        id: groupId,
        name: data.name,
        description: data.description || null,
        currency: data.currency || 'INR',
        inviteCode: `INV-${Date.now()}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      currentStore.groups.push(newGroup);

      if (data.members?.create) {
        const memData = data.members.create;
        const newMember = {
          id: `gm-${Date.now()}`,
          groupId,
          userId: memData.userId,
          role: memData.role || 'ADMIN',
          joinedAt: new Date(),
        };
        currentStore.groupMembers.push(newMember);
      }

      const creator = currentStore.users.find((u) => u.id === data.members?.create?.userId);
      return {
        ...newGroup,
        members: [
          {
            groupId,
            userId: data.members?.create?.userId,
            role: data.members?.create?.role || 'ADMIN',
            joinedAt: new Date(),
            user: creator ? { id: creator.id, name: creator.name, email: creator.email, avatarUrl: creator.avatarUrl } : null,
          },
        ],
      };
    }),
    findUnique: vi.fn(async ({ where }: any) => {
      const group = currentStore.groups.find((g) => g.id === where.id || g.inviteCode === where.inviteCode);
      if (!group) return null;

      const members = currentStore.groupMembers
        .filter((gm) => gm.groupId === group.id)
        .map((gm) => {
          const user = currentStore.users.find((u) => u.id === gm.userId);
          return {
            ...gm,
            user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : null,
          };
        });

      return { ...group, members };
    }),
    findMany: vi.fn(async ({ where }: any) => {
      const userId = where?.members?.some?.userId;
      if (!userId) return currentStore.groups;

      const memberGroupIds = new Set(
        currentStore.groupMembers.filter((gm) => gm.userId === userId).map((gm) => gm.groupId)
      );

      return currentStore.groups
        .filter((g) => memberGroupIds.has(g.id))
        .map((group) => {
          const members = currentStore.groupMembers
            .filter((gm) => gm.groupId === group.id)
            .map((gm) => {
              const user = currentStore.users.find((u) => u.id === gm.userId);
              return {
                ...gm,
                user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : null,
              };
            });
          return {
            ...group,
            members,
            _count: {
              expenses: currentStore.expenses.filter((e) => e.groupId === group.id && !e.deletedAt).length,
            },
          };
        });
    }),
    update: vi.fn(async ({ where, data }: any) => {
      const group = currentStore.groups.find((g) => g.id === where.id);
      if (!group) throw new Error('Group not found');
      Object.assign(group, data, { updatedAt: new Date() });
      return group;
    }),
    delete: vi.fn(async ({ where }: any) => {
      currentStore.groups = currentStore.groups.filter((g) => g.id !== where.id);
      currentStore.groupMembers = currentStore.groupMembers.filter((gm) => gm.groupId !== where.id);
      return { id: where.id };
    }),
  },
  groupMember: {
    findUnique: vi.fn(async ({ where }: any) => {
      if (where.groupId_userId) {
        return (
          currentStore.groupMembers.find(
            (gm) => gm.groupId === where.groupId_userId.groupId && gm.userId === where.groupId_userId.userId
          ) || null
        );
      }
      return null;
    }),
    create: vi.fn(async ({ data }: any) => {
      const record = {
        id: `gm-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        joinedAt: new Date(),
        ...data,
      };
      currentStore.groupMembers.push(record);
      return record;
    }),
    delete: vi.fn(async ({ where }: any) => {
      if (where.groupId_userId) {
        currentStore.groupMembers = currentStore.groupMembers.filter(
          (gm) => !(gm.groupId === where.groupId_userId.groupId && gm.userId === where.groupId_userId.userId)
        );
      }
      return {};
    }),
    count: vi.fn(async ({ where }: any) => {
      return currentStore.groupMembers.filter(
        (gm) => gm.groupId === where.groupId && (!where.role || gm.role === where.role)
      ).length;
    }),
  },
  expense: {
    create: vi.fn(async ({ data }: any) => {
      const expenseId = `exp-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      const newExp = {
        id: expenseId,
        groupId: data.groupId,
        paidById: data.paidById,
        amount: data.amount,
        description: data.description,
        category: data.category,
        splitType: data.splitType,
        expenseDate: data.expenseDate || new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      currentStore.expenses.push(newExp);

      if (data.splits?.createMany?.data) {
        for (const s of data.splits.createMany.data) {
          currentStore.expenseSplits.push({
            id: `split-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            expenseId,
            userId: s.userId,
            amount: s.amount,
            percentage: s.percentage,
            shares: s.shares,
          });
        }
      }

      const paidBy = currentStore.users.find((u) => u.id === data.paidById);
      const splits = currentStore.expenseSplits
        .filter((s) => s.expenseId === expenseId)
        .map((s) => {
          const user = currentStore.users.find((u) => u.id === s.userId);
          return {
            ...s,
            user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : null,
          };
        });

      return {
        ...newExp,
        paidBy: paidBy ? { id: paidBy.id, name: paidBy.name, email: paidBy.email, avatarUrl: paidBy.avatarUrl } : null,
        splits,
      };
    }),
    findFirst: vi.fn(async ({ where }: any) => {
      const exp = currentStore.expenses.find(
        (e) => e.id === where.id && (!where.deletedAt ? !e.deletedAt : true)
      );
      if (!exp) return null;

      const paidBy = currentStore.users.find((u) => u.id === exp.paidById);
      const splits = currentStore.expenseSplits
        .filter((s) => s.expenseId === exp.id)
        .map((s) => {
          const user = currentStore.users.find((u) => u.id === s.userId);
          return {
            ...s,
            user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : null,
          };
        });

      return {
        ...exp,
        paidBy: paidBy ? { id: paidBy.id, name: paidBy.name, email: paidBy.email, avatarUrl: paidBy.avatarUrl } : null,
        splits,
      };
    }),
    findMany: vi.fn(async ({ where, skip = 0, take }: any) => {
      let filtered = currentStore.expenses.filter((e) => {
        if (e.groupId !== where.groupId) return false;
        if (where.deletedAt === null && e.deletedAt) return false;
        if (where.category && e.category !== where.category) return false;
        if (where.description?.contains) {
          if (!e.description.toLowerCase().includes(where.description.contains.toLowerCase())) {
            return false;
          }
        }
        return true;
      });

      filtered.sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime());

      if (take !== undefined) {
        filtered = filtered.slice(skip, skip + take);
      }

      return filtered.map((exp) => {
        const paidBy = currentStore.users.find((u) => u.id === exp.paidById);
        const splits = currentStore.expenseSplits
          .filter((s) => s.expenseId === exp.id)
          .map((s) => {
            const user = currentStore.users.find((u) => u.id === s.userId);
            return {
              ...s,
              user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : null,
            };
          });

        return {
          ...exp,
          paidBy: paidBy ? { id: paidBy.id, name: paidBy.name, email: paidBy.email, avatarUrl: paidBy.avatarUrl } : null,
          splits,
        };
      });
    }),
    count: vi.fn(async ({ where }: any) => {
      return currentStore.expenses.filter((e) => {
        if (e.groupId !== where.groupId) return false;
        if (where.deletedAt === null && e.deletedAt) return false;
        if (where.category && e.category !== where.category) return false;
        if (where.description?.contains) {
          if (!e.description.toLowerCase().includes(where.description.contains.toLowerCase())) {
            return false;
          }
        }
        return true;
      }).length;
    }),
    update: vi.fn(async ({ where, data }: any) => {
      const exp = currentStore.expenses.find((e) => e.id === where.id);
      if (!exp) throw new Error('Expense not found');
      Object.assign(exp, data, { updatedAt: new Date() });

      if (data.splits?.createMany?.data) {
        for (const s of data.splits.createMany.data) {
          currentStore.expenseSplits.push({
            id: `split-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            expenseId: exp.id,
            userId: s.userId,
            amount: s.amount,
            percentage: s.percentage,
            shares: s.shares,
          });
        }
      }

      const paidBy = currentStore.users.find((u) => u.id === exp.paidById);
      const splits = currentStore.expenseSplits
        .filter((s) => s.expenseId === exp.id)
        .map((s) => {
          const user = currentStore.users.find((u) => u.id === s.userId);
          return {
            ...s,
            user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : null,
          };
        });

      return {
        ...exp,
        paidBy: paidBy ? { id: paidBy.id, name: paidBy.name, email: paidBy.email, avatarUrl: paidBy.avatarUrl } : null,
        splits,
      };
    }),
  },
  expenseSplit: {
    deleteMany: vi.fn(async ({ where }: any) => {
      if (where.expenseId) {
        currentStore.expenseSplits = currentStore.expenseSplits.filter((s) => s.expenseId !== where.expenseId);
      }
      return { count: 1 };
    }),
  },
  settlement: {
    create: vi.fn(async ({ data }: any) => {
      const st = {
        id: `st-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        groupId: data.groupId,
        payerId: data.payerId,
        payeeId: data.payeeId,
        amount: data.amount,
        note: data.note || null,
        settledAt: data.settledAt || new Date(),
        createdAt: new Date(),
      };
      currentStore.settlements.push(st);

      const payer = currentStore.users.find((u) => u.id === data.payerId);
      const payee = currentStore.users.find((u) => u.id === data.payeeId);

      return {
        ...st,
        payer: payer ? { id: payer.id, name: payer.name, email: payer.email, avatarUrl: payer.avatarUrl } : null,
        payee: payee ? { id: payee.id, name: payee.name, email: payee.email, avatarUrl: payee.avatarUrl } : null,
      };
    }),
    findMany: vi.fn(async ({ where }: any) => {
      return currentStore.settlements
        .filter((s) => s.groupId === where.groupId)
        .map((st) => {
          const payer = currentStore.users.find((u) => u.id === st.payerId);
          const payee = currentStore.users.find((u) => u.id === st.payeeId);
          return {
            ...st,
            payer: payer ? { id: payer.id, name: payer.name, email: payer.email, avatarUrl: payer.avatarUrl } : null,
            payee: payee ? { id: payee.id, name: payee.name, email: payee.email, avatarUrl: payee.avatarUrl } : null,
          };
        });
    }),
  },
  activityLog: {
    create: vi.fn(async ({ data }: any) => {
      const log = {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        createdAt: new Date(),
        ...data,
      };
      currentStore.activityLogs.push(log);
      return log;
    }),
    findMany: vi.fn(async ({ where }: any) => {
      return currentStore.activityLogs
        .filter((a) => a.groupId === where.groupId)
        .map((a) => {
          const user = currentStore.users.find((u) => u.id === a.userId);
          return {
            ...a,
            user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : null,
          };
        });
    }),
  },
  $transaction: vi.fn(async (arg: any) => {
    if (typeof arg === 'function') {
      return arg(mockPrisma);
    }
    if (Array.isArray(arg)) {
      return Promise.all(arg);
    }
    return arg;
  }),
  $disconnect: vi.fn(async () => {}),
};
