import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z.string().min(2, 'Group name must be at least 2 characters').max(60),
  description: z.string().max(255).optional(),
  currency: z.string().default('INR'),
});

export const updateGroupSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(255).optional(),
  currency: z.string().optional(),
});

export const addMemberByEmailSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
});

export const joinGroupByInviteSchema = z.object({
  inviteCode: z.string().min(1, 'Invite code is required'),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;
export type AddMemberByEmailInput = z.infer<typeof addMemberByEmailSchema>;
