import { Response, NextFunction } from 'express';
import { expenseService } from '../services/expense.service.js';
import { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { sendSuccess } from '../utils/response.js';

export class ExpenseController {
  async createExpense(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const expense = await expenseService.createExpense(
        req.params.groupId,
        req.user!.userId,
        req.body
      );
      return sendSuccess(res, expense, 201);
    } catch (err) {
      return next(err);
    }
  }

  async getGroupExpenses(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const filterOptions = {
        search: req.query.search as string | undefined,
        category: req.query.category as any,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
      };

      const result = await expenseService.getGroupExpenses(req.params.groupId, filterOptions);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async getExpenseById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const expense = await expenseService.getExpenseById(req.params.groupId, req.params.expenseId);
      return sendSuccess(res, expense);
    } catch (err) {
      return next(err);
    }
  }

  async updateExpense(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const updated = await expenseService.updateExpense(
        req.params.groupId,
        req.params.expenseId,
        req.user!.userId,
        req.body
      );
      return sendSuccess(res, updated);
    } catch (err) {
      return next(err);
    }
  }

  async deleteExpense(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await expenseService.deleteExpense(
        req.params.groupId,
        req.params.expenseId,
        req.user!.userId
      );
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }
}

export const expenseController = new ExpenseController();
