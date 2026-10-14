import { settlementRepository } from '../repositories/settlement.repository.js';
import { groupRepository } from '../repositories/group.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { BadRequestError, NotFoundError } from '../utils/response.js';
import { CreateSettlementInput } from '../validation/settlement.schema.js';

export class SettlementService {
  async recordSettlement(groupId: string, recorderUserId: string, input: CreateSettlementInput) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found');
    }

    const memberIds = new Set(group.members.map((m) => m.userId));
    if (!memberIds.has(input.payerId)) {
      throw new BadRequestError('Payer is not a member of this group');
    }
    if (!memberIds.has(input.payeeId)) {
      throw new BadRequestError('Payee is not a member of this group');
    }

    const settlement = await settlementRepository.create({
      groupId,
      payerId: input.payerId,
      payeeId: input.payeeId,
      amount: input.amount,
      note: input.note,
      settledAt: input.settledAt ? new Date(input.settledAt) : new Date(),
    });

    await activityRepository.log({
      groupId,
      userId: recorderUserId,
      action: 'SETTLEMENT_RECORDED',
      metadata: {
        settlementId: settlement.id,
        payerName: settlement.payer.name,
        payeeName: settlement.payee.name,
        amount: settlement.amount,
        note: settlement.note,
      },
    });

    return settlement;
  }

  async getGroupSettlements(groupId: string) {
    return settlementRepository.findByGroup(groupId);
  }
}

export const settlementService = new SettlementService();
