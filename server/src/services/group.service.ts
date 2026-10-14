import { groupRepository } from '../repositories/group.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { expenseRepository } from '../repositories/expense.repository.js';
import { settlementRepository } from '../repositories/settlement.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { simplifyDebts } from './algorithms/debtSimplifier.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/response.js';
import { CreateGroupInput, UpdateGroupInput } from '../validation/group.schema.js';
import { Role } from '@prisma/client';

export class GroupService {
  async createGroup(userId: string, input: CreateGroupInput) {
    const group = await groupRepository.create({
      name: input.name,
      description: input.description,
      currency: input.currency || 'INR',
      creatorUserId: userId,
    });

    await activityRepository.log({
      groupId: group.id,
      userId,
      action: 'GROUP_CREATED',
      metadata: { groupName: group.name },
    });

    return group;
  }

  async getUserGroups(userId: string) {
    const groups = await groupRepository.findUserGroups(userId);

    // Compute user's net balance in each group
    const groupsWithBalances = await Promise.all(
      groups.map(async (group) => {
        const balances = await this.getGroupBalances(group.id);
        const userBalance = balances.find((b) => b.userId === userId)?.netBalance || 0;
        return {
          ...group,
          userNetBalance: userBalance,
        };
      })
    );

    return groupsWithBalances;
  }

