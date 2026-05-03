import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import * as controller from './orders.controller';
import { patchOrderStatusSchema } from './orders.schema';

export const adminOrdersRouter = Router();

adminOrdersRouter.get(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  controller.listAdminOrders,
);
adminOrdersRouter.patch(
  '/:id/status',
  authenticate,
  requireRole(Role.ADMIN),
  validate(patchOrderStatusSchema),
  controller.adminUpdateOrderStatus,
);
adminOrdersRouter.get(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  controller.getAdminOrder,
);
