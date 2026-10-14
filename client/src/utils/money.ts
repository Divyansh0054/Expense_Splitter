/**
 * Utility functions for money calculations and formatting.
 * CRITICAL RULE: SplitSmart represents all financial amounts as INTEGERS in paise.
 * ₹1.00 = 100 paise. No floats anywhere in financial storage or calculations!
 */

export function formatPaise(paise: number, currency = 'INR'): string {
  const rupees = paise / 100;
  const isNegative = rupees < 0;
  const absAmount = Math.abs(rupees);

  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absAmount);

  return isNegative ? `-${formatted}` : formatted;
}

export function rupeesToPaise(rupees: number | string): number {
  if (typeof rupees === 'string') {
    const cleanStr = rupees.replace(/[^0-9.-]+/g, '');
    const num = parseFloat(cleanStr);
    if (isNaN(num)) return 0;
    return Math.round(num * 100);
  }
  if (isNaN(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return Number((paise / 100).toFixed(2));
}

export function getBalanceColor(netBalance: number): string {
  if (netBalance > 0) return 'text-emerald-600';
  if (netBalance < 0) return 'text-rose-600';
  return 'text-slate-500';
}

export function getBalanceBadgeColor(netBalance: number): string {
  if (netBalance > 0) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (netBalance < 0) return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-slate-50 text-slate-700 border-slate-200';
}
