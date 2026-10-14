import { Router } from 'express';
import { expenseController } from '../controllers/expense.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireGroupMember } from '../middlewares/groupAuth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import {
  createExpenseSchema,
  updateExpenseSchema,
  expenseQuerySchema,
} from '../validation/expense.schema.js';

// mergeParams: true allows accessing :groupId from parent router
const router = Router({ mergeParams: true });

router.use(authenticate);
router.use(requireGroupMember);

router.post(
  '/',
  validate(createExpenseSchema),
  expenseController.createExpense.bind(expenseController)
);

router.get(
  '/',
  validate(expenseQuerySchema, 'query'),
  expenseController.getGroupExpenses.bind(expenseController)
);

router.get(
  '/:expenseId',
  expenseController.getExpenseById.bind(expenseController)
);

router.patch(
  '/:expenseId',
  validate(updateExpenseSchema),
  expenseController.updateExpense.bind(expenseController)
);

router.delete(
  '/:expenseId',
  expenseController.deleteExpense.bind(expenseController)
);

export default router;
