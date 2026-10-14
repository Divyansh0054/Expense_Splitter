import { Router } from 'express';
import authRouter from './auth.routes.js';
import groupRouter from './group.routes.js';
import expenseRouter from './expense.routes.js';
import settlementRouter from './settlement.routes.js';
import analyticsRouter from './analytics.routes.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount modules
router.use('/auth', authRouter);
router.use('/groups', groupRouter);
router.use('/groups/:groupId/expenses', expenseRouter);
router.use('/groups/:groupId/settlements', settlementRouter);
router.use('/groups/:groupId/analytics', analyticsRouter);

export default router;
