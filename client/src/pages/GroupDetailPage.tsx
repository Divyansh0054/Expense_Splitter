import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '../api/groups.js';
import { expensesApi, Expense, ExpenseCategory } from '../api/expenses.js';
import { settlementsApi } from '../api/settlements.js';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { Button } from '../components/common/Button.js';
import { Badge } from '../components/common/Badge.js';
import { Card } from '../components/common/Card.js';
import { LoadingSpinner } from '../components/common/LoadingSpinner.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { ExpenseListItem } from '../components/expenses/ExpenseListItem.js';
import { ExpenseFilters } from '../components/expenses/ExpenseFilters.js';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal.js';
import { SettleUpModal } from '../components/settlements/SettleUpModal.js';
import { SimplifiedDebtsList } from '../components/settlements/SimplifiedDebtsList.js';
import { InviteModal } from '../components/groups/InviteModal.js';
import { MemberList } from '../components/groups/MemberList.js';
import { formatPaise, getBalanceColor } from '../utils/money.js';
import { formatDate, formatRelativeTime } from '../utils/date.js';
import {
  PlusCircle,
  HandCoins,
  UserPlus,
  BarChart3,
  Receipt,
  Scale,
  History,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Trash2,
  LogOut,
  Sparkles,
} from 'lucide-react';

type TabType = 'expenses' | 'balances' | 'settlements' | 'activity' | 'settings';

