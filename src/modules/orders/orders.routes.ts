import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import * as controller from './orders.controller';
import { createOrderSchema } from './orders.schema';

export const ordersRouter = Router();

ordersRouter.post(
  '/',
  authenticate,
  requireRole(Role.USER),
  validate(createOrderSchema),
  controller.createOrder,
);
ordersRouter.get(
  '/',
  authenticate,
  requireRole(Role.USER),
  controller.listOrders,
);
ordersRouter.get(
  '/:id',
  authenticate,
  requireRole(Role.USER),
  controller.getOrder,
);
