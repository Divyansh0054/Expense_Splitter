import { Response, NextFunction } from 'express';
import { analyticsService } from '../services/analytics.service.js';
import { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { sendSuccess } from '../utils/response.js';

export class AnalyticsController {
  async getGroupAnalytics(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const analytics = await analyticsService.getGroupAnalytics(req.params.groupId);
      return sendSuccess(res, analytics);
    } catch (err) {
      return next(err);
    }
  }
}

export const analyticsController = new AnalyticsController();
