import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { groupsApi } from '../api/groups.js';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { GroupCard } from '../components/groups/GroupCard.js';
import { CreateGroupModal } from '../components/groups/CreateGroupModal.js';
import { Card } from '../components/common/Card.js';
import { Button } from '../components/common/Button.js';
import { LoadingSpinner } from '../components/common/LoadingSpinner.js';
import { EmptyState } from '../components/common/EmptyState.js';
import { formatPaise, getBalanceColor } from '../utils/money.js';
import {
  PlusCircle,
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  Search,
  KeyRound,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [search, setSearch] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const {
    data: groups = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['my-groups'],
    queryFn: groupsApi.getMyGroups,
  });

  // Calculate overall metrics
  let totalOwedToYou = 0;
  let totalYouOwe = 0;
  let totalNetBalance = 0;

  groups.forEach((g) => {
    const bal = g.userNetBalance || 0;
    totalNetBalance += bal;
    if (bal > 0) {
      totalOwedToYou += bal;
    } else if (bal < 0) {
      totalYouOwe += Math.abs(bal);
    }
  });

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;

    try {
      setIsJoining(true);
      const res = await groupsApi.joinByInvite(inviteCode.trim());
      if (res.alreadyMember) {
        success(`You are already a member of "${res.group.name}".`);
      } else {
        success(`Successfully joined "${res.group.name}"!`);
      }
      setInviteCode('');
      refetch();
    } catch (err: any) {
      error(err.message || 'Invalid invite code.');
    } finally {
      setIsJoining(false);
    }
  };

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Hello, {user?.name.split(' ')[0] || 'Friend'} 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your group balances and settle debts with complete precision.
          </p>
        </div>

        <Button onClick={() => setIsCreateOpen(true)} variant="primary" size="md">
          <PlusCircle className="w-4 h-4" />
          Create New Group
        </Button>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Net Balance
            </p>
            <p className={`text-xl font-extrabold font-mono mt-0.5 ${getBalanceColor(totalNetBalance)}`}>
              {formatPaise(totalNetBalance)}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              You are Owed
            </p>
            <p className="text-xl font-extrabold font-mono text-emerald-600 mt-0.5">
              {formatPaise(totalOwedToYou)}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              You Owe
            </p>
            <p className="text-xl font-extrabold font-mono text-rose-600 mt-0.5">
              {formatPaise(totalYouOwe)}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Groups
            </p>
            <p className="text-xl font-extrabold font-mono text-slate-800 mt-0.5">
              {groups.length}
            </p>
          </div>
        </Card>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Groups Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Your Groups</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search groups..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {isLoading ? (
            <LoadingSpinner message="Loading your groups..." />
          ) : filteredGroups.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredGroups.map((group) => (
                <GroupCard key={group.id} group={group} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={search ? 'No matching groups found' : 'No groups yet'}
              description={
                search
                  ? `No groups found matching "${search}". Try a different search.`
                  : 'Create a group for your next road trip, dinner, or shared apartment bills!'
              }
              actionText={search ? undefined : 'Create First Group'}
              onAction={() => setIsCreateOpen(true)}
            />
          )}
        </div>

        {/* Right: Quick Join by Invite Code & Info */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Join via Invite Code</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Have an invite code from a friend? Enter it below to immediately join their group.
            </p>

            <form onSubmit={handleJoinByCode} className="space-y-3">
              <input
                type="text"
                placeholder="e.g. GOA-2026-TRIP"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono font-bold tracking-wider uppercase rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                className="w-full"
                isLoading={isJoining}
              >
                Join Group
              </Button>
            </form>
          </Card>

          {/* Feature Showcase Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white shadow-lg space-y-3">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
              Why SplitSmart?
            </span>
            <h4 className="text-base font-bold leading-snug">
              Accurate to the paisa. Zero floating-point discrepancies.
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              All financial values are stored strictly as integers in paise. Even 1-paisa division
              remainders are deterministically settled.
            </p>
          </div>
        </div>
      </div>

      <CreateGroupModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={refetch}
      />
    </div>
  );
};
