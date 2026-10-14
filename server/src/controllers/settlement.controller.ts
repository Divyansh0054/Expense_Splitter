import { Response, NextFunction } from 'express';
import { settlementService } from '../services/settlement.service.js';
import { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { sendSuccess } from '../utils/response.js';

export class SettlementController {
  async recordSettlement(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const settlement = await settlementService.recordSettlement(
        req.params.groupId,
        req.user!.userId,
        req.body
      );
      return sendSuccess(res, settlement, 201);
    } catch (err) {
      return next(err);
    }
  }

  async getGroupSettlements(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const settlements = await settlementService.getGroupSettlements(req.params.groupId);
      return sendSuccess(res, settlements);
    } catch (err) {
      return next(err);
    }
  }
}

export const settlementController = new SettlementController();
