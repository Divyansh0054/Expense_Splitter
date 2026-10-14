import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal.js';
import { Input } from '../common/Input.js';
import { Button } from '../common/Button.js';
import { Group } from '../../api/groups.js';
import { settlementsApi } from '../../api/settlements.js';
import { rupeesToPaise, paiseToRupees } from '../../utils/money.js';
import { useToast } from '../../context/ToastContext.js';
import { ArrowRight } from 'lucide-react';

interface SettleUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  currentUserId: string;
  initialPayerId?: string;
  initialPayeeId?: string;
  initialAmountPaise?: number;
  onSuccess?: () => void;
}

export const SettleUpModal: React.FC<SettleUpModalProps> = ({
  isOpen,
  onClose,
  group,
  currentUserId,
  initialPayerId,
  initialPayeeId,
  initialAmountPaise,
  onSuccess,
}) => {
  const [payerId, setPayerId] = useState<string>(initialPayerId || currentUserId);
  const [payeeId, setPayeeId] = useState<string>(
    initialPayeeId || group.members.find((m) => m.userId !== currentUserId)?.userId || ''
  );
  const [amountRupees, setAmountRupees] = useState<string>('');
  const [note, setNote] = useState<string>('Payment via UPI / Cash');
  const [settledAt, setSettledAt] = useState<string>(new Date().toISOString().split('T')[0]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { success } = useToast();

  useEffect(() => {
    if (!isOpen) return;

    if (initialPayerId) setPayerId(initialPayerId);
    else setPayerId(currentUserId);

    if (initialPayeeId) {
      setPayeeId(initialPayeeId);
    } else {
      const other = group.members.find((m) => m.userId !== (initialPayerId || currentUserId));
      if (other) setPayeeId(other.userId);
    }

    if (initialAmountPaise) {
      setAmountRupees(paiseToRupees(initialAmountPaise).toString());
    } else {
      setAmountRupees('');
    }
    setError('');
  }, [isOpen, initialPayerId, initialPayeeId, initialAmountPaise, currentUserId, group]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (payerId === payeeId) {
      setError('Payer and payee cannot be the same person.');
      return;
    }

    const amountPaise = rupeesToPaise(amountRupees);
    if (amountPaise <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');

      await settlementsApi.recordSettlement(group.id, {
        payerId,
        payeeId,
        amount: amountPaise,
        note: note.trim() || undefined,
        settledAt: new Date(settledAt).toISOString(),
      });

      const payerName = group.members.find((m) => m.userId === payerId)?.user.name;
      const payeeName = group.members.find((m) => m.userId === payeeId)?.user.name;

      success(`Settlement recorded: ${payerName} paid ${payeeName}!`);
      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to record settlement');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record a Settlement"
      description="Record a direct payment between group members"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        {/* Payer and Payee Selector */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="grid grid-cols-2 gap-2 items-center">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Who Paid?
              </label>
              <select
                value={payerId}
                onChange={(e) => setPayerId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {group.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.user.name} {m.userId === currentUserId ? '(You)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-center pt-4 text-slate-400">
              <ArrowRight className="w-5 h-5 text-indigo-500" />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Who Received?
              </label>
              <select
                value={payeeId}
                onChange={(e) => setPayeeId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {group.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.user.name} {m.userId === currentUserId ? '(You)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <Input
          label={`Amount Paid (${group.currency})`}
          placeholder="0.00"
          type="number"
          step="0.01"
          min="0.01"
          prefixText="₹"
          value={amountRupees}
          onChange={(e) => setAmountRupees(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Payment Note"
            placeholder="e.g. UPI / Google Pay / Cash"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Date
            </label>
            <input
              type="date"
              value={settledAt}
              onChange={(e) => setSettledAt(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Record Payment
          </Button>
        </div>
      </form>
    </Modal>
  );
};
