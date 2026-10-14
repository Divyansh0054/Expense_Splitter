import { Router } from 'express';
import { groupController } from '../controllers/group.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireGroupMember, requireGroupAdmin } from '../middlewares/groupAuth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import {
  createGroupSchema,
  updateGroupSchema,
  addMemberByEmailSchema,
  joinGroupByInviteSchema,
} from '../validation/group.schema.js';

const router = Router();

router.use(authenticate);

// List current user's groups
router.get('/', groupController.getUserGroups.bind(groupController));

// Create group
router.post(
  '/',
  validate(createGroupSchema),
  groupController.createGroup.bind(groupController)
);

// Join by invite code
router.post(
  '/join',
  validate(joinGroupByInviteSchema),
  groupController.joinByInvite.bind(groupController)
);

// Single group routes protected by requireGroupMember
router.get(
  '/:groupId',
  requireGroupMember,
  groupController.getGroupById.bind(groupController)
);

router.patch(
  '/:groupId',
  requireGroupMember,
  requireGroupAdmin,
  validate(updateGroupSchema),
  groupController.updateGroup.bind(groupController)
);

router.delete(
  '/:groupId',
  requireGroupMember,
  requireGroupAdmin,
  groupController.deleteGroup.bind(groupController)
);

router.post(
  '/:groupId/members',
  requireGroupMember,
  validate(addMemberByEmailSchema),
  groupController.addMember.bind(groupController)
);

router.delete(
  '/:groupId/members/:userId',
  requireGroupMember,
  requireGroupAdmin,
  groupController.removeMember.bind(groupController)
);

router.post(
  '/:groupId/leave',
  requireGroupMember,
  groupController.leaveGroup.bind(groupController)
);

router.get(
  '/:groupId/balances',
  requireGroupMember,
  groupController.getBalances.bind(groupController)
);

router.get(
  '/:groupId/simplified-debts',
  requireGroupMember,
  groupController.getSimplifiedDebts.bind(groupController)
);

router.get(
  '/:groupId/activity',
  requireGroupMember,
  groupController.getActivity.bind(groupController)
);

export default router;
