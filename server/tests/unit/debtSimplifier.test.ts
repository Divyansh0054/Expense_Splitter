import { describe, it, expect } from 'vitest';
import { simplifyDebts, MemberBalance } from '../../src/services/algorithms/debtSimplifier.js';

describe('DebtSimplifier Unit Tests', () => {
  it('should return empty transactions for empty balance list', () => {
    expect(simplifyDebts([])).toEqual([]);
    expect(simplifyDebts({})).toEqual([]);
  });

  it('should return empty transactions when all member balances are already zero', () => {
    const balances: MemberBalance[] = [
      { userId: 'alice', netBalance: 0 },
      { userId: 'bob', netBalance: 0 },
      { userId: 'charlie', netBalance: 0 },
    ];
    expect(simplifyDebts(balances)).toEqual([]);
  });

  it('should resolve direct 2-person debt with exactly 1 transaction', () => {
    const balances = {
      alice: -5000, // owes ₹50.00
      bob: 5000,   // is owed ₹50.00
    };

    const transactions = simplifyDebts(balances);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]).toEqual({
      from: 'alice',
      to: 'bob',
      amount: 5000,
    });
  });

  it('should simplify a 3-person transitive chain from 2 transactions to 1', () => {
    // Alice owes Bob ₹10, Bob owes Charlie ₹10
    // Net: Alice: -1000, Bob: 0, Charlie: +1000
    const balances = {
      alice: -1000,
      bob: 0,
      charlie: 1000,
    };

    const transactions = simplifyDebts(balances);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]).toEqual({
      from: 'alice',
      to: 'charlie',
      amount: 1000,
    });
  });

  it('should eliminate 3-person circular debts entirely (0 transactions)', () => {
    // Alice owes Bob, Bob owes Charlie, Charlie owes Alice equally
    // Everyone's net balance is 0
    const balances = {
      alice: 0,
      bob: 0,
      charlie: 0,
    };

    const transactions = simplifyDebts(balances);
    expect(transactions).toHaveLength(0);
  });

  it('should simplify complex 4-person debt into at most N - 1 = 3 transactions', () => {
    const balances = {
      alice: -3000,
      bob: -2000,
      charlie: 4000,
      david: 1000,
    };

    const transactions = simplifyDebts(balances);
    expect(transactions.length).toBeLessThanOrEqual(3);

    // Verify all transactions have positive integer amounts
    for (const t of transactions) {
      expect(t.amount).toBeGreaterThan(0);
      expect(Number.isInteger(t.amount)).toBe(true);
    }

    // Verify net balances are fully settled
    const netAfter: Record<string, number> = { ...balances };
    for (const t of transactions) {
      netAfter[t.from] += t.amount;
      netAfter[t.to] -= t.amount;
    }

    for (const [, balance] of Object.entries(netAfter)) {
      expect(balance).toBe(0);
    }
  });

  it('should handle realistic Goa road trip 4-person scenario', () => {
    const balances = {
      rahul: 550000,   // owed ₹5,500.00
      priya: -150000,  // owes ₹1,500.00
      amit: -200000,   // owes ₹2,000.00
      sneha: -200000,  // owes ₹2,000.00
    };

    const transactions = simplifyDebts(balances);
    expect(transactions).toHaveLength(3);

    // All should pay rahul
    for (const t of transactions) {
      expect(t.to).toBe('rahul');
    }

    const totalSettled = transactions.reduce((sum, t) => sum + t.amount, 0);
    expect(totalSettled).toBe(550000);
  });

  describe('Randomized Fuzz & Invariant Testing (50 iterations)', () => {
    it('should always preserve net balances and require at most (N - 1) transactions', () => {
      for (let iter = 0; iter < 50; iter++) {
        const numMembers = Math.floor(Math.random() * 8) + 3; // 3 to 10 members
        const userIds = Array.from({ length: numMembers }, (_, i) => `user_${i}`);

        // Generate random debts by simulating random expenses
        const netBalances: Record<string, number> = {};
        for (const u of userIds) {
          netBalances[u] = 0;
        }

        const numSimulatedExpenses = Math.floor(Math.random() * 15) + 5;
        for (let e = 0; e < numSimulatedExpenses; e++) {
          const payer = userIds[Math.floor(Math.random() * userIds.length)];
          const amount = (Math.floor(Math.random() * 500) + 1) * 100; // in paise
          netBalances[payer] += amount;

          // Split equally among all members
          const base = Math.floor(amount / numMembers);
          const rem = amount % numMembers;
          userIds.forEach((u, idx) => {
            netBalances[u] -= idx < rem ? base + 1 : base;
          });
        }

        // Sum of all net balances must equal 0
        const totalNet = Object.values(netBalances).reduce((a, b) => a + b, 0);
        expect(totalNet).toBe(0);

        // Run debt simplification
        const transactions = simplifyDebts(netBalances);

        // Invariant 1: Total transactions <= N - 1
        const nonZeroMembers = Object.values(netBalances).filter((b) => b !== 0).length;
        const maxExpectedTxns = Math.max(0, nonZeroMembers - 1);
        expect(transactions.length).toBeLessThanOrEqual(maxExpectedTxns);

        // Invariant 2: All transaction amounts are strictly positive integers
        for (const txn of transactions) {
          expect(txn.amount).toBeGreaterThan(0);
          expect(Number.isInteger(txn.amount)).toBe(true);
          expect(txn.from).not.toBe(txn.to);
        }

        // Invariant 3: Applying all transactions exactly zeroes out every member's balance
        const balanceAfter: Record<string, number> = { ...netBalances };
        for (const txn of transactions) {
          balanceAfter[txn.from] += txn.amount; // debtor paid
          balanceAfter[txn.to] -= txn.amount;   // creditor received
        }

        for (const [, balance] of Object.entries(balanceAfter)) {
          expect(balance).toBe(0);
        }
      }
    });
  });
});
