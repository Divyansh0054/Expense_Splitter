import React from 'react';
import { GroupMember } from '../../api/groups.js';
import { Badge } from '../common/Badge.js';
import { ShieldCheck, UserX } from 'lucide-react';
import { formatDate } from '../../utils/date.js';

interface MemberListProps {
  members: GroupMember[];
  currentUserId: string;
  isAdmin: boolean;
  onRemoveMember?: (userId: string) => void;
}

export const MemberList: React.FC<MemberListProps> = ({
  members,
  currentUserId,
  isAdmin,
  onRemoveMember,
}) => {
  return (
    <div className="divide-y divide-slate-100">
      {members.map((member) => {
        const isSelf = member.userId === currentUserId;
        const isMemberAdmin = member.role === 'ADMIN';

        return (
          <div key={member.id} className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-100 to-violet-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0 border border-indigo-200 overflow-hidden">
                {member.user.avatarUrl ? (
                  <img src={member.user.avatarUrl} alt={member.user.name} className="w-full h-full object-cover" />
                ) : (
                  member.user.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="truncate">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {member.user.name} {isSelf && <span className="text-xs text-slate-400 font-normal">(You)</span>}
                  </p>
                  {isMemberAdmin && (
                    <span title="Group Administrator">
                      <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate">
                  Joined {formatDate(member.joinedAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={isMemberAdmin ? 'primary' : 'neutral'} size="sm">
                {member.role}
              </Badge>

              {isAdmin && !isSelf && onRemoveMember && (
                <button
                  onClick={() => onRemoveMember(member.userId)}
                  title="Remove member"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <UserX className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
