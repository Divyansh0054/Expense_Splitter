import React from 'react';
import { SimplifiedDebt } from '../../api/groups.js';
import { Button } from '../common/Button.js';
import { formatPaise } from '../../utils/money.js';
import { ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

interface SimplifiedDebtsListProps {
  debts: SimplifiedDebt[];
  currency: string;
  currentUserId: string;
  onSettle: (payerId: string, payeeId: string, amountPaise: number) => void;
}

export const SimplifiedDebtsList: React.FC<SimplifiedDebtsListProps> = ({
  debts,
  currency,
  currentUserId,
  onSettle,
}) => {
  if (debts.length === 0) {
    return (
      <div className="p-8 text-center rounded-2xl bg-emerald-50/50 border border-emerald-100">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
        <h4 className="text-base font-bold text-emerald-900">All Settled Up!</h4>
        <p className="text-xs text-emerald-700 mt-1">
          No outstanding debts in this group. Everyone is even!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
        <span className="flex items-center gap-1.5 font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
          <Sparkles className="w-3.5 h-3.5" />
          Greedy Optimization: Minimized to {debts.length} transaction{debts.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
        {debts.map((debt, idx) => {
          const isUserDebtor = debt.from === currentUserId;
          const isUserCreditor = debt.to === currentUserId;

          return (
            <div
              key={idx}
              className={`p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                isUserDebtor
                  ? 'bg-rose-50/30'
                  : isUserCreditor
                  ? 'bg-emerald-50/30'
                  : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <span className={isUserDebtor ? 'text-rose-600 font-bold' : ''}>
                    {isUserDebtor ? 'You' : debt.fromUser?.name || 'Member'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span className={isUserCreditor ? 'text-emerald-600 font-bold' : ''}>
                    {isUserCreditor ? 'You' : debt.toUser?.name || 'Member'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                <span className="text-base font-extrabold text-slate-900 font-mono">
                  {formatPaise(debt.amount, currency)}
                </span>

                <Button
                  onClick={() => onSettle(debt.from, debt.to, debt.amount)}
                  variant={isUserDebtor ? 'danger' : 'outline'}
                  size="sm"
                >
                  Settle Up
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