export const GroupDetailPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<TabType>('expenses');

  // Modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);

  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [settlePayerId, setSettlePayerId] = useState<string | undefined>();
  const [settlePayeeId, setSettlePayeeId] = useState<string | undefined>();
  const [settleAmountPaise, setSettleAmountPaise] = useState<number | undefined>();

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // Expense filter states
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ExpenseCategory | undefined>();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  // 1. Fetch Group Details
  const {
    data: group,
    isLoading: isLoadingGroup,
    error: groupError,
    refetch: refetchGroup,
  } = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => groupsApi.getGroupById(groupId!),
    enabled: !!groupId,
  });

  // 2. Fetch Group Expenses
  const {
    data: expensesData,
    isLoading: isLoadingExpenses,
    refetch: refetchExpenses,
  } = useQuery({
    queryKey: ['expenses', groupId, search, category, startDate, endDate, page],
    queryFn: () =>
      expensesApi.getExpenses(groupId!, {
        search: search || undefined,
        category: category || undefined,
        startDate: startDate ? new Date(startDate).toISOString() : undefined,
        endDate: endDate ? new Date(endDate).toISOString() : undefined,
        page,
        limit: 15,
      }),
    enabled: !!groupId,
  });

  // 3. Fetch Balances
  const {
    data: balances = [],
    isLoading: isLoadingBalances,
    refetch: refetchBalances,
  } = useQuery({
    queryKey: ['balances', groupId],
    queryFn: () => groupsApi.getBalances(groupId!),
    enabled: !!groupId,
  });

  // 4. Fetch Simplified Debts
  const {
    data: simplifiedDebts = [],
    isLoading: isLoadingDebts,
    refetch: refetchDebts,
  } = useQuery({
    queryKey: ['simplified-debts', groupId],
    queryFn: () => groupsApi.getSimplifiedDebts(groupId!),
    enabled: !!groupId,
  });

  // 5. Fetch Settlements
  const {
    data: settlements = [],
    isLoading: isLoadingSettlements,
    refetch: refetchSettlements,
  } = useQuery({
    queryKey: ['settlements', groupId],
    queryFn: () => settlementsApi.getSettlements(groupId!),
    enabled: !!groupId && activeTab === 'settlements',
  });

  // 6. Fetch Activity Logs
  const {
    data: activityLogs = [],
    isLoading: isLoadingActivity,
    refetch: refetchActivity,
  } = useQuery({
    queryKey: ['activity', groupId],
    queryFn: () => groupsApi.getActivity(groupId!),
    enabled: !!groupId && activeTab === 'activity',
  });

  // Invalidate and refresh all group data
  const refreshAll = () => {
    refetchGroup();
    refetchExpenses();
    refetchBalances();
    refetchDebts();
    refetchSettlements();
    refetchActivity();
    queryClient.invalidateQueries({ queryKey: ['my-groups'] });
  };

  // Delete Expense Mutation
  const deleteExpenseMutation = useMutation({
    mutationFn: (expenseId: string) => expensesApi.deleteExpense(groupId!, expenseId),
    onSuccess: () => {
      success('Expense deleted successfully.');
      refreshAll();
    },
    onError: (err: any) => {
      error(err.message || 'Failed to delete expense');
    },
  });

  // Delete Group Mutation (Admin only)
  const deleteGroupMutation = useMutation({
    mutationFn: () => groupsApi.deleteGroup(groupId!),
    onSuccess: () => {
      success('Group deleted successfully.');
      navigate('/');
    },
    onError: (err: any) => {
      error(err.message || 'Cannot delete group with active balances.');
    },
  });

  // Leave Group Mutation
  const leaveGroupMutation = useMutation({
    mutationFn: () => groupsApi.leaveGroup(groupId!),
    onSuccess: () => {
      success('Left group successfully.');
      navigate('/');
    },
    onError: (err: any) => {
      error(err.message || 'Cannot leave group with unsettled balance.');
    },
  });

  // Remove Member Mutation
  const removeMemberMutation = useMutation({
    mutationFn: (targetUserId: string) => groupsApi.removeMember(groupId!, targetUserId),
    onSuccess: () => {
      success('Member removed successfully.');
      refreshAll();
    },
    onError: (err: any) => {
      error(err.message || 'Failed to remove member');
    },
  });

  if (isLoadingGroup) {
    return <LoadingSpinner fullPage message="Loading group details..." />;
  }

  if (groupError || !group) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-xl font-bold text-slate-800">Group Not Found or Access Denied</h3>
        <p className="text-sm text-slate-500">
          {(groupError as any)?.message || 'You might not be a member of this group.'}
        </p>
        <Link to="/">
          <Button variant="primary" size="md">
            Return to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  const currentMember = group.members.find((m) => m.userId === user?.id);
  const isAdmin = currentMember?.role === 'ADMIN';
  const myBalance = balances.find((b) => b.userId === user?.id)?.netBalance || 0;

  const handleOpenSettle = (payerId?: string, payeeId?: string, amountPaise?: number) => {
    setSettlePayerId(payerId);
    setSettlePayeeId(payeeId);
    setSettleAmountPaise(amountPaise);
    setIsSettleModalOpen(true);
  };

  const handleEditExpense = (expense: Expense) => {
    setExpenseToEdit(expense);
    setIsExpenseModalOpen(true);
  };

  const handleAddExpense = () => {
    setExpenseToEdit(null);
    setIsExpenseModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Link to="/" className="hover:text-indigo-600 transition-colors">
          Groups
        </Link>
        <span>/</span>
        <span className="text-slate-700 font-semibold truncate max-w-xs">{group.name}</span>
      </div>

      {/* Group Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {group.name}
              </h1>
              <Badge variant="primary" size="md">
                {group.currency}
              </Badge>
              {isAdmin && (
                <Badge variant="success" size="md">
                  Admin
                </Badge>
              )}
            </div>
            {group.description && (
              <p className="text-sm text-slate-500 max-w-2xl">{group.description}</p>
            )}

            <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
              <span>{group.members.length} members</span>
              <span>•</span>
              <span>Created {formatDate(group.createdAt)}</span>
              <span>•</span>
              <span className="font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-bold">
                Code: {group.inviteCode}
              </span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button onClick={handleAddExpense} variant="primary" size="md">
              <PlusCircle className="w-4 h-4" />
              Add Expense
            </Button>

            <Button onClick={() => handleOpenSettle()} variant="secondary" size="md">
              <HandCoins className="w-4 h-4" />
              Settle Up
            </Button>

            <Button onClick={() => setIsInviteModalOpen(true)} variant="outline" size="md">
              <UserPlus className="w-4 h-4" />
              Invite
            </Button>

            <Link to={`/groups/${group.id}/analytics`}>
              <Button variant="outline" size="md">
                <BarChart3 className="w-4 h-4" />
                Analytics
              </Button>
            </Link>
          </div>
        </div>

        {/* Member's Individual Balance Banner */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
              ₹
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Your Balance in this Group
              </p>
              <p className={`text-lg font-extrabold font-mono ${getBalanceColor(myBalance)}`}>
                {myBalance === 0
                  ? 'All settled up'
                  : myBalance > 0
                  ? `You are owed ${formatPaise(myBalance, group.currency)}`
                  : `You owe ${formatPaise(Math.abs(myBalance), group.currency)}`}
              </p>
            </div>
          </div>

          {simplifiedDebts.length > 0 && (
            <div className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-100 px-3.5 py-2 rounded-xl flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0 text-indigo-600" />
              <span>
                <strong>{simplifiedDebts.length}</strong> simplified settlement{simplifiedDebts.length > 1 ? 's' : ''} suggested
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs Header */}
      <div className="flex border-b border-slate-200/80 gap-6 overflow-x-auto text-sm font-semibold">
        <button
          onClick={() => setActiveTab('expenses')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'expenses'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Expenses ({expensesData?.total || 0})
        </button>

        <button
          onClick={() => setActiveTab('balances')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'balances'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Scale className="w-4 h-4" />
          Balances & Debt Simplification
        </button>

        <button
          onClick={() => setActiveTab('settlements')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'settlements'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <HandCoins className="w-4 h-4" />
          Settlements
        </button>

        <button
          onClick={() => setActiveTab('activity')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'activity'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          Activity Log
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'settings'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings className="w-4 h-4" />
          Members & Settings
        </button>
      </div>

      {/* Tab 1: Expenses */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <ExpenseFilters
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            category={category}
            onCategoryChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
            startDate={startDate}
            onStartDateChange={(v) => {
              setStartDate(v);
              setPage(1);
            }}
            endDate={endDate}
            onEndDateChange={(v) => {
              setEndDate(v);
              setPage(1);
            }}
            onReset={() => {
              setSearch('');
              setCategory(undefined);
              setStartDate('');
              setEndDate('');
              setPage(1);
            }}
          />

          {isLoadingExpenses ? (
            <LoadingSpinner message="Loading expenses..." />
          ) : expensesData && expensesData.expenses.length > 0 ? (
            <div className="space-y-3">
              {expensesData.expenses.map((exp) => (
                <ExpenseListItem
                  key={exp.id}
                  expense={exp}
                  currentUserId={user!.id}
                  currency={group.currency}
                  onEdit={handleEditExpense}
                  onDelete={(id) => {
                    if (window.confirm('Are you sure you want to delete this expense?')) {
                      deleteExpenseMutation.mutate(id);
                    }
                  }}
                />
              ))}

              {/* Pagination */}
              {expensesData.totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-slate-200/80">
                  <span className="text-xs text-slate-500">
                    Showing page {expensesData.page} of {expensesData.totalPages} (Total{' '}
                    {expensesData.total} expenses)
                  </span>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= expensesData.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="No expenses found"
              description={
                search || category || startDate || endDate
                  ? 'No expenses matched your filter criteria.'
                  : 'No expenses have been added to this group yet. Add the first one!'
              }
              actionText={
                search || category || startDate || endDate ? undefined : 'Add First Expense'
              }
              onAction={handleAddExpense}
            />
          )}
        </div>
      )}

      {/* Tab 2: Balances & Debt Simplification */}
      {activeTab === 'balances' && (
        <div className="space-y-6">
          {/* Section A: Greedy Debt Simplification */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Greedy Debt Simplification
                </h3>
                <p className="text-xs text-slate-500">
                  Algorithmic matching minimizes total cash exchanges while preserving everyone's net wealth.
                </p>
              </div>
            </div>

            {isLoadingDebts ? (
              <LoadingSpinner message="Simplifying debts..." />
            ) : (
              <SimplifiedDebtsList
                debts={simplifiedDebts}
                currency={group.currency}
                currentUserId={user!.id}
                onSettle={(from, to, amt) => handleOpenSettle(from, to, amt)}
              />
            )}
          </div>

          {/* Section B: Member Net Balances Table */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">Individual Net Balances</h3>
            {isLoadingBalances ? (
              <LoadingSpinner message="Calculating member balances..." />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <table className="min-w-full divide-y divide-slate-100 text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4 text-left">Member</th>
                      <th className="py-3 px-4 text-right">Total Paid</th>
                      <th className="py-3 px-4 text-right">Total Share</th>
                      <th className="py-3 px-4 text-right">Net Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {balances.map((b) => (
                      <tr key={b.userId} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 text-slate-900 font-bold">
                          {b.user.name} {b.userId === user?.id ? '(You)' : ''}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-600">
                          {formatPaise(b.totalPaid, group.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-600">
                          {formatPaise(b.totalShare, group.currency)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-bold ${getBalanceColor(
                            b.netBalance
                          )}`}
                        >
                          {b.netBalance > 0
                            ? `+${formatPaise(b.netBalance, group.currency)}`
                            : formatPaise(b.netBalance, group.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Settlements */}
      {activeTab === 'settlements' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Payment History</h3>
            <Button onClick={() => handleOpenSettle()} variant="primary" size="sm">
              <HandCoins className="w-4 h-4" />
              Record New Settlement
            </Button>
          </div>

          {isLoadingSettlements ? (
            <LoadingSpinner message="Loading settlements..." />
          ) : settlements.length > 0 ? (
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
              {settlements.map((st) => (
                <div key={st.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-sm text-slate-800">
                      <strong>{st.payer.name}</strong> paid <strong>{st.payee.name}</strong>
                    </p>
                    {st.note && <p className="text-slate-500 mt-0.5">{st.note}</p>}
                    <p className="text-slate-400 mt-0.5">{formatDate(st.settledAt)}</p>
                  </div>
                  <span className="text-base font-extrabold font-mono text-emerald-600">
                    {formatPaise(st.amount, group.currency)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No settlements recorded yet"
              description="When members make payments to each other via UPI or cash, record them here to update net balances."
              actionText="Record First Settlement"
              onAction={() => handleOpenSettle()}
            />
          )}
        </div>
      )}

      {/* Tab 4: Activity Log */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900">Recent Group Activity</h3>
          {isLoadingActivity ? (
            <LoadingSpinner message="Loading activity timeline..." />
          ) : activityLogs.length > 0 ? (
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-sm p-4 space-y-3">
              {activityLogs.map((log) => (
                <div key={log.id} className="pt-3 first:pt-0 flex items-start gap-3 text-xs">
                  <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {log.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-slate-800">
                      <strong className="font-semibold text-slate-900">{log.user.name}</strong>{' '}
                      {log.action === 'EXPENSE_ADDED' && (
                        <span>
                          added expense <strong>"{log.metadata?.description}"</strong> for{' '}
                          {formatPaise(log.metadata?.amount || 0, group.currency)}
                        </span>
                      )}
                      {log.action === 'EXPENSE_UPDATED' && (
                        <span>updated expense <strong>"{log.metadata?.description}"</strong></span>
                      )}
                      {log.action === 'EXPENSE_DELETED' && (
                        <span>deleted an expense</span>
                      )}
                      {log.action === 'SETTLEMENT_RECORDED' && (
                        <span>
                          recorded payment of {formatPaise(log.metadata?.amount || 0, group.currency)} from{' '}
                          {log.metadata?.payerName} to {log.metadata?.payeeName}
                        </span>
                      )}
                      {log.action === 'MEMBER_JOINED' && <span>joined the group</span>}
                      {log.action === 'GROUP_CREATED' && <span>created the group</span>}
                    </p>
                    <span className="text-[10px] text-slate-400">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No activity recorded yet"
              description="Activities like added expenses and settlements will appear here."
            />
          )}
        </div>
      )}

      {/* Tab 5: Members & Settings */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                Group Members ({group.members.length})
              </h3>
              <Button onClick={() => setIsInviteModalOpen(true)} variant="outline" size="sm">
                <UserPlus className="w-3.5 h-3.5" />
                Add Member
              </Button>
            </div>

            <MemberList
              members={group.members}
              currentUserId={user!.id}
              isAdmin={isAdmin}
              onRemoveMember={(id) => {
                if (window.confirm('Remove this member from the group?')) {
                  removeMemberMutation.mutate(id);
                }
              }}
            />
          </Card>

          <Card className="space-y-6">
            <h3 className="text-base font-bold text-slate-900">Group Controls</h3>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <h4 className="text-sm font-bold text-slate-800">Leave Group</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                You can leave this group only if your net balance is completely settled (₹0.00).
              </p>
              <Button
                onClick={() => {
                  if (window.confirm('Are you sure you want to leave this group?')) {
                    leaveGroupMutation.mutate();
                  }
                }}
                variant="outline"
                size="sm"
                className="text-rose-600 hover:bg-rose-50 border-rose-200"
              >
                <LogOut className="w-4 h-4" />
                Leave Group
              </Button>
            </div>

            {isAdmin && (
              <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200/80 space-y-3">
                <h4 className="text-sm font-bold text-rose-900">Danger Zone: Delete Group</h4>
                <p className="text-xs text-rose-700 leading-relaxed">
                  Permanently delete this group and all its records. Can only be performed if all
                  member balances are settled to zero.
                </p>
                <Button
                  onClick={() => {
                    if (
                      window.confirm(
                        'Are you completely sure you want to permanently delete this group?'
                      )
                    ) {
                      deleteGroupMutation.mutate();
                    }
                  }}
                  variant="danger"
                  size="sm"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Group
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Modals */}
      <ExpenseFormModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        group={group}
        currentUserId={user!.id}
        expenseToEdit={expenseToEdit}
        onSuccess={refreshAll}
      />

      <SettleUpModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        group={group}
        currentUserId={user!.id}
        initialPayerId={settlePayerId}
        initialPayeeId={settlePayeeId}
        initialAmountPaise={settleAmountPaise}
        onSuccess={refreshAll}
      />

      <InviteModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        group={group}
        onMemberAdded={refreshAll}
      />
    </div>
  );
};
