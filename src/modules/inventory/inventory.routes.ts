import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import * as controller from './inventory.controller';
import { updateInventorySchema } from './inventory.schema';

export const inventoryRouter = Router();

inventoryRouter.get(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  controller.listInventory,
);
inventoryRouter.get(
  '/low-stock',
  authenticate,
  requireRole(Role.ADMIN),
  controller.listLowStock,
);
inventoryRouter.get(
  '/:itemId',
  authenticate,
  requireRole(Role.ADMIN),
  controller.getInventoryByItemId,
);
inventoryRouter.patch(
  '/:itemId',
  authenticate,
  requireRole(Role.ADMIN),
  validate(updateInventorySchema),
  controller.updateInventory,
);