  async getGroupById(groupId: string) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found');
    }
    return group;
  }

  async updateGroup(groupId: string, input: UpdateGroupInput) {
    return groupRepository.update(groupId, input);
  }

  async deleteGroup(groupId: string, userId: string) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found');
    }

    // Verify user is admin
    const membership = await groupRepository.findMembership(groupId, userId);
    if (!membership || membership.role !== Role.ADMIN) {
      throw new ForbiddenError('Only group administrators can delete the group');
    }

    // Check if there are outstanding balances
    const balances = await this.getGroupBalances(groupId);
    const hasUnsettled = balances.some((b) => b.netBalance !== 0);
    if (hasUnsettled) {
      throw new BadRequestError('Cannot delete group with unsettled balances. Settle up first.');
    }

    await groupRepository.delete(groupId);
    return { message: 'Group deleted successfully' };
  }

  async addMemberByEmail(groupId: string, requesterUserId: string, email: string, role: Role = Role.MEMBER) {
    const targetUser = await userRepository.findByEmail(email);
    if (!targetUser) {
      throw new NotFoundError(`User with email '${email}' was not found. They must register first.`);
    }

    const existingMembership = await groupRepository.findMembership(groupId, targetUser.id);
    if (existingMembership) {
      throw new ConflictError('User is already a member of this group');
    }

    const membership = await groupRepository.addMember(groupId, targetUser.id, role);

    await activityRepository.log({
      groupId,
      userId: requesterUserId,
      action: 'MEMBER_JOINED',
      metadata: {
        newMemberId: targetUser.id,
        newMemberName: targetUser.name,
      },
    });

    return {
      membership,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        avatarUrl: targetUser.avatarUrl,
      },
    };
  }

  async joinGroupByInvite(inviteCode: string, userId: string) {
    const group = await groupRepository.findByInviteCode(inviteCode);
    if (!group) {
      throw new NotFoundError('Invalid invite code');
    }

    const existingMembership = await groupRepository.findMembership(group.id, userId);
    if (existingMembership) {
      return { group, alreadyMember: true };
    }

    await groupRepository.addMember(group.id, userId, Role.MEMBER);

    const user = await userRepository.findById(userId);
    await activityRepository.log({
      groupId: group.id,
      userId,
      action: 'MEMBER_JOINED',
      metadata: {
        newMemberId: userId,
        newMemberName: user?.name,
      },
    });

    return { group, alreadyMember: false };
  }

  async removeMember(groupId: string, requesterUserId: string, targetUserId: string) {
    const membership = await groupRepository.findMembership(groupId, requesterUserId);
    if (!membership || membership.role !== Role.ADMIN) {
      throw new ForbiddenError('Only group administrators can remove members');
    }

    if (targetUserId === requesterUserId) {
      throw new BadRequestError('Administrators cannot remove themselves. Use leave group instead.');
    }

    // Check target's net balance
    const balances = await this.getGroupBalances(groupId);
    const targetBalance = balances.find((b) => b.userId === targetUserId)?.netBalance || 0;
    if (targetBalance !== 0) {
      throw new BadRequestError('Cannot remove a member with an unsettled balance');
    }

    await groupRepository.removeMember(groupId, targetUserId);

    const targetUser = await userRepository.findById(targetUserId);
    await activityRepository.log({
      groupId,
      userId: requesterUserId,
      action: 'MEMBER_REMOVED',
      metadata: {
        removedUserId: targetUserId,
        removedUserName: targetUser?.name,
      },
    });

    return { message: 'Member removed successfully' };
  }

  async leaveGroup(groupId: string, userId: string) {
    const membership = await groupRepository.findMembership(groupId, userId);
    if (!membership) {
      throw new NotFoundError('You are not a member of this group');
    }

    // If admin, ensure there is at least one other admin
    if (membership.role === Role.ADMIN) {
      const adminCount = await groupRepository.countAdmins(groupId);
      if (adminCount <= 1) {
        throw new BadRequestError(
          'You are the only administrator. Assign another administrator before leaving or delete the group.'
        );
      }
    }

    // Check user's balance
    const balances = await this.getGroupBalances(groupId);
    const userBalance = balances.find((b) => b.userId === userId)?.netBalance || 0;
    if (userBalance !== 0) {
      throw new BadRequestError('You cannot leave a group with an unsettled balance. Settle up first.');
    }

    await groupRepository.removeMember(groupId, userId);

    const user = await userRepository.findById(userId);
    await activityRepository.log({
      groupId,
      userId,
      action: 'MEMBER_LEFT',
      metadata: { userName: user?.name },
    });

    return { message: 'Successfully left the group' };
  }

  /**
   * Computes per-member net balance (in paise) for a group and simplified settlement transactions
   */
  async getGroupBalances(groupId: string) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found');
    }

    // Initialize balance map for all group members
    const balanceMap = new Map<string, { user: any; netBalance: number; totalPaid: number; totalShare: number }>();
    for (const member of group.members) {
      balanceMap.set(member.userId, {
        user: member.user,
        netBalance: 0,
        totalPaid: 0,
        totalShare: 0,
      });
    }

    // Aggregate from active expenses
    const expenses = await expenseRepository.findAllActiveForGroup(groupId);
    for (const exp of expenses) {
      // Payer contributed +exp.amount
      if (balanceMap.has(exp.paidById)) {
        const payerRec = balanceMap.get(exp.paidById)!;
        payerRec.netBalance += exp.amount;
        payerRec.totalPaid += exp.amount;
      }

      // Each split member owes -split.amount
      for (const split of exp.splits) {
        if (balanceMap.has(split.userId)) {
          const splitRec = balanceMap.get(split.userId)!;
          splitRec.netBalance -= split.amount;
          splitRec.totalShare += split.amount;
        }
      }
    }

    // Aggregate from settlements
    const settlements = await settlementRepository.findAllForGroup(groupId);
    for (const st of settlements) {
      // Payer paid money -> balance increases (they are owed or cleared debt)
      if (balanceMap.has(st.payerId)) {
        balanceMap.get(st.payerId)!.netBalance += st.amount;
      }
      // Payee received money -> balance decreases (debt to them was settled)
      if (balanceMap.has(st.payeeId)) {
        balanceMap.get(st.payeeId)!.netBalance -= st.amount;
      }
    }

    const balancesList = Array.from(balanceMap.entries()).map(([userId, data]) => ({
      userId,
      user: data.user,
      netBalance: data.netBalance,
      totalPaid: data.totalPaid,
      totalShare: data.totalShare,
    }));

    return balancesList;
  }

  async getSimplifiedDebts(groupId: string) {
    const balances = await this.getGroupBalances(groupId);
    const simplified = simplifyDebts(
      balances.map((b) => ({ userId: b.userId, netBalance: b.netBalance }))
    );

    // Hydrate with user details
    const memberMap = new Map(balances.map((b) => [b.userId, b.user]));
    return simplified.map((txn) => ({
      ...txn,
      fromUser: memberMap.get(txn.from) || { id: txn.from, name: 'Unknown' },
      toUser: memberMap.get(txn.to) || { id: txn.to, name: 'Unknown' },
    }));
  }
}

export const groupService = new GroupService();
