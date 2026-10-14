import React from 'react';
import { Expense } from '../../api/expenses.js';
import { Badge } from '../common/Badge.js';
import { formatPaise } from '../../utils/money.js';
import { formatDate } from '../../utils/date.js';
import {
  Utensils,
  Car,
  Home,
  Film,
  ShoppingBag,
  Receipt,
  MoreVertical,
  Pencil,
  Trash2,
} from 'lucide-react';

interface ExpenseListItemProps {
  expense: Expense;
  currentUserId: string;
  currency: string;
  onEdit: (expense: Expense) => void;
  onDelete: (expenseId: string) => void;
}

export const ExpenseListItem: React.FC<ExpenseListItemProps> = ({
  expense,
  currentUserId,
  currency,
  onEdit,
  onDelete,
}) => {
  const [menuOpen, setMenuOpen] = React.useState(false);

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'FOOD':
        return <Utensils className="w-4 h-4 text-amber-600" />;
      case 'TRANSPORT':
        return <Car className="w-4 h-4 text-blue-600" />;
      case 'UTILITIES':
        return <Home className="w-4 h-4 text-indigo-600" />;
      case 'ENTERTAINMENT':
        return <Film className="w-4 h-4 text-purple-600" />;
      case 'SHOPPING':
        return <ShoppingBag className="w-4 h-4 text-emerald-600" />;
      default:
        return <Receipt className="w-4 h-4 text-slate-600" />;
    }
  };

  const isPayer = expense.paidById === currentUserId;
  const userSplit = expense.splits.find((s) => s.userId === currentUserId);
  const userShare = userSplit?.amount || 0;

  let involvementText = '';
  let involvementColor = 'text-slate-500';

  if (isPayer) {
    const netGained = expense.amount - userShare;
    involvementText = `You lent ${formatPaise(netGained, currency)}`;
    involvementColor = 'text-emerald-600 font-semibold';
  } else if (userShare > 0) {
    involvementText = `You borrowed ${formatPaise(userShare, currency)}`;
    involvementColor = 'text-rose-600 font-semibold';
  } else {
    involvementText = 'Not involved';
    involvementColor = 'text-slate-400';
  }

  return (
    <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-all shadow-sm">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
          {getCategoryIcon(expense.category)}
        </div>

        <div className="truncate">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-bold text-slate-900 truncate">
              {expense.description}
            </h4>
            <Badge variant="neutral" size="sm">
              {expense.splitType.toLowerCase()}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {isPayer ? 'You' : expense.paidBy.name} paid {formatPaise(expense.amount, currency)} on{' '}
            {formatDate(expense.expenseDate)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <div className="text-right">
          <p className="text-sm font-extrabold text-slate-900 font-mono">
            {formatPaise(expense.amount, currency)}
          </p>
          <p className={`text-xs ${involvementColor}`}>{involvementText}</p>
        </div>

        {/* Dropdown Menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors focus:outline-none"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 mt-1 w-32 rounded-xl bg-white border border-slate-200 shadow-xl py-1 z-20 text-xs">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(expense);
                  }}
                  className="w-full text-left px-3 py-2 flex items-center gap-2 text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="w-3.5 h-3.5 text-slate-400" />
                  Edit
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(expense.id);
                  }}
                  className="w-full text-left px-3 py-2 flex items-center gap-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
