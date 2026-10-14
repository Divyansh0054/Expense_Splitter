import { prisma } from '../config/prisma.js';
import { Group, GroupMember, Role } from '@prisma/client';

export class GroupRepository {
  async findById(id: string) {
    return prisma.group.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
      },
    });
  }

  async findByInviteCode(inviteCode: string) {
    return prisma.group.findUnique({
      where: { inviteCode },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  }

  async findUserGroups(userId: string) {
    return prisma.group.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
        _count: {
          select: {
            expenses: {
              where: { deletedAt: null },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async create(data: {
    name: string;
    description?: string;
    currency?: string;
    creatorUserId: string;
  }) {
    return prisma.group.create({
      data: {
        name: data.name,
        description: data.description,
        currency: data.currency || 'INR',
        members: {
          create: {
            userId: data.creatorUserId,
            role: Role.ADMIN,
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  }

  async update(id: string, data: Partial<Pick<Group, 'name' | 'description' | 'currency'>>) {
    return prisma.group.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return prisma.group.delete({
      where: { id },
    });
  }

  async addMember(groupId: string, userId: string, role: Role = Role.MEMBER): Promise<GroupMember> {
    return prisma.groupMember.create({
      data: {
        groupId,
        userId,
        role,
      },
    });
  }

  async removeMember(groupId: string, userId: string): Promise<void> {
    await prisma.groupMember.delete({
      where: {
        groupId_userId: {
          groupId,
          userId,
        },
      },
    });
  }

  async findMembership(groupId: string, userId: string): Promise<GroupMember | null> {
    return prisma.groupMember.findUnique({
      where: {
        groupId_userId: {
          groupId,
          userId,
        },
      },
    });
  }

  async countAdmins(groupId: string): Promise<number> {
    return prisma.groupMember.count({
      where: {
        groupId,
        role: Role.ADMIN,
      },
    });
  }
}

export const groupRepository = new GroupRepository();
