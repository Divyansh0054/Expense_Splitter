import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware.js';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../utils/response.js';
import { prisma } from '../config/prisma.js';

export async function requireGroupMember(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return next(new UnauthorizedError('User authentication required'));
    }

    const groupId = req.params.groupId || req.params.id || req.body?.groupId;
    if (!groupId) {
      return next(new NotFoundError('Group ID not specified in request'));
    }

    // Verify group exists
    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { id: true },
    });

    if (!group) {
      return next(new NotFoundError('Group not found'));
    }

    // Verify membership
    const membership = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: {
          groupId,
          userId,
        },
      },
      select: { role: true },
    });

    if (!membership) {
      return next(new ForbiddenError('You are not a member of this group. Access denied.'));
    }

    req.groupMemberRole = membership.role;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function requireGroupAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  if (req.groupMemberRole !== 'ADMIN') {
    return next(new ForbiddenError('Administrator privileges required for this action'));
  }
  return next();
}
