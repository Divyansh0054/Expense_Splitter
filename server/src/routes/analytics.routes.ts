import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireGroupMember } from '../middlewares/groupAuth.middleware.js';

const router = Router({ mergeParams: true });

router.use(authenticate);
router.use(requireGroupMember);

router.get(
  '/',
  analyticsController.getGroupAnalytics.bind(analyticsController)
);

export default router;
