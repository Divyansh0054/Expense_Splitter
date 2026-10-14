import { prisma } from '../config/prisma.js';
import { ExpenseCategory, SplitType, Prisma } from '@prisma/client';
import { CalculatedSplit } from '../services/algorithms/splitCalculator.js';

export interface ExpenseFilterOptions {
  search?: string;
  category?: ExpenseCategory;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

export class ExpenseRepository {
  async findById(id: string) {
    return prisma.expense.findFirst({
      where: { id, deletedAt: null },
      include: {
        paidBy: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        splits: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
      },
    });
  }

  async findByGroup(groupId: string, options: ExpenseFilterOptions = {}) {
    const { search, category, startDate, endDate, page = 1, limit = 20 } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.ExpenseWhereInput = {
      groupId,
      deletedAt: null,
      ...(category ? { category } : {}),
      ...(search
        ? {
            description: {
              contains: search,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(startDate || endDate
        ? {
            expenseDate: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    };

    const [total, expenses] = await prisma.$transaction([
      prisma.expense.count({ where }),
      prisma.expense.findMany({
        where,
        include: {
          paidBy: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          splits: {
            include: {
              user: {
                select: { id: true, name: true, email: true, avatarUrl: true },
              },
            },
          },
        },
        orderBy: { expenseDate: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      expenses,
    };
  }

  /**
   * Atomic creation of expense and its calculated splits within a Prisma transaction
   */
  async createWithSplits(data: {
    groupId: string;
    paidById: string;
    amount: number;
    description: string;
    category: ExpenseCategory;
    splitType: SplitType;
    expenseDate?: Date;
    splits: CalculatedSplit[];
  }) {
    return prisma.$transaction(async (tx) => {
      const expense = await tx.expense.create({
        data: {
          groupId: data.groupId,
          paidById: data.paidById,
          amount: data.amount,
          description: data.description,
          category: data.category,
          splitType: data.splitType,
          expenseDate: data.expenseDate || new Date(),
          splits: {
            createMany: {
              data: data.splits.map((split) => ({
                userId: split.userId,
                amount: split.amount,
                percentage: split.percentage,
                shares: split.shares,
              })),
            },
          },
        },
        include: {
          paidBy: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          splits: {
            include: {
              user: {
                select: { id: true, name: true, email: true, avatarUrl: true },
              },
            },
          },
        },
      });

      return expense;
    });
  }

  /**
   * Atomic update of expense and replacement of its splits within a transaction
   */
  async updateWithSplits(
    id: string,
    data: {
      amount?: number;
      description?: string;
      category?: ExpenseCategory;
      splitType?: SplitType;
      paidById?: string;
      expenseDate?: Date;
      splits?: CalculatedSplit[];
    }
  ) {
    return prisma.$transaction(async (tx) => {
      // If splits are provided, delete old ones and recreate
      if (data.splits) {
        await tx.expenseSplit.deleteMany({
          where: { expenseId: id },
        });
      }

      const updated = await tx.expense.update({
        where: { id },
        data: {
          ...(data.amount !== undefined ? { amount: data.amount } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.category !== undefined ? { category: data.category } : {}),
          ...(data.splitType !== undefined ? { splitType: data.splitType } : {}),
          ...(data.paidById !== undefined ? { paidById: data.paidById } : {}),
          ...(data.expenseDate !== undefined ? { expenseDate: data.expenseDate } : {}),
          ...(data.splits
            ? {
                splits: {
                  createMany: {
                    data: data.splits.map((s) => ({
                      userId: s.userId,
                      amount: s.amount,
                      percentage: s.percentage,
                      shares: s.shares,
                    })),
                  },
                },
              }
            : {}),
        },
        include: {
          paidBy: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          splits: {
            include: {
              user: {
                select: { id: true, name: true, email: true, avatarUrl: true },
              },
            },
          },
        },
      });

      return updated;
    });
  }

  /**
   * Soft delete expense
   */
  async softDelete(id: string) {
    return prisma.expense.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Fetch all active expenses for a group to compute net balances
   */
  async findAllActiveForGroup(groupId: string) {
    return prisma.expense.findMany({
      where: {
        groupId,
        deletedAt: null,
      },
      include: {
        splits: true,
      },
    });
  }
}

export const expenseRepository = new ExpenseRepository();
