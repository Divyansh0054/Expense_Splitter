import { expenseRepository, ExpenseFilterOptions } from '../repositories/expense.repository.js';
import { groupRepository } from '../repositories/group.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { calculateSplits } from './algorithms/splitCalculator.js';
import { BadRequestError, NotFoundError } from '../utils/response.js';
import { CreateExpenseInput, UpdateExpenseInput } from '../validation/expense.schema.js';

export class ExpenseService {
  async createExpense(groupId: string, creatorUserId: string, input: CreateExpenseInput) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found');
    }

    const memberIds = new Set(group.members.map((m) => m.userId));

    // Verify payer is member of group
    if (!memberIds.has(input.paidById)) {
      throw new BadRequestError('Payer must be a member of the group');
    }

    // Verify all split participants are members of group
    for (const split of input.splits) {
      if (!memberIds.has(split.userId)) {
        throw new BadRequestError(`Participant ${split.userId} is not a member of this group`);
      }
    }

    // Calculate splits deterministically in paise
    const calculatedSplits = calculateSplits(input.amount, input.splitType, input.splits);

    const expense = await expenseRepository.createWithSplits({
      groupId,
      paidById: input.paidById,
      amount: input.amount,
      description: input.description,
      category: input.category,
      splitType: input.splitType,
      expenseDate: input.expenseDate ? new Date(input.expenseDate) : new Date(),
      splits: calculatedSplits,
    });

    await activityRepository.log({
      groupId,
      userId: creatorUserId,
      action: 'EXPENSE_ADDED',
      metadata: {
        expenseId: expense.id,
        description: expense.description,
        amount: expense.amount,
        paidByName: expense.paidBy.name,
      },
    });

    return expense;
  }

  async updateExpense(
    groupId: string,
    expenseId: string,
    editorUserId: string,
    input: UpdateExpenseInput
  ) {
    const existing = await expenseRepository.findById(expenseId);
    if (!existing || existing.groupId !== groupId) {
      throw new NotFoundError('Expense not found in this group');
    }

    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found');
    }
    const memberIds = new Set(group.members.map((m) => m.userId));

    if (input.paidById && !memberIds.has(input.paidById)) {
      throw new BadRequestError('Payer must be a member of the group');
    }

    let calculatedSplits;
    const newAmount = input.amount !== undefined ? input.amount : existing.amount;
    const newSplitType = input.splitType !== undefined ? input.splitType : existing.splitType;

    if (input.splits || input.amount !== undefined || input.splitType !== undefined) {
      const splitsInput = input.splits || existing.splits.map((s) => ({
        userId: s.userId,
        amount: s.amount,
        percentage: s.percentage ?? undefined,
        shares: s.shares ?? undefined,
      }));

      for (const split of splitsInput) {
        if (!memberIds.has(split.userId)) {
          throw new BadRequestError(`Participant ${split.userId} is not a member of this group`);
        }
      }

      calculatedSplits = calculateSplits(newAmount, newSplitType, splitsInput);
    }

    const updated = await expenseRepository.updateWithSplits(expenseId, {
      amount: input.amount,
      description: input.description,
      category: input.category,
      splitType: input.splitType,
      paidById: input.paidById,
      expenseDate: input.expenseDate ? new Date(input.expenseDate) : undefined,
      splits: calculatedSplits,
    });

    await activityRepository.log({
      groupId,
      userId: editorUserId,
      action: 'EXPENSE_UPDATED',
      metadata: {
        expenseId: updated.id,
        description: updated.description,
        amount: updated.amount,
      },
    });

    return updated;
  }

  async deleteExpense(groupId: string, expenseId: string, deleterUserId: string) {
    const existing = await expenseRepository.findById(expenseId);
    if (!existing || existing.groupId !== groupId) {
      throw new NotFoundError('Expense not found in this group');
    }

    await expenseRepository.softDelete(expenseId);

    await activityRepository.log({
      groupId,
      userId: deleterUserId,
      action: 'EXPENSE_DELETED',
      metadata: {
        expenseId: existing.id,
        description: existing.description,
        amount: existing.amount,
      },
    });

    return { message: 'Expense deleted successfully' };
  }

  async getExpenseById(groupId: string, expenseId: string) {
    const expense = await expenseRepository.findById(expenseId);
    if (!expense || expense.groupId !== groupId) {
      throw new NotFoundError('Expense not found in this group');
    }
    return expense;
  }

  async getGroupExpenses(groupId: string, filterOptions: ExpenseFilterOptions) {
    return expenseRepository.findByGroup(groupId, filterOptions);
  }
}

export const expenseService = new ExpenseService();
