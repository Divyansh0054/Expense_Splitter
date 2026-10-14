import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal.js';
import { Input } from '../common/Input.js';
import { Button } from '../common/Button.js';
import { Group } from '../../api/groups.js';
import { Expense, SplitType, ExpenseCategory, expensesApi } from '../../api/expenses.js';
import { formatPaise, rupeesToPaise, paiseToRupees } from '../../utils/money.js';
import { useToast } from '../../context/ToastContext.js';

interface ExpenseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  currentUserId: string;
  expenseToEdit?: Expense | null;
  onSuccess?: () => void;
}

export const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  isOpen,
  onClose,
  group,
  currentUserId,
  expenseToEdit,
  onSuccess,
}) => {
  const [description, setDescription] = useState('');
  const [amountRupees, setAmountRupees] = useState<string>('');
  const [category, setCategory] = useState<ExpenseCategory>('FOOD');
  const [splitType, setSplitType] = useState<SplitType>('EQUAL');
  const [paidById, setPaidById] = useState<string>(currentUserId);
  const [expenseDate, setExpenseDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Member split inputs state
  // memberSplits: { [userId]: { selected: boolean, amountRupees: string, percentage: string, shares: string } }
  const [memberSplits, setMemberSplits] = useState<
    Record<
      string,
      { selected: boolean; amountRupees: string; percentage: string; shares: string }
    >
  >({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { success } = useToast();

  // Reset or populate form when opening or editing
  useEffect(() => {
    if (!isOpen) return;

    if (expenseToEdit) {
      setDescription(expenseToEdit.description);
      setAmountRupees(paiseToRupees(expenseToEdit.amount).toString());
      setCategory(expenseToEdit.category);
      setSplitType(expenseToEdit.splitType);
      setPaidById(expenseToEdit.paidById);
      setExpenseDate(new Date(expenseToEdit.expenseDate).toISOString().split('T')[0]);

      const splitsMap: Record<string, any> = {};
      const splitUserIds = new Set(expenseToEdit.splits.map((s) => s.userId));

      group.members.forEach((m) => {
        const existingSplit = expenseToEdit.splits.find((s) => s.userId === m.userId);
        splitsMap[m.userId] = {
          selected: splitUserIds.has(m.userId),
          amountRupees: existingSplit ? paiseToRupees(existingSplit.amount).toString() : '',
          percentage: existingSplit?.percentage ? existingSplit.percentage.toString() : '',
          shares: existingSplit?.shares ? existingSplit.shares.toString() : '1',
        };
      });
      setMemberSplits(splitsMap);
    } else {
      setDescription('');
      setAmountRupees('');
      setCategory('FOOD');
      setSplitType('EQUAL');
      setPaidById(currentUserId);
      setExpenseDate(new Date().toISOString().split('T')[0]);

      const defaultSplits: Record<string, any> = {};
      group.members.forEach((m) => {
        defaultSplits[m.userId] = {
          selected: true,
          amountRupees: '',
          percentage: '',
          shares: '1',
        };
      });
      setMemberSplits(defaultSplits);
    }
    setError('');
  }, [isOpen, expenseToEdit, group, currentUserId]);

  const totalPaise = rupeesToPaise(amountRupees);

  // Validation calculations
  const selectedMembers = group.members.filter((m) => memberSplits[m.userId]?.selected);

  // Compute live preview of splits
  let splitSummary = '';
  let isValidSplit = true;

  if (splitType === 'EQUAL') {
    if (selectedMembers.length === 0) {
      isValidSplit = false;
      splitSummary = 'Select at least one member to split with.';
    } else if (totalPaise > 0) {
      const baseShare = Math.floor(totalPaise / selectedMembers.length);
      const rem = totalPaise % selectedMembers.length;
      splitSummary = `${selectedMembers.length} member${selectedMembers.length > 1 ? 's' : ''} splitting ${formatPaise(
        totalPaise,
        group.currency
      )} (~${formatPaise(baseShare, group.currency)}${rem > 0 ? ' with remainder' : ''} each)`;
    }
  } else if (splitType === 'EXACT') {
    const sumExactPaise = selectedMembers.reduce((sum, m) => {
      const val = rupeesToPaise(memberSplits[m.userId]?.amountRupees || 0);
      return sum + val;
    }, 0);
    const diff = totalPaise - sumExactPaise;

    if (diff === 0 && totalPaise > 0) {
      splitSummary = `Exact splits match total ${formatPaise(totalPaise, group.currency)} perfectly.`;
    } else {
      isValidSplit = false;
      splitSummary = `Total allocated: ${formatPaise(sumExactPaise, group.currency)} / Total: ${formatPaise(
        totalPaise,
        group.currency
      )} (${diff > 0 ? `${formatPaise(diff, group.currency)} left` : `${formatPaise(Math.abs(diff), group.currency)} over`})`;
    }
  } else if (splitType === 'PERCENTAGE') {
    const sumPercent = selectedMembers.reduce((sum, m) => {
      const val = parseFloat(memberSplits[m.userId]?.percentage || '0');
      return sum + (isNaN(val) ? 0 : val);
    }, 0);

    if (Math.abs(sumPercent - 100) < 0.01) {
      splitSummary = `Total percentage: 100% (Balanced)`;
    } else {
      isValidSplit = false;
      splitSummary = `Total percentage: ${sumPercent.toFixed(1)}% / 100% (${(100 - sumPercent).toFixed(1)}% remaining)`;
    }
  } else if (splitType === 'SHARES') {
    const sumShares = selectedMembers.reduce((sum, m) => {
      const val = parseInt(memberSplits[m.userId]?.shares || '0', 10);
      return sum + (isNaN(val) || val < 0 ? 0 : val);
    }, 0);

    if (sumShares > 0 && totalPaise > 0) {
      splitSummary = `Total shares: ${sumShares} parts (${formatPaise(Math.floor(totalPaise / sumShares), group.currency)}/share)`;
    } else {
      isValidSplit = false;
      splitSummary = 'Total shares must be at least 1.';
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!description.trim()) {
      setError('Description is required');
      return;
    }

    if (totalPaise <= 0) {
      setError('Amount must be greater than zero');
      return;
    }

    if (!isValidSplit) {
      setError(splitSummary);
      return;
    }

    // Build payload splits
    const splitsPayload = selectedMembers.map((m) => {
      const s = memberSplits[m.userId];
      return {
        userId: m.userId,
        amount: splitType === 'EXACT' ? rupeesToPaise(s.amountRupees) : undefined,
        percentage: splitType === 'PERCENTAGE' ? parseFloat(s.percentage) : undefined,
        shares: splitType === 'SHARES' ? parseInt(s.shares, 10) : undefined,
      };
    });

    try {
      setIsSubmitting(true);
      setError('');

      if (expenseToEdit) {
        await expensesApi.updateExpense(group.id, expenseToEdit.id, {
          description: description.trim(),
          amount: totalPaise,
          category,
          splitType,
          paidById,
          expenseDate: new Date(expenseDate).toISOString(),
          splits: splitsPayload,
        });
        success('Expense updated successfully!');
      } else {
        await expensesApi.createExpense(group.id, {
          description: description.trim(),
          amount: totalPaise,
          category,
          splitType,
          paidById,
          expenseDate: new Date(expenseDate).toISOString(),
          splits: splitsPayload,
        });
        success('Expense added successfully!');
      }

      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to save expense');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={expenseToEdit ? 'Edit Expense' : 'Add an Expense'}
      description={`Record an expense for ${group.name}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Description"
            placeholder="e.g. Dinner, Villa, Groceries"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <Input
            label={`Amount (${group.currency})`}
            placeholder="0.00"
            type="number"
            step="0.01"
            min="0.01"
            prefixText="₹"
            value={amountRupees}
            onChange={(e) => setAmountRupees(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="FOOD">Food & Dining</option>
              <option value="TRANSPORT">Transport & Fuel</option>
              <option value="UTILITIES">Utilities & Stay</option>
              <option value="ENTERTAINMENT">Entertainment</option>
              <option value="SHOPPING">Shopping & Groceries</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Paid By
            </label>
            <select
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {group.members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.user.name} {m.userId === currentUserId ? '(You)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Date
            </label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Split Type Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Split Method
          </label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
            {(['EQUAL', 'EXACT', 'PERCENTAGE', 'SHARES'] as SplitType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSplitType(type)}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all capitalize ${
                  splitType === type
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {type.toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Participants Split List */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 px-1">
            <span>Participant</span>
            <span>
              {splitType === 'EQUAL' && 'Include'}
              {splitType === 'EXACT' && 'Amount (₹)'}
              {splitType === 'PERCENTAGE' && 'Percentage (%)'}
              {splitType === 'SHARES' && 'Shares'}
            </span>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-2 border border-slate-200/80 rounded-xl p-2.5 bg-slate-50/50">
            {group.members.map((member) => {
              const ms = memberSplits[member.userId] || {
                selected: true,
                amountRupees: '',
                percentage: '',
                shares: '1',
              };

              return (
                <div
                  key={member.userId}
                  className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-100"
                >
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800 select-none">
                    <input
                      type="checkbox"
                      checked={ms.selected}
                      onChange={(e) =>
                        setMemberSplits((prev) => ({
                          ...prev,
                          [member.userId]: { ...ms, selected: e.target.checked },
                        }))
                      }
                      className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    />
                    <span>{member.user.name}</span>
                  </label>

                  {ms.selected && (
                    <div className="w-28 text-right">
                      {splitType === 'EQUAL' && (
                        <span className="text-xs font-bold text-slate-600">
                          {selectedMembers.length > 0 && totalPaise > 0
                            ? formatPaise(Math.floor(totalPaise / selectedMembers.length), group.currency)
                            : '—'}
                        </span>
                      )}

                      {splitType === 'EXACT' && (
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={ms.amountRupees}
                          onChange={(e) =>
                            setMemberSplits((prev) => ({
                              ...prev,
                              [member.userId]: { ...ms, amountRupees: e.target.value },
                            }))
                          }
                          className="w-full text-right text-xs py-1 px-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                        />
                      )}

                      {splitType === 'PERCENTAGE' && (
                        <div className="relative flex items-center">
                          <input
                            type="number"
                            step="0.1"
                            max="100"
                            placeholder="0"
                            value={ms.percentage}
                            onChange={(e) =>
                              setMemberSplits((prev) => ({
                                ...prev,
                                [member.userId]: { ...ms, percentage: e.target.value },
                              }))
                            }
                            className="w-full text-right text-xs py-1 pr-5 pl-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                          />
                          <span className="absolute right-2 text-slate-400 text-xs select-none">%</span>
                        </div>
                      )}

                      {splitType === 'SHARES' && (
                        <input
                          type="number"
                          min="0"
                          step="1"
                          placeholder="1"
                          value={ms.shares}
                          onChange={(e) =>
                            setMemberSplits((prev) => ({
                              ...prev,
                              [member.userId]: { ...ms, shares: e.target.value },
                            }))
                          }
                          className="w-full text-right text-xs py-1 px-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p
            className={`text-xs font-medium px-1 ${
              isValidSplit ? 'text-indigo-600' : 'text-rose-600'
            }`}
          >
            {splitSummary}
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={!isValidSplit || totalPaise <= 0}
          >
            {expenseToEdit ? 'Save Changes' : 'Record Expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
