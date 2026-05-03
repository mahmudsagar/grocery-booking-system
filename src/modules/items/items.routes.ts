import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import * as controller from './items.controller';
import { createItemSchema, updateItemSchema } from './items.schema';

export const adminItemsRouter = Router();

adminItemsRouter.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate(createItemSchema),
  controller.createItem,
);
adminItemsRouter.get(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  controller.listAdminItems,
);
adminItemsRouter.get(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  controller.getAdminItem,
);
adminItemsRouter.patch(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  validate(updateItemSchema),
  controller.updateItem,
);
adminItemsRouter.delete(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  controller.deleteItem,
);
