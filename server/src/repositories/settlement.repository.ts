import { prisma } from '../config/prisma.js';

export class SettlementRepository {
  async create(data: {
    groupId: string;
    payerId: string;
    payeeId: string;
    amount: number;
    note?: string;
    settledAt?: Date;
  }) {
    return prisma.settlement.create({
      data: {
        groupId: data.groupId,
        payerId: data.payerId,
        payeeId: data.payeeId,
        amount: data.amount,
        note: data.note,
        settledAt: data.settledAt || new Date(),
      },
      include: {
        payer: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        payee: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });
  }

  async findByGroup(groupId: string) {
    return prisma.settlement.findMany({
      where: { groupId },
      include: {
        payer: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        payee: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
      orderBy: { settledAt: 'desc' },
    });
  }

  async findAllForGroup(groupId: string) {
    return prisma.settlement.findMany({
      where: { groupId },
    });
  }
}

export const settlementRepository = new SettlementRepository();
