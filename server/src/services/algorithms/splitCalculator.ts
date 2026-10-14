import { BadRequestError } from '../../utils/response.js';

export type SplitType = 'EQUAL' | 'EXACT' | 'PERCENTAGE' | 'SHARES';

export interface SplitMemberInput {
  userId: string;
  amount?: number;      // Used for EXACT (in paise)
  percentage?: number;  // Used for PERCENTAGE (0 - 100)
  shares?: number;      // Used for SHARES (positive integer)
}

export interface CalculatedSplit {
  userId: string;
  amount: number;       // Exact amount in paise
  percentage?: number;
  shares?: number;
}

/**
 * Calculates exact integer paise splits for an expense.
 * Invariant: sum of calculated amounts must ALWAYS equal totalAmount exactly.
 */
export function calculateSplits(
  totalAmount: number,
  splitType: SplitType,
  members: SplitMemberInput[]
): CalculatedSplit[] {
  if (!Number.isInteger(totalAmount) || totalAmount <= 0) {
    throw new BadRequestError('Total amount must be a positive integer in paise.');
  }

  if (!members || members.length === 0) {
    throw new BadRequestError('At least one member must be included in split.');
  }

  // Ensure unique userIds
  const userIds = new Set(members.map((m) => m.userId));
  if (userIds.size !== members.length) {
    throw new BadRequestError('Duplicate members in expense split are not allowed.');
  }

  const n = members.length;

  switch (splitType) {
    case 'EQUAL': {
      const baseShare = Math.floor(totalAmount / n);
      const remainder = totalAmount % n;

      return members.map((member, index) => ({
        userId: member.userId,
        // Deterministically distribute 1 extra paisa to the first remainder members
        amount: index < remainder ? baseShare + 1 : baseShare,
      }));
    }

    case 'EXACT': {
      let sum = 0;
      for (const m of members) {
        if (m.amount === undefined || !Number.isInteger(m.amount) || m.amount < 0) {
          throw new BadRequestError(`Invalid exact amount for user ${m.userId}. Must be a non-negative integer in paise.`);
        }
        sum += m.amount;
      }

      if (sum !== totalAmount) {
        throw new BadRequestError(
          `Sum of exact splits (₹${(sum / 100).toFixed(2)}) does not match total amount (₹${(totalAmount / 100).toFixed(2)}).`
        );
      }

      return members.map((m) => ({
        userId: m.userId,
        amount: m.amount!,
      }));
    }

    case 'PERCENTAGE': {
      let totalPercentage = 0;
      for (const m of members) {
        if (m.percentage === undefined || m.percentage < 0 || m.percentage > 100) {
          throw new BadRequestError(`Invalid percentage for user ${m.userId}. Must be between 0 and 100.`);
        }
        totalPercentage += m.percentage;
      }

      // Check sum of percentages is 100 (allowing 0.01 floating variance)
      if (Math.abs(totalPercentage - 100) > 0.01) {
        throw new BadRequestError(`Percentages must sum up to 100%. Got ${totalPercentage}%.`);
      }

      // Calculate initial integer shares
      let sumCalculated = 0;
      const initialSplits = members.map((m) => {
        const amt = Math.floor((totalAmount * (m.percentage || 0)) / 100);
        sumCalculated += amt;
        return {
          userId: m.userId,
          amount: amt,
          percentage: m.percentage,
        };
      });

      // Distribute any remainder (in paise) to the first N members deterministically
      let remainder = totalAmount - sumCalculated;
      let idx = 0;
      while (remainder > 0 && idx < initialSplits.length) {
        initialSplits[idx].amount += 1;
        remainder -= 1;
        idx += 1;
      }

      return initialSplits;
    }

    case 'SHARES': {
      let totalShares = 0;
      for (const m of members) {
        if (m.shares === undefined || !Number.isInteger(m.shares) || m.shares < 0) {
          throw new BadRequestError(`Invalid shares for user ${m.userId}. Must be a non-negative integer.`);
        }
        totalShares += m.shares;
      }

      if (totalShares <= 0) {
        throw new BadRequestError('Total shares must be greater than zero.');
      }

      let sumCalculated = 0;
      const initialSplits = members.map((m) => {
        const amt = Math.floor((totalAmount * (m.shares || 0)) / totalShares);
        sumCalculated += amt;
        return {
          userId: m.userId,
          amount: amt,
          shares: m.shares,
        };
      });

      // Distribute remainder paise to first members with shares > 0
      let remainder = totalAmount - sumCalculated;
      let idx = 0;
      while (remainder > 0 && idx < initialSplits.length) {
        if ((initialSplits[idx].shares || 0) > 0) {
          initialSplits[idx].amount += 1;
          remainder -= 1;
        }
        idx += 1;
      }

      return initialSplits;
    }

    default:
      throw new BadRequestError(`Unsupported split type: ${splitType}`);
  }
}
