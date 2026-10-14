import React, { useState } from 'react';
import { Modal } from '../common/Modal.js';
import { Input } from '../common/Input.js';
import { Button } from '../common/Button.js';
import { groupsApi, Group } from '../../api/groups.js';
import { useToast } from '../../context/ToastContext.js';
import { Copy, Check, UserPlus, Link2 } from 'lucide-react';

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  onMemberAdded?: () => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({
  isOpen,
  onClose,
  group,
  onMemberAdded,
}) => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState('');

  const { success } = useToast();

  const inviteLink = `${window.location.origin}/join?code=${group.inviteCode}`;

  const copyToClipboard = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
      success('Copied to clipboard!');
    } catch (_e) {
      // Fallback
    }
  };

  const handleAddByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    try {
      setIsSubmitting(true);
      setError('');
      await groupsApi.addMember(group.id, { email: email.trim(), role: 'MEMBER' });
      success(`Added ${email} to ${group.name}!`);
      setEmail('');
      if (onMemberAdded) onMemberAdded();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to add member');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Members"
      description={`Add friends to "${group.name}"`}
      maxWidth="md"
    >
      <div className="space-y-6">
        {/* Method 1: Add by email */}
        <form onSubmit={handleAddByEmail} className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Add by Email
          </label>
          {error && (
            <div className="p-2.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {error}
            </div>
          )}
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="friend@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1"
              required
            />
            <Button type="submit" variant="primary" size="md" isLoading={isSubmitting}>
              <UserPlus className="w-4 h-4" />
              Add
            </Button>
          </div>
          <p className="text-[11px] text-slate-500">
            Note: User must have an account on SplitSmart.
          </p>
        </form>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200" />
          <span className="flex-shrink mx-3 text-xs uppercase font-semibold text-slate-400">
            OR SHARE INVITE
          </span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        {/* Method 2: Share Invite Code & Link */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Invite Code
            </label>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-mono text-sm font-bold text-slate-800 tracking-wider">
                {group.inviteCode}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(group.inviteCode, 'code')}
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Invite Link
            </label>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 gap-2">
              <span className="text-xs text-slate-500 truncate select-all">
                {inviteLink}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(inviteLink, 'link')}
                className="shrink-0"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
