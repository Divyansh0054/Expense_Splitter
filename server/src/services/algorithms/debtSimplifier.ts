export interface MemberBalance {
  userId: string;
  netBalance: number; // positive = creditor (is owed), negative = debtor (owes), 0 = settled
}

export interface SimplifiedTransaction {
  from: string; // debtor userId
  to: string;   // creditor userId
  amount: number; // integer amount in paise
}

/**
 * Minimizes settlement transactions using greedy max-creditor / max-debtor matching.
 * Preserves the exact net balance of every participant while reducing total transactions to at most (N - 1).
 *
 * @param balances Array or Record of net balances per user in paise.
 * @returns Array of simplified settlement transactions.
 */
export function simplifyDebts(
  balances: MemberBalance[] | Record<string, number>
): SimplifiedTransaction[] {
  // Normalize input into an array of { userId, balance }
  const balanceArray: { userId: string; balance: number }[] = Array.isArray(balances)
    ? balances.map((b) => ({ userId: b.userId, balance: b.netBalance }))
    : Object.entries(balances).map(([userId, balance]) => ({ userId, balance }));

  // Filter out users whose net balance is 0
  const creditors: { userId: string; amount: number }[] = [];
  const debtors: { userId: string; amount: number }[] = [];

  let sum = 0;
  for (const b of balanceArray) {
    sum += b.balance;
    if (b.balance > 0) {
      creditors.push({ userId: b.userId, amount: b.balance });
    } else if (b.balance < 0) {
      debtors.push({ userId: b.userId, amount: Math.abs(b.balance) });
    }
  }

  // Sanity check: sum of net balances in a closed ledger must equal 0
  if (Math.abs(sum) > 1) { // Allowing +/- 1 paise due to potential rounding
    console.warn(`[simplifyDebts] Warning: Ledger net balances sum is non-zero: ${sum} paise`);
  }

  const transactions: SimplifiedTransaction[] = [];

  // Greedy matching: iteratively match the largest debtor with the largest creditor
  while (creditors.length > 0 && debtors.length > 0) {
    // Sort descending by amount to find the maximums
    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);

    const maxCreditor = creditors[0];
    const maxDebtor = debtors[0];

    const settledAmount = Math.min(maxCreditor.amount, maxDebtor.amount);

    if (settledAmount > 0) {
      transactions.push({
        from: maxDebtor.userId,
        to: maxCreditor.userId,
        amount: settledAmount,
      });
    }

    maxCreditor.amount -= settledAmount;
    maxDebtor.amount -= settledAmount;

    if (maxCreditor.amount === 0) {
      creditors.shift();
    }
    if (maxDebtor.amount === 0) {
      debtors.shift();
    }
  }

  return transactions;
}
