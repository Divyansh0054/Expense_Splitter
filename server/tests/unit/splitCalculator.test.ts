import { describe, it, expect } from 'vitest';
import { calculateSplits } from '../../src/services/algorithms/splitCalculator.js';
import { BadRequestError } from '../../src/utils/response.js';

describe('SplitCalculator Unit Tests', () => {
  describe('EQUAL Split', () => {
    it('should split cleanly when totalAmount is divisible by number of members', () => {
      const splits = calculateSplits(30000, 'EQUAL', [
        { userId: 'user-1' },
        { userId: 'user-2' },
        { userId: 'user-3' },
      ]);

      expect(splits).toHaveLength(3);
      expect(splits[0].amount).toBe(10000);
      expect(splits[1].amount).toBe(10000);
      expect(splits[2].amount).toBe(10000);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(30000);
    });

    it('should deterministically distribute 1 extra paisa remainder to first N members', () => {
      // 100 paise divided among 3 members: 100 = 33 * 3 + 1
      const splits = calculateSplits(100, 'EQUAL', [
        { userId: 'user-1' },
        { userId: 'user-2' },
        { userId: 'user-3' },
      ]);

      expect(splits[0].amount).toBe(34);
      expect(splits[1].amount).toBe(33);
      expect(splits[2].amount).toBe(33);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(100);
    });

    it('should handle large remainder distribution correctly (e.g. 10000 paise / 7 members)', () => {
      // 10000 / 7 = 1428 remainder 4. First 4 get 1429, last 3 get 1428.
      const members = Array.from({ length: 7 }, (_, i) => ({ userId: `user-${i + 1}` }));
      const splits = calculateSplits(10000, 'EQUAL', members);

      expect(splits[0].amount).toBe(1429);
      expect(splits[1].amount).toBe(1429);
      expect(splits[2].amount).toBe(1429);
      expect(splits[3].amount).toBe(1429);
      expect(splits[4].amount).toBe(1428);
      expect(splits[5].amount).toBe(1428);
      expect(splits[6].amount).toBe(1428);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(10000);
    });

    it('should handle single member split allocating 100% to that member', () => {
      const splits = calculateSplits(5432, 'EQUAL', [{ userId: 'solo-user' }]);
      expect(splits).toHaveLength(1);
      expect(splits[0].amount).toBe(5432);
    });

    it('should throw BadRequestError on negative or zero total amount', () => {
      expect(() => calculateSplits(0, 'EQUAL', [{ userId: 'user-1' }])).toThrow(BadRequestError);
      expect(() => calculateSplits(-500, 'EQUAL', [{ userId: 'user-1' }])).toThrow(BadRequestError);
    });

    it('should throw BadRequestError on non-integer float total amount', () => {
      expect(() => calculateSplits(100.5, 'EQUAL', [{ userId: 'user-1' }])).toThrow(BadRequestError);
    });

    it('should throw BadRequestError on empty members array', () => {
      expect(() => calculateSplits(1000, 'EQUAL', [])).toThrow(BadRequestError);
    });

    it('should throw BadRequestError when duplicate member IDs are provided', () => {
      expect(() =>
        calculateSplits(1000, 'EQUAL', [{ userId: 'user-1' }, { userId: 'user-1' }])
      ).toThrow(BadRequestError);
    });
  });

  describe('EXACT Split', () => {
    it('should validate exact split when amounts sum exactly to totalAmount', () => {
      const splits = calculateSplits(10000, 'EXACT', [
        { userId: 'user-1', amount: 5000 },
        { userId: 'user-2', amount: 3000 },
        { userId: 'user-3', amount: 2000 },
      ]);

      expect(splits).toHaveLength(3);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(10000);
    });

    it('should throw BadRequestError when exact amounts sum to less than totalAmount', () => {
      expect(() =>
        calculateSplits(10000, 'EXACT', [
          { userId: 'user-1', amount: 4000 },
          { userId: 'user-2', amount: 3000 },
        ])
      ).toThrow(BadRequestError);
    });

    it('should throw BadRequestError when exact amounts sum to more than totalAmount', () => {
      expect(() =>
        calculateSplits(10000, 'EXACT', [
          { userId: 'user-1', amount: 6000 },
          { userId: 'user-2', amount: 5000 },
        ])
      ).toThrow(BadRequestError);
    });

    it('should throw BadRequestError when any exact amount is negative or float', () => {
      expect(() =>
        calculateSplits(10000, 'EXACT', [
          { userId: 'user-1', amount: -100 },
          { userId: 'user-2', amount: 10100 },
        ])
      ).toThrow(BadRequestError);

      expect(() =>
        calculateSplits(10000, 'EXACT', [
          { userId: 'user-1', amount: 5000.5 },
          { userId: 'user-2', amount: 4999.5 },
        ])
      ).toThrow(BadRequestError);
    });

    it('should allow a 0 paisa exact share if other shares sum up correctly', () => {
      const splits = calculateSplits(5000, 'EXACT', [
        { userId: 'user-1', amount: 5000 },
        { userId: 'user-2', amount: 0 },
      ]);
      expect(splits[0].amount).toBe(5000);
      expect(splits[1].amount).toBe(0);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(5000);
    });
  });

  describe('PERCENTAGE Split', () => {
    it('should split cleanly with clean percentages summing to 100', () => {
      const splits = calculateSplits(10000, 'PERCENTAGE', [
        { userId: 'user-1', percentage: 50 },
        { userId: 'user-2', percentage: 30 },
        { userId: 'user-3', percentage: 20 },
      ]);

      expect(splits[0].amount).toBe(5000);
      expect(splits[1].amount).toBe(3000);
      expect(splits[2].amount).toBe(2000);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(10000);
    });

    it('should deterministically distribute remainder when percentages have fractional paise rounding', () => {
      // 100 paise split 33.33%, 33.33%, 33.34%
      const splits = calculateSplits(100, 'PERCENTAGE', [
        { userId: 'user-1', percentage: 33.33 },
        { userId: 'user-2', percentage: 33.33 },
        { userId: 'user-3', percentage: 33.34 },
      ]);

      // Floor amounts: 33, 33, 33 = 99 -> 1 remainder given to user-1 -> 34, 33, 33
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(100);
    });

    it('should throw BadRequestError when percentages do not sum to 100', () => {
      expect(() =>
        calculateSplits(10000, 'PERCENTAGE', [
          { userId: 'user-1', percentage: 50 },
          { userId: 'user-2', percentage: 40 },
        ])
      ).toThrow(BadRequestError);
    });

    it('should throw BadRequestError on negative percentage or percentage > 100', () => {
      expect(() =>
        calculateSplits(10000, 'PERCENTAGE', [
          { userId: 'user-1', percentage: -10 },
          { userId: 'user-2', percentage: 110 },
        ])
      ).toThrow(BadRequestError);
    });
  });

  describe('SHARES Split', () => {
    it('should split according to proportions of shares cleanly', () => {
      const splits = calculateSplits(6000, 'SHARES', [
        { userId: 'user-1', shares: 3 },
        { userId: 'user-2', shares: 2 },
        { userId: 'user-3', shares: 1 },
      ]);

      expect(splits[0].amount).toBe(3000);
      expect(splits[1].amount).toBe(2000);
      expect(splits[2].amount).toBe(1000);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(6000);
    });

    it('should distribute remainder paise to members with shares > 0', () => {
      // 10000 paise with shares 1:1:1 -> 3334, 3333, 3333
      const splits = calculateSplits(10000, 'SHARES', [
        { userId: 'user-1', shares: 1 },
        { userId: 'user-2', shares: 1 },
        { userId: 'user-3', shares: 1 },
      ]);

      expect(splits[0].amount).toBe(3334);
      expect(splits[1].amount).toBe(3333);
      expect(splits[2].amount).toBe(3333);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(10000);
    });

    it('should allow 0 shares for a participant (they pay 0 paise)', () => {
      const splits = calculateSplits(5000, 'SHARES', [
        { userId: 'user-1', shares: 2 },
        { userId: 'user-2', shares: 0 },
      ]);

      expect(splits[0].amount).toBe(5000);
      expect(splits[1].amount).toBe(0);
      expect(splits.reduce((sum, s) => sum + s.amount, 0)).toBe(5000);
    });

    it('should throw BadRequestError if total shares sum to 0 or are negative', () => {
      expect(() =>
        calculateSplits(5000, 'SHARES', [
          { userId: 'user-1', shares: 0 },
          { userId: 'user-2', shares: 0 },
        ])
      ).toThrow(BadRequestError);

      expect(() =>
        calculateSplits(5000, 'SHARES', [{ userId: 'user-1', shares: -1 }])
      ).toThrow(BadRequestError);
    });
  });
});
