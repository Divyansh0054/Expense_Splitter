import { Response, NextFunction } from 'express';
import { groupService } from '../services/group.service.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { sendSuccess } from '../utils/response.js';

export class GroupController {
  async createGroup(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const group = await groupService.createGroup(req.user!.userId, req.body);
      return sendSuccess(res, group, 201);
    } catch (err) {
      return next(err);
    }
  }

  async getUserGroups(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const groups = await groupService.getUserGroups(req.user!.userId);
      return sendSuccess(res, groups);
    } catch (err) {
      return next(err);
    }
  }

  async getGroupById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const group = await groupService.getGroupById(req.params.groupId);
      return sendSuccess(res, group);
    } catch (err) {
      return next(err);
    }
  }

  async updateGroup(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const updated = await groupService.updateGroup(req.params.groupId, req.body);
      return sendSuccess(res, updated);
    } catch (err) {
      return next(err);
    }
  }

  async deleteGroup(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await groupService.deleteGroup(req.params.groupId, req.user!.userId);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async addMember(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { email, role } = req.body;
      const result = await groupService.addMemberByEmail(
        req.params.groupId,
        req.user!.userId,
        email,
        role
      );
      return sendSuccess(res, result, 201);
    } catch (err) {
      return next(err);
    }
  }

  async joinByInvite(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { inviteCode } = req.body;
      const result = await groupService.joinGroupByInvite(inviteCode, req.user!.userId);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async removeMember(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await groupService.removeMember(
        req.params.groupId,
        req.user!.userId,
        req.params.userId
      );
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async leaveGroup(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await groupService.leaveGroup(req.params.groupId, req.user!.userId);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async getBalances(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const balances = await groupService.getGroupBalances(req.params.groupId);
      return sendSuccess(res, balances);
    } catch (err) {
      return next(err);
    }
  }

  async getSimplifiedDebts(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const simplified = await groupService.getSimplifiedDebts(req.params.groupId);
      return sendSuccess(res, simplified);
    } catch (err) {
      return next(err);
    }
  }

  async getActivity(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
      const logs = await activityRepository.findByGroup(req.params.groupId, limit);
      return sendSuccess(res, logs);
    } catch (err) {
      return next(err);
    }
  }
}

export const groupController = new GroupController();
