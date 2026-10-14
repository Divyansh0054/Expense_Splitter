import { Router } from 'express';
import { settlementController } from '../controllers/settlement.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireGroupMember } from '../middlewares/groupAuth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import { createSettlementSchema } from '../validation/settlement.schema.js';

const router = Router({ mergeParams: true });

router.use(authenticate);
router.use(requireGroupMember);

router.post(
  '/',
  validate(createSettlementSchema),
  settlementController.recordSettlement.bind(settlementController)
);

router.get(
  '/',
  settlementController.getGroupSettlements.bind(settlementController)
);

export default router;
