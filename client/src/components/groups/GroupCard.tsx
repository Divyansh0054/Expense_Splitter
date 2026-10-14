import React from 'react';
import { Link } from 'react-router-dom';
import { Group } from '../../api/groups.js';
import { Card } from '../common/Card.js';
import { Badge } from '../common/Badge.js';
import { formatPaise, getBalanceColor } from '../../utils/money.js';
import { Users, ReceiptText, ArrowUpRight, ArrowDownLeft, CheckCircle2 } from 'lucide-react';

export const GroupCard: React.FC<{ group: Group }> = ({ group }) => {
  const netBalance = group.userNetBalance || 0;
  const isSettled = netBalance === 0;
  const isCreditor = netBalance > 0;

  return (
    <Link to={`/groups/${group.id}`} className="block group">
      <Card hoverable className="h-full flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3 mb-2">
            <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
              {group.name}
            </h3>
            <Badge variant="neutral" size="sm">
              {group.currency}
            </Badge>
          </div>

          {group.description && (
            <p className="text-xs text-slate-500 line-clamp-2 mb-4">
              {group.description}
            </p>
          )}

          <div className="flex items-center gap-4 text-xs text-slate-500 mt-2 mb-4">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              {group.members.length} member{group.members.length === 1 ? '' : 's'}
            </span>
            <span className="flex items-center gap-1.5">
              <ReceiptText className="w-3.5 h-3.5 text-slate-400" />
              {group._count?.expenses || 0} expense{(group._count?.expenses || 0) === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Member Avatars and Net Balance Banner */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="flex -space-x-2 overflow-hidden">
            {group.members.slice(0, 4).map((m) => (
              <div
                key={m.id}
                title={m.user.name}
                className="inline-block h-6 w-6 rounded-full ring-2 ring-white bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center"
              >
                {m.user.avatarUrl ? (
                  <img src={m.user.avatarUrl} alt={m.user.name} className="h-full w-full object-cover rounded-full" />
                ) : (
                  m.user.name.charAt(0).toUpperCase()
                )}
              </div>
            ))}
            {group.members.length > 4 && (
              <div className="inline-block h-6 w-6 rounded-full ring-2 ring-white bg-slate-100 text-slate-600 text-[10px] font-bold flex items-center justify-center">
                +{group.members.length - 4}
              </div>
            )}
          </div>

          <div className="text-right">
            {isSettled ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Settled
              </span>
            ) : isCreditor ? (
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-0.5">
                  <ArrowUpRight className="w-3 h-3 text-emerald-500" />
                  You are owed
                </span>
                <span className={`text-sm font-bold ${getBalanceColor(netBalance)}`}>
                  {formatPaise(netBalance, group.currency)}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-0.5">
                  <ArrowDownLeft className="w-3 h-3 text-rose-500" />
                  You owe
                </span>
                <span className={`text-sm font-bold ${getBalanceColor(netBalance)}`}>
                  {formatPaise(Math.abs(netBalance), group.currency)}
                </span>
              </div>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
};
