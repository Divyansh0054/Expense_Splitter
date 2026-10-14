import { prisma } from '../config/prisma.js';
import { Prisma } from '@prisma/client';

export class ActivityRepository {
  async log(data: {
    groupId: string;
    userId: string;
    action: string;
    metadata?: Record<string, any>;
  }) {
    return prisma.activityLog.create({
      data: {
        groupId: data.groupId,
        userId: data.userId,
        action: data.action,
        metadata: (data.metadata || {}) as Prisma.InputJsonValue,
      },
    });
  }

  async findByGroup(groupId: string, limit = 50) {
    return prisma.activityLog.findMany({
      where: { groupId },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}

export const activityRepository = new ActivityRepository();
